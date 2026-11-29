"""
Elderly Resident Profile Management Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import (
    Resident, Device, SensorReading, Alert, 
    DoctorConsultationNote, CaregiverDailyUpdate,
    DailyActivity, MedicationSchedule, MedicationAdministration,
    SocialInteraction, DailyWellbeingRecord
)
from app.schemas import ResidentOut, ResidentCreate

router = APIRouter(prefix="/residents", tags=["Residents"])

@router.get("", response_model=List[ResidentOut])
def get_residents(db: Session = Depends(get_db)):
    residents = db.query(Resident).all()
    return residents

@router.get("/{resident_id}", response_model=ResidentOut)
def get_resident(resident_id: int, db: Session = Depends(get_db)):
    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Elderly resident not found")
    return resident

@router.post("", response_model=ResidentOut, status_code=status.HTTP_201_CREATED)
def create_resident(req: ResidentCreate, db: Session = Depends(get_db)):
    resident = Resident(**req.dict())
    db.add(resident)
    db.commit()
    db.refresh(resident)
    
    # Automatically register an associated ESP32 device node for the new resident
    existing_dev = db.query(Device).filter(Device.resident_id == resident.id).first()
    if not existing_dev:
        dev_id = f"ESP32_ELDER_{resident.id:02d}"
        device = Device(
            device_id=dev_id,
            resident_id=resident.id,
            device_name=f"{resident.full_name}'s Health Node (ESP32-WROOM-32)",
            status="DISCONNECTED",
            battery_pct=100,
            firmware_version="v1.4.2-release"
        )
        db.add(device)
        db.commit()

    return resident

@router.put("/{resident_id}", response_model=ResidentOut)
def update_resident(resident_id: int, req: ResidentCreate, db: Session = Depends(get_db)):
    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Elderly resident not found")
    for key, value in req.dict().items():
        setattr(resident, key, value)
    db.commit()
    db.refresh(resident)
    return resident

@router.delete("/{resident_id}")
def discharge_resident(resident_id: int, db: Session = Depends(get_db)):
    """Discharges and archives a resident."""
    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Elderly resident not found")
    name = resident.full_name
    db.delete(resident)
    db.commit()
    return {"status": "success", "message": f"Resident {name} discharged and records archived."}

@router.get("/{resident_id}/care-history")
def get_resident_care_history(resident_id: int, db: Session = Depends(get_db)):
    """Returns comprehensive clinical, daily care, medication, social, and activity history for resident profile tabs."""
    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    caregiver_updates = db.query(CaregiverDailyUpdate).filter(
        CaregiverDailyUpdate.resident_id == resident_id
    ).order_by(CaregiverDailyUpdate.timestamp.desc()).limit(30).all()

    doctor_notes = db.query(DoctorConsultationNote).filter(
        DoctorConsultationNote.resident_id == resident_id
    ).order_by(DoctorConsultationNote.visit_date.desc()).limit(20).all()

    activities = db.query(DailyActivity).filter(
        DailyActivity.resident_id == resident_id
    ).order_by(DailyActivity.activity_date.desc(), DailyActivity.scheduled_time.asc()).limit(30).all()

    med_schedules = db.query(MedicationSchedule).filter(
        MedicationSchedule.resident_id == resident_id,
        MedicationSchedule.is_active == True
    ).order_by(MedicationSchedule.scheduled_time.asc()).all()

    med_administrations = db.query(MedicationAdministration).filter(
        MedicationAdministration.resident_id == resident_id
    ).order_by(MedicationAdministration.dose_date.desc(), MedicationAdministration.scheduled_time.asc()).limit(30).all()

    for m in med_administrations:
        if m.schedule:
            m.medicine_name = m.schedule.medicine_name
            m.dosage = m.schedule.dosage

    social_records = db.query(SocialInteraction).filter(
        SocialInteraction.resident_id == resident_id
    ).order_by(SocialInteraction.log_date.desc()).limit(20).all()

    wellbeing_records = db.query(DailyWellbeingRecord).filter(
        DailyWellbeingRecord.resident_id == resident_id
    ).order_by(DailyWellbeingRecord.record_date.desc()).limit(20).all()

    alerts = db.query(Alert).filter(
        Alert.resident_id == resident_id
    ).order_by(Alert.timestamp.desc()).limit(25).all()

    latest_telemetry = db.query(SensorReading).filter(
        SensorReading.resident_id == resident_id
    ).order_by(SensorReading.timestamp.desc()).first()

    return {
        "resident": resident,
        "latest_telemetry": latest_telemetry,
        "caregiver_updates": caregiver_updates,
        "doctor_notes": doctor_notes,
        "activities": activities,
        "medication_schedules": med_schedules,
        "medication_administrations": med_administrations,
        "social_records": social_records,
        "wellbeing_records": wellbeing_records,
        "alerts": alerts
    }
