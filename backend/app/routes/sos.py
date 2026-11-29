"""
Emergency SOS Management API Routes
Provides rapid emergency alerting, caregiver notification, and resolution tracking.
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from app.database import get_db
from app.models import EmergencySOS, Resident, Alert, User
from app.schemas import EmergencySOSCreate, EmergencySOSOut, EmergencySOSUpdate
from app.routes.auth import get_current_user_from_token, log_audit_event

router = APIRouter(prefix="/sos", tags=["Emergency SOS"])

@router.post("", response_model=EmergencySOSOut, status_code=status.HTTP_201_CREATED)
def trigger_emergency_sos(
    req: EmergencySOSCreate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    Triggers an immediate Emergency SOS distress signal.
    Notifies caregivers, generates a high-severity alert, and logs an audit record.
    """
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    user = get_current_user_from_token(authorization, db)
    now = datetime.utcnow()

    # Create SOS Record
    sos = EmergencySOS(
        resident_id=resident.id,
        resident_name=resident.full_name,
        room_no=resident.room_no,
        status="Pending",
        severity="CRITICAL",
        trigger_source=req.trigger_source or "RESIDENT_SOS_BUTTON",
        location=req.location or f"Room {resident.room_no}",
        notes=req.notes or "Urgent bedside assistance requested by resident",
        created_at=now
    )
    db.add(sos)

    # Also insert high-priority entry into main Alert system for immediate visibility
    system_alert = Alert(
        resident_id=resident.id,
        category="CRITICAL_FALL",
        title=f"EMERGENCY SOS: {resident.full_name} (Room {resident.room_no})",
        message=f"DISTRESS SIGNAL TRIGGERED. Source: {sos.trigger_source}. Location: {sos.location}. Immediate caregiver response required.",
        timestamp=now,
        is_acknowledged=False,
        is_resolved=False
    )
    db.add(system_alert)

    db.commit()
    db.refresh(sos)

    log_audit_event(db, user, "EMERGENCY_SOS_TRIGGERED", f"Distress signal generated for {resident.full_name} ({sos.location})", resident.id)

    return sos

@router.get("", response_model=List[EmergencySOSOut])
def get_sos_alerts(
    status_filter: Optional[str] = None, # Pending, Acknowledged, Resolved
    resident_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Retrieves list of emergency SOS distress alerts."""
    query = db.query(EmergencySOS)
    if status_filter:
        query = query.filter(EmergencySOS.status == status_filter)
    if resident_id:
        query = query.filter(EmergencySOS.resident_id == resident_id)

    records = query.order_by(EmergencySOS.created_at.desc()).limit(50).all()
    return records

@router.put("/{sos_id}/acknowledge", response_model=EmergencySOSOut)
def acknowledge_sos_alert(
    sos_id: int,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Caregiver acknowledges emergency distress call and initiates bedside response."""
    sos = db.query(EmergencySOS).filter(EmergencySOS.id == sos_id).first()
    if not sos:
        raise HTTPException(status_code=404, detail="SOS alert not found")

    user = get_current_user_from_token(authorization, db)
    responder_name = user.full_name if user else "Caregiver On Duty"

    sos.status = "Acknowledged"
    sos.acknowledged_by = responder_name
    sos.acknowledged_at = datetime.utcnow()
    db.commit()
    db.refresh(sos)

    log_audit_event(db, user, "EMERGENCY_SOS_ACKNOWLEDGED", f"SOS for {sos.resident_name} acknowledged by {responder_name}", sos.resident_id)

    return sos

@router.put("/{sos_id}/resolve", response_model=EmergencySOSOut)
def resolve_sos_alert(
    sos_id: int,
    req: EmergencySOSUpdate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Caregiver documents bedside check and safely resolves the emergency distress call."""
    sos = db.query(EmergencySOS).filter(EmergencySOS.id == sos_id).first()
    if not sos:
        raise HTTPException(status_code=404, detail="SOS alert not found")

    user = get_current_user_from_token(authorization, db)
    resolver_name = user.full_name if user else "Caregiver On Duty"

    sos.status = "Resolved"
    sos.resolved_by = resolver_name
    sos.resolved_at = datetime.utcnow()
    res_note = req.resolution_notes or req.notes
    if res_note:
        sos.notes = f"{sos.notes or ''} | Resolution: {res_note}".strip(" |")
    db.commit()
    db.refresh(sos)

    log_audit_event(db, user, "EMERGENCY_SOS_RESOLVED", f"SOS for {sos.resident_name} resolved by {resolver_name}", sos.resident_id)

    return sos
