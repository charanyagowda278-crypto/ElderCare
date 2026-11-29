"""
Doctor / Geriatrician Clinical Portal API Routes
Provides assigned resident caseload, clinical summaries, ML anomaly risk indicators,
and consultation notes / care recommendations management.
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Optional

from app.database import get_db
from app.models import (
    Resident, User, UserResidentAccess, SensorReading, 
    Alert, MLRiskAssessment, DoctorConsultationNote, CaregiverDailyUpdate,
    DailyActivity, MedicationSchedule, MedicationAdministration,
    SocialInteraction, DailyWellbeingRecord, WellbeingNotification
)
from app.schemas import ResidentOut, DoctorNoteCreate, DoctorNoteOut, AlertOut
from app.routes.auth import get_current_user_from_token, get_authorized_resident_ids, log_audit_event

router = APIRouter(prefix="/doctor", tags=["Doctor Portal"])

def get_current_doctor_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    user = get_current_user_from_token(authorization, db)
    if not user:
        user = db.query(User).filter(User.role == "doctor").first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required. Please sign in as an Authorized Physician."
            )
    if user.role not in ["doctor", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to Authorized Healthcare Professionals."
        )
    return user

@router.get("/residents")
def get_doctor_assigned_residents(
    current_user: User = Depends(get_current_doctor_user),
    db: Session = Depends(get_db)
):
    """Returns residents assigned to this doctor with their latest vitals and ML risk levels."""
    if current_user.role == "admin":
        residents = db.query(Resident).all()
    else:
        authorized_ids = get_authorized_resident_ids(current_user, db)
        if not authorized_ids:
            residents = []
        else:
            residents = db.query(Resident).filter(Resident.id.in_(authorized_ids)).all()

    results = []
    now = datetime.utcnow()
    for r in residents:
        latest = db.query(SensorReading).filter(
            SensorReading.resident_id == r.id
        ).order_by(SensorReading.timestamp.desc()).first()

        latest_ml = db.query(MLRiskAssessment).filter(
            MLRiskAssessment.resident_id == r.id
        ).order_by(MLRiskAssessment.timestamp.desc()).first()

        unresolved_alerts = db.query(Alert).filter(
            Alert.resident_id == r.id,
            Alert.is_resolved == False
        ).count()

        results.append({
            "id": r.id,
            "full_name": r.full_name,
            "age": r.age,
            "gender": r.gender,
            "room_no": r.room_no,
            "blood_group": r.blood_group,
            "medical_conditions": r.medical_conditions,
            "baseline_hr": r.baseline_hr,
            "baseline_spo2": r.baseline_spo2,
            "baseline_temp": r.baseline_temp,
            "photo_url": r.photo_url,
            "latest_vitals": {
                "heart_rate": latest.heart_rate if latest else r.baseline_hr,
                "spo2": latest.spo2 if latest else r.baseline_spo2,
                "temperature": latest.temperature if latest else r.baseline_temp,
                "motion_magnitude": latest.motion_magnitude if latest else 1.0,
                "fall_detected": latest.fall_detected if latest else False,
                "timestamp": latest.timestamp.isoformat() if latest else None,
                "is_simulated": latest.is_simulated if latest else True
            },
            "ml_risk": {
                "risk_score": latest_ml.risk_score if latest_ml else 15.0,
                "risk_level": latest_ml.risk_level if latest_ml else "NORMAL",
                "is_anomaly": latest_ml.is_anomaly if latest_ml else False
            },
            "unresolved_alerts_count": unresolved_alerts
        })

    return results

@router.get("/resident/{resident_id}/clinical-summary")
def get_resident_clinical_summary(
    resident_id: int,
    current_user: User = Depends(get_current_doctor_user),
    db: Session = Depends(get_db)
):
    """
    Returns full clinical file: medical history, ML risk factors,
    telemetry history, and past consultation notes for an assigned resident.
    """
    authorized_ids = get_authorized_resident_ids(current_user, db)
    if authorized_ids is not None and resident_id not in authorized_ids:
        log_audit_event(db, current_user, "UNAUTHORIZED_DOCTOR_ACCESS", f"Doctor {current_user.full_name} denied access to unassigned resident #{resident_id}", resident_id)
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Resident is not assigned to your clinical caseload."
        )

    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    # Latest Telemetry & Recent Stream
    latest_reading = db.query(SensorReading).filter(
        SensorReading.resident_id == resident_id
    ).order_by(SensorReading.timestamp.desc()).first()

    recent_readings = db.query(SensorReading).filter(
        SensorReading.resident_id == resident_id
    ).order_by(SensorReading.timestamp.desc()).limit(30).all()
    recent_readings.reverse()

    # ML Assessments History
    ml_history = db.query(MLRiskAssessment).filter(
        MLRiskAssessment.resident_id == resident_id
    ).order_by(MLRiskAssessment.timestamp.desc()).limit(15).all()

    # Active Alerts
    alerts = db.query(Alert).filter(
        Alert.resident_id == resident_id
    ).order_by(Alert.timestamp.desc()).limit(10).all()

    # Consultation Notes
    consultation_notes = db.query(DoctorConsultationNote).filter(
        DoctorConsultationNote.resident_id == resident_id
    ).order_by(DoctorConsultationNote.visit_date.desc()).all()

    # Care & Medication History
    med_schedules = db.query(MedicationSchedule).filter(
        MedicationSchedule.resident_id == resident_id,
        MedicationSchedule.is_active == True
    ).all()

    med_administrations = db.query(MedicationAdministration).filter(
        MedicationAdministration.resident_id == resident_id
    ).order_by(MedicationAdministration.dose_date.desc(), MedicationAdministration.scheduled_time.asc()).limit(20).all()

    for m in med_administrations:
        if m.schedule:
            m.medicine_name = m.schedule.medicine_name
            m.dosage = m.schedule.dosage

    activities_history = db.query(DailyActivity).filter(
        DailyActivity.resident_id == resident_id
    ).order_by(DailyActivity.activity_date.desc(), DailyActivity.scheduled_time.asc()).limit(20).all()

    social_history = db.query(SocialInteraction).filter(
        SocialInteraction.resident_id == resident_id
    ).order_by(SocialInteraction.log_date.desc()).limit(14).all()

    wellbeing_history = db.query(DailyWellbeingRecord).filter(
        DailyWellbeingRecord.resident_id == resident_id
    ).order_by(DailyWellbeingRecord.record_date.desc()).limit(14).all()

    wellbeing_notices = db.query(WellbeingNotification).filter(
        WellbeingNotification.resident_id == resident_id
    ).order_by(WellbeingNotification.created_at.desc()).limit(10).all()

    log_audit_event(db, current_user, "DOCTOR_VIEW_CLINICAL_FILE", f"Reviewed clinical file for {resident.full_name}", resident_id)

    patient_data = {
        "id": resident.id,
        "full_name": resident.full_name,
        "age": resident.age,
        "gender": resident.gender,
        "room_no": resident.room_no,
        "blood_group": resident.blood_group,
        "emergency_contact_name": resident.emergency_contact_name,
        "emergency_contact_phone": resident.emergency_contact_phone,
        "doctor_name": resident.doctor_name,
        "doctor_phone": resident.doctor_phone,
        "medical_conditions": resident.medical_conditions,
        "baseline_hr": resident.baseline_hr,
        "baseline_spo2": resident.baseline_spo2,
        "baseline_temp": resident.baseline_temp,
        "care_notes": resident.care_notes,
        "photo_url": resident.photo_url
    }

    latest_ml = ml_history[0] if ml_history else None

    return {
        "resident": patient_data,
        "patient": patient_data,
        "latest_vitals": latest_reading,
        "latest_telemetry": latest_reading,
        "recent_stream": recent_readings,
        "recent_telemetry_stream": recent_readings,
        "ml_assessments": ml_history,
        "ml_risk_assessment": latest_ml,
        "alerts": alerts,
        "recent_alerts": alerts,
        "consultation_notes": consultation_notes,
        "consultation_history": consultation_notes,
        "medication_schedules": med_schedules,
        "medication_history": med_administrations,
        "activity_history": activities_history,
        "social_history": social_history,
        "wellbeing_history": wellbeing_history,
        "wellbeing_notices": wellbeing_notices
    }

@router.post("/resident/{resident_id}/notes", response_model=DoctorNoteOut, status_code=status.HTTP_201_CREATED)
def add_doctor_consultation_note(
    resident_id: int,
    req: DoctorNoteCreate,
    current_user: User = Depends(get_current_doctor_user),
    db: Session = Depends(get_db)
):
    """Enables doctors to record consultation notes, medication adjustments, and recommendations."""
    authorized_ids = get_authorized_resident_ids(current_user, db)
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: Resident is not assigned to your clinical caseload."
        )

    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    new_note = DoctorConsultationNote(
        resident_id=resident_id,
        doctor_id=current_user.id,
        doctor_name=current_user.full_name,
        visit_date=datetime.utcnow(),
        diagnosis_notes=req.diagnosis_notes,
        care_recommendations=req.care_recommendations,
        medication_updates=req.medication_updates,
        follow_up_date=req.follow_up_date
    )
    db.add(new_note)

    # Also automatically record a caregiver daily update so family members see the clinical update
    caregiver_note = CaregiverDailyUpdate(
        resident_id=resident_id,
        caregiver_id=current_user.id,
        caregiver_name=f"Dr. {current_user.full_name}",
        update_type="DOCTOR_VISIT",
        title=f"Clinical Consultation by {current_user.full_name}",
        notes=f"Recommendations: {req.care_recommendations}. Medications: {req.medication_updates or 'No changes'}.",
        timestamp=datetime.utcnow()
    )
    db.add(caregiver_note)
    db.commit()
    db.refresh(new_note)

    log_audit_event(db, current_user, "ADD_DOCTOR_NOTE", f"Added consultation note for {resident.full_name}", resident_id)

    return {
        "id": new_note.id,
        "resident_id": new_note.resident_id,
        "resident_name": resident.full_name,
        "doctor_id": new_note.doctor_id,
        "doctor_name": new_note.doctor_name,
        "visit_date": new_note.visit_date,
        "diagnosis_notes": new_note.diagnosis_notes,
        "care_recommendations": new_note.care_recommendations,
        "medication_updates": new_note.medication_updates,
        "follow_up_date": new_note.follow_up_date,
        "created_at": new_note.created_at
    }

@router.post("/alerts/{alert_id}/clinical-review")
def review_alert_clinically(
    alert_id: int,
    data: dict,
    current_user: User = Depends(get_current_doctor_user),
    db: Session = Depends(get_db)
):
    """Allows doctor to acknowledge and clinically resolve an alert with medical instructions."""
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    notes = data.get("resolution_notes", "Clinically reviewed and verified by attending physician.")
    alert.is_acknowledged = True
    alert.acknowledged_by = current_user.full_name
    alert.acknowledged_at = datetime.utcnow()
    alert.is_resolved = True
    alert.resolved_at = datetime.utcnow()
    alert.resolution_notes = f"[Physician Review: {current_user.full_name}] {notes}"

    db.commit()
    log_audit_event(db, current_user, "DOCTOR_ALERT_REVIEW", f"Doctor reviewed Alert #{alert_id}", alert.resident_id)

    return {"status": "success", "message": f"Alert #{alert_id} clinically resolved."}

