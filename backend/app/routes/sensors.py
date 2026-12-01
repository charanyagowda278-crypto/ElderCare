"""
Sensor Data Ingestion & Retrieval API Routes
Handles ESP32 Wi-Fi HTTP POST /api/sensor-data, validates payload,
triggers ML anomaly evaluation, logs alerts, and tracks device connectivity.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import json
import numpy as np

from app.database import get_db
from app.models import SensorReading, Device, Resident, MLRiskAssessment, Alert
from app.schemas import SensorDataPayload, SensorDataResponse
from app.config import settings
import sys, os

# Ensure machine_learning module can be imported
sys.path.append(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "machine_learning"))
from ml_engine import ml_engine

router = APIRouter(prefix="", tags=["Sensor Telemetry"])

@router.post("/api/sensor-data", response_model=SensorDataResponse)
def receive_esp32_sensor_data(payload: SensorDataPayload, db: Session = Depends(get_db)):
    """
    Primary endpoint for ESP32 hardware to send JSON telemetry via Wi-Fi HTTP POST.
    Validates data, updates device connectivity, records vitals, runs ML risk analysis,
    and dispatches alerts if vital signs exceed safety thresholds or fall is detected.
    """
    now = datetime.utcnow()
    
    # 1. Verify or automatically register the ESP32 device
    is_sim = bool(payload.is_simulated)
    device = db.query(Device).filter(Device.device_id == payload.device_id).first()
    if not device:
        if not is_sim:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Physical ESP32 device is not registered."
            )
        device = Device(
            device_id=payload.device_id,
            resident_id=payload.resident_id or 1,
            device_name=f"ESP32 Health Band ({payload.device_id})",
            status="SIMULATION MODE" if is_sim else "CONNECTED",
            last_seen=now,
            physical_last_seen=None if is_sim else now,
            simulated_last_seen=now if is_sim else None,
            is_simulated=is_sim,
            ip_address=payload.ip_address,
            wifi_rssi=payload.wifi_rssi,
            battery_pct=payload.battery_pct,
            firmware_version="v1.4.2-release"
        )
        db.add(device)
    else:
        device.last_seen = now
        if is_sim:
            device.simulated_last_seen = now
            device.is_simulated = True
            if not device.physical_last_seen or (now - device.physical_last_seen).total_seconds() > settings.DEVICE_ACTIVE_TIMEOUT_SEC:
                device.status = "SIMULATION MODE"
        else:
            device.physical_last_seen = now
            device.is_simulated = False
            device.status = "CONNECTED"

        if payload.ip_address:
            device.ip_address = payload.ip_address
        if payload.wifi_rssi:
            device.wifi_rssi = payload.wifi_rssi
        if payload.battery_pct is not None:
            device.battery_pct = payload.battery_pct
            
    # Associate resident ID
    target_resident_id = payload.resident_id or device.resident_id or 1
    resident = db.query(Resident).filter(Resident.id == target_resident_id).first()
    if not resident:
        # Fallback to resident 1
        target_resident_id = 1
        
    # Calculate motion magnitude if not provided by hardware
    ax = payload.accel_x
    ay = payload.accel_y
    az = payload.accel_z
    motion_mag = payload.motion_magnitude
    if motion_mag is None:
        motion_mag = round(float(np.sqrt(ax**2 + ay**2 + az**2)), 3)
        
    # Check posture logic from gravity orientation
    posture = payload.posture_state or "sitting"
    fall_flag = payload.fall_detected
    if motion_mag > 2.8 and not fall_flag:
        fall_flag = True
        posture = "sudden_impact"
    elif ax > 0.85 and az < 0.4:
        posture = "lying"
        
    # 2. Record Sensor Telemetry
    reading = SensorReading(
        device_id=payload.device_id,
        resident_id=target_resident_id,
        timestamp=now,
        heart_rate=payload.heart_rate,
        spo2=payload.spo2,
        temperature=payload.temperature,
        accel_x=ax,
        accel_y=ay,
        accel_z=az,
        gyro_x=payload.gyro_x,
        gyro_y=payload.gyro_y,
        gyro_z=payload.gyro_z,
        motion_magnitude=motion_mag,
        posture_state=posture,
        fall_detected=fall_flag,
        is_simulated=payload.is_simulated
    )
    db.add(reading)
    db.flush() # To obtain reading.id
    
    # 3. Machine Learning Evaluation
    eval_input = {
        'heart_rate': payload.heart_rate,
        'spo2': payload.spo2,
        'temperature': payload.temperature,
        'accel_x': ax,
        'accel_y': ay,
        'accel_z': az,
        'gyro_x': payload.gyro_x,
        'gyro_y': payload.gyro_y,
        'gyro_z': payload.gyro_z,
        'motion_magnitude': motion_mag,
        'fall_detected': fall_flag
    }
    ml_result = ml_engine.evaluate_reading(eval_input)
    
    # Persist ML Assessment
    assessment = MLRiskAssessment(
        resident_id=target_resident_id,
        timestamp=now,
        anomaly_score=ml_result['anomaly_score'],
        is_anomaly=ml_result['is_anomaly'],
        risk_score=ml_result['risk_score'],
        risk_level=ml_result['risk_level'],
        primary_factors=json.dumps(ml_result['primary_factors']),
        recommendations=ml_result['recommendations'],
        model_version=ml_result['model_version']
    )
    db.add(assessment)
    
    # 4. Trigger Alerts if abnormal
    alert_triggered = False
    alert_category = None
    
    if ml_result['risk_level'] in ['NEEDS_ATTENTION', 'HIGH_ATTENTION'] or fall_flag:
        alert_triggered = True
        alert_category = ml_result['risk_level']
        
        # Build alert message
        if fall_flag:
            title = f"POSSIBLE FALL EVENT DETECTED (Room {resident.room_no if resident else '204'})"
            msg = f"Sudden high-impact motion ({motion_mag:.2f}g) followed by posture change detected for {resident.full_name if resident else 'Resident'}."
        elif ml_result['risk_level'] == 'HIGH_ATTENTION':
            title = f"HIGH HEALTH ATTENTION: Abnormal Vitals"
            msg = f"Critical divergence: {'; '.join(ml_result['primary_factors'])}. Immediate caregiver check advised."
        else:
            title = f"Health Alert: Physiological Variance Detected"
            msg = f"Unusual pattern: {'; '.join(ml_result['primary_factors'])}. Monitor resident."
            
        metric_snapshot = {
            "heart_rate": payload.heart_rate,
            "spo2": payload.spo2,
            "temperature": payload.temperature,
            "motion_magnitude": motion_mag,
            "posture": posture,
            "risk_score": ml_result['risk_score']
        }
        
        # Don't create spam alerts if an unacknowledged alert for same resident exists in last 2 minutes
        two_mins_ago = now - timedelta(minutes=2)
        recent_alert = db.query(Alert).filter(
            Alert.resident_id == target_resident_id,
            Alert.is_acknowledged == False,
            Alert.timestamp >= two_mins_ago
        ).first()
        
        if not recent_alert:
            new_alert = Alert(
                resident_id=target_resident_id,
                device_id=payload.device_id,
                timestamp=now,
                category=alert_category,
                title=title,
                message=msg,
                metric_values=json.dumps(metric_snapshot),
                is_acknowledged=False
            )
            db.add(new_alert)
            
    db.commit()
    
    return SensorDataResponse(
        status="success",
        message="Sensor reading recorded and analyzed successfully",
        reading_id=reading.id,
        timestamp=now,
        risk_level=ml_result['risk_level'],
        risk_score=ml_result['risk_score'],
        alert_triggered=alert_triggered,
        alert_category=alert_category,
        device_status=device.status
    )

@router.get("/api/sensors/latest")
def get_all_latest_readings(db: Session = Depends(get_db)):
    """Returns the latest reading for each resident."""
    residents = db.query(Resident).all()
    results = []
    now = datetime.utcnow()
    
    for r in residents:
        latest = db.query(SensorReading).filter(
            SensorReading.resident_id == r.id
        ).order_by(SensorReading.timestamp.desc()).first()
        
        # Check associated device status
        device = db.query(Device).filter(Device.resident_id == r.id).first()
        dev_status = "DISCONNECTED"
        if device and device.last_seen:
            sec_diff = (now - device.last_seen).total_seconds()
            if sec_diff <= settings.DEVICE_ACTIVE_TIMEOUT_SEC:
                dev_status = "CONNECTED"
            elif sec_diff <= settings.DEVICE_STALE_TIMEOUT_SEC:
                dev_status = "STALE"
            else:
                dev_status = "DISCONNECTED"
            device.status = dev_status
            
        results.append({
            "resident_id": r.id,
            "resident_name": r.full_name,
            "room_no": r.room_no,
            "age": r.age,
            "device_id": device.device_id if device else "ESP32_UNASSIGNED",
            "device_status": dev_status,
            "last_seen": device.last_seen.isoformat() if device and device.last_seen else None,
            "reading": {
                "id": latest.id if latest else None,
                "timestamp": latest.timestamp.isoformat() if latest else None,
                "heart_rate": latest.heart_rate if latest else r.baseline_hr,
                "spo2": latest.spo2 if latest else r.baseline_spo2,
                "temperature": latest.temperature if latest else r.baseline_temp,
                "motion_magnitude": latest.motion_magnitude if latest else 1.0,
                "posture_state": latest.posture_state if latest else "sitting",
                "fall_detected": latest.fall_detected if latest else False,
                "is_simulated": latest.is_simulated if latest else False
            }
        })
        
    db.commit()
    return results

@router.get("/api/sensors/resident/{resident_id}/latest")
def get_resident_latest(resident_id: int, db: Session = Depends(get_db)):
    """Returns the latest reading for a specific resident."""
    reading = db.query(SensorReading).filter(
        SensorReading.resident_id == resident_id
    ).order_by(SensorReading.timestamp.desc()).first()
    
    if not reading:
        # Return fallback baseline
        return {
            "heart_rate": 72.0,
            "spo2": 98.0,
            "temperature": 36.6,
            "accel_x": 0.05,
            "accel_y": 0.85,
            "accel_z": 0.50,
            "gyro_x": 0.0,
            "gyro_y": 0.0,
            "gyro_z": 0.0,
            "motion_magnitude": 1.0,
            "posture_state": "sitting",
            "fall_detected": False,
            "is_simulated": False,
            "timestamp": datetime.utcnow().isoformat()
        }
    return reading

@router.get("/api/sensors/resident/{resident_id}/stream")
def get_resident_live_stream(
    resident_id: int, 
    limit: int = Query(default=30, ge=5, le=100),
    db: Session = Depends(get_db)
):
    """Returns recent sensor readings for live charting."""
    readings = db.query(SensorReading).filter(
        SensorReading.resident_id == resident_id
    ).order_by(SensorReading.timestamp.desc()).limit(limit).all()
    
    # Return in chronological order
    readings.reverse()
    return readings

@router.get("/api/sensors/resident/{resident_id}/history")
def get_resident_history(
    resident_id: int,
    days: int = Query(default=7, ge=1, le=30),
    limit: int = Query(default=150, ge=10, le=500),
    db: Session = Depends(get_db)
):
    """Returns historical readings for graphs and analysis."""
    start_time = datetime.utcnow() - timedelta(days=days)
    readings = db.query(SensorReading).filter(
        SensorReading.resident_id == resident_id,
        SensorReading.timestamp >= start_time
    ).order_by(SensorReading.timestamp.asc()).limit(limit).all()
    
    return readings
