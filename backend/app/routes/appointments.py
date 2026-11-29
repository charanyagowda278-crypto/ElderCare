"""
Doctor Appointments & Medical Checkup Scheduling Routes
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime, date
from typing import List, Optional

from app.database import get_db
from app.models import DoctorAppointment, Resident, User
from app.schemas import DoctorAppointmentCreate, DoctorAppointmentOut, DoctorAppointmentUpdate
from app.routes.auth import get_current_user_from_token, get_authorized_resident_ids, log_audit_event

router = APIRouter(prefix="/appointments", tags=["Doctor Appointments"])

@router.post("", response_model=DoctorAppointmentOut, status_code=status.HTTP_201_CREATED)
def schedule_doctor_appointment(
    req: DoctorAppointmentCreate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Schedules a medical checkup or specialist consultation for a resident."""
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    user = get_current_user_from_token(authorization, db)

    appt = DoctorAppointment(
        resident_id=req.resident_id,
        doctor_name=req.doctor_name,
        doctor_specialty=req.doctor_specialty or "Geriatric Medicine",
        appointment_date=req.appointment_date,
        appointment_time=req.appointment_time,
        reason_for_visit=req.reason_for_visit,
        consultation_details=req.consultation_details,
        doctor_recommendations=req.doctor_recommendations,
        status="Scheduled",
        created_by_user_id=user.id if user else None,
        created_at=datetime.utcnow()
    )
    db.add(appt)
    db.commit()
    db.refresh(appt)

    log_audit_event(db, user, "SCHEDULE_DOCTOR_APPOINTMENT", f"Scheduled {req.doctor_name} for {resident.full_name} on {req.appointment_date}", resident.id)

    appt.resident_name = resident.full_name
    appt.room_no = resident.room_no
    return appt

@router.get("", response_model=List[DoctorAppointmentOut])
def get_doctor_appointments(
    resident_id: Optional[int] = None,
    upcoming_only: bool = False,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves scheduled appointments with role scoping."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None

    query = db.query(DoctorAppointment)
    if resident_id:
        if authorized_ids is not None and resident_id not in authorized_ids:
            raise HTTPException(status_code=403, detail="Access denied for this resident's appointments")
        query = query.filter(DoctorAppointment.resident_id == resident_id)
    elif authorized_ids is not None:
        query = query.filter(DoctorAppointment.resident_id.in_(authorized_ids))

    if upcoming_only:
        today_str = date.today().isoformat()
        query = query.filter(DoctorAppointment.appointment_date >= today_str)

    appointments = query.order_by(DoctorAppointment.appointment_date.asc(), DoctorAppointment.appointment_time.asc()).all()

    for a in appointments:
        res = db.query(Resident).filter(Resident.id == a.resident_id).first()
        if res:
            a.resident_name = res.full_name
            a.room_no = res.room_no

    return appointments

@router.put("/{appointment_id}", response_model=DoctorAppointmentOut)
def update_doctor_appointment(
    appointment_id: int,
    req: DoctorAppointmentUpdate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Updates consultation notes, recommendations, or marks appointment Completed/Cancelled."""
    appt = db.query(DoctorAppointment).filter(DoctorAppointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    user = get_current_user_from_token(authorization, db)

    if req.status:
        appt.status = req.status
    if req.consultation_details is not None:
        appt.consultation_details = req.consultation_details
    if req.doctor_recommendations is not None:
        appt.doctor_recommendations = req.doctor_recommendations

    db.commit()
    db.refresh(appt)

    res = db.query(Resident).filter(Resident.id == appt.resident_id).first()
    if res:
        appt.resident_name = res.full_name
        appt.room_no = res.room_no

    log_audit_event(db, user, "UPDATE_DOCTOR_APPOINTMENT", f"Updated appointment #{appointment_id} ({appt.status})", appt.resident_id)

    return appt
