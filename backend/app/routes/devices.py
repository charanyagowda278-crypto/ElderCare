"""
Hardware & ESP32 Device Connectivity API Routes
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List

from app.database import get_db
from app.models import Device, Resident, SensorReading
from app.schemas import DeviceOut
from app.config import settings

router = APIRouter(prefix="/devices", tags=["Hardware & Devices"])

@router.get("", response_model=List[DeviceOut])
def get_devices(db: Session = Depends(get_db)):
    devices = db.query(Device).all()
    now = datetime.utcnow()
    res = []
    
    for d in devices:
        # Determine current status based on physical_last_seen vs simulated_last_seen within 15 seconds
        status = "DISCONNECTED"
        mode = "DISCONNECTED"
        seconds_diff = None
        
        diff_physical = (now - d.physical_last_seen).total_seconds() if d.physical_last_seen else None
        diff_simulated = (now - d.simulated_last_seen).total_seconds() if d.simulated_last_seen else None
        
        # Priority 1: Physical hardware heartbeat within 15 seconds
        if diff_physical is not None and diff_physical <= settings.DEVICE_ACTIVE_TIMEOUT_SEC:
            status = "CONNECTED"
            mode = "PHYSICAL HARDWARE"
            seconds_diff = round(diff_physical, 1)
        # Priority 2: Simulation Mode active within 15 seconds
        elif diff_simulated is not None and diff_simulated <= settings.DEVICE_ACTIVE_TIMEOUT_SEC:
            status = "SIMULATION MODE"
            mode = "SIMULATION MODE"
            seconds_diff = round(diff_simulated, 1)
        else:
            status = "DISCONNECTED"
            mode = "DISCONNECTED"
            if diff_physical is not None:
                seconds_diff = round(diff_physical, 1)
            elif diff_simulated is not None:
                seconds_diff = round(diff_simulated, 1)

        d.status = status
        
        resident_name = None
        if d.resident:
            resident_name = d.resident.full_name
            
        res.append({
            "device_id": d.device_id,
            "resident_id": d.resident_id,
            "resident_name": resident_name,
            "device_name": d.device_name,
            "status": status,
            "mode": mode,
            "last_seen": d.last_seen,
            "physical_last_seen": d.physical_last_seen,
            "simulated_last_seen": d.simulated_last_seen,
            "is_simulated": d.is_simulated if status != "DISCONNECTED" else False,
            "seconds_since_last_seen": seconds_diff,
            "ip_address": d.ip_address,
            "wifi_rssi": d.wifi_rssi,
            "battery_pct": d.battery_pct,
            "firmware_version": d.firmware_version
        })
        
    db.commit()
    return res

@router.post("/{device_id}/heartbeat")
def receive_device_heartbeat(
    device_id: str,
    is_simulated: bool = False,
    db: Session = Depends(get_db)
):
    """Heartbeat signal from physical ESP32 or simulator."""
    now = datetime.utcnow()
    device = db.query(Device).filter(Device.device_id == device_id).first()
    if not device:
        device = Device(
            device_id=device_id,
            device_name=f"ESP32 Health Band ({device_id})",
            status="CONNECTED" if not is_simulated else "SIMULATION MODE",
            last_seen=now,
            physical_last_seen=None if is_simulated else now,
            simulated_last_seen=now if is_simulated else None,
            is_simulated=is_simulated
        )
        db.add(device)
    else:
        device.last_seen = now
        if is_simulated:
            device.simulated_last_seen = now
            device.is_simulated = True
            if not device.physical_last_seen or (now - device.physical_last_seen).total_seconds() > settings.DEVICE_ACTIVE_TIMEOUT_SEC:
                device.status = "SIMULATION MODE"
        else:
            device.physical_last_seen = now
            device.is_simulated = False
            device.status = "CONNECTED"
            
    db.commit()
    return {
        "status": device.status,
        "is_simulated": device.is_simulated,
        "timestamp": now.isoformat()
    }

@router.get("/{device_id}/telemetry-snapshot")
def get_device_latest_telemetry(device_id: str, db: Session = Depends(get_db)):
    """Returns the latest raw telemetry packet received from this ESP32."""
    reading = db.query(SensorReading).filter(
        SensorReading.device_id == device_id
    ).order_by(SensorReading.timestamp.desc()).first()
    
    if not reading:
        return {"status": "no_data", "message": "No telemetry packets received yet for this device ID."}
        
    return {
        "device_id": reading.device_id,
        "timestamp": reading.timestamp.isoformat(),
        "heart_rate": reading.heart_rate,
        "spo2": reading.spo2,
        "temperature": reading.temperature,
        "accel": {"x": reading.accel_x, "y": reading.accel_y, "z": reading.accel_z},
        "gyro": {"x": reading.gyro_x, "y": reading.gyro_y, "z": reading.gyro_z},
        "motion_magnitude": reading.motion_magnitude,
        "posture_state": reading.posture_state,
        "fall_detected": reading.fall_detected,
        "is_simulated": reading.is_simulated
    }
