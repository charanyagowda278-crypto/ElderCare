"""
Caregiver Shift Handover Management API Routes
Maintains clinical continuity across nursing shifts (Morning, Evening, Night).
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime, date
from typing import List, Optional

from app.database import get_db
from app.models import ShiftHandover, Resident, User
from app.schemas import ShiftHandoverCreate, ShiftHandoverOut, ShiftHandoverAcknowledge
from app.routes.auth import get_current_user_from_token, log_audit_event

router = APIRouter(prefix="/handovers", tags=["Caregiver Shift Handover"])

@router.post("", response_model=ShiftHandoverOut, status_code=status.HTTP_201_CREATED)
def submit_shift_handover(
    req: ShiftHandoverCreate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Outgoing caregiver submits shift handover summary for the incoming shift team."""
    user = get_current_user_from_token(authorization, db)
    outgoing_name = user.full_name if user else "Nurse Sarah Jenkins, RN"
    outgoing_id = user.id if user else None

    res_name = None
    if req.resident_id:
        r = db.query(Resident).filter(Resident.id == req.resident_id).first()
        res_name = r.full_name if r else None

    handover = ShiftHandover(
        outgoing_caregiver_id=outgoing_id,
        outgoing_caregiver_name=outgoing_name,
        shift_date=req.shift_date,
        shift_type=req.shift_type,
        resident_id=req.resident_id,
        resident_name=res_name,
        pending_medications=req.pending_medications,
        missed_activities=req.missed_activities,
        health_observations=req.health_observations,
        emergency_incidents=req.emergency_incidents,
        pending_tasks=req.pending_tasks,
        general_notes=req.general_notes,
        status="Submitted",
        created_at=datetime.utcnow()
    )
    db.add(handover)
    db.commit()
    db.refresh(handover)

    log_audit_event(db, user, "SUBMIT_SHIFT_HANDOVER", f"Handover report submitted for {req.shift_type} shift on {req.shift_date}", req.resident_id)

    return handover

@router.get("", response_model=List[ShiftHandoverOut])
def get_shift_handovers(
    shift_date: Optional[str] = None,
    resident_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Retrieves chronological shift handover logs."""
    query = db.query(ShiftHandover)
    if shift_date:
        query = query.filter(ShiftHandover.shift_date == shift_date)
    if resident_id:
        query = query.filter(ShiftHandover.resident_id == resident_id)

    return query.order_by(ShiftHandover.created_at.desc()).limit(30).all()

@router.get("/{handover_id}", response_model=ShiftHandoverOut)
def get_single_handover(handover_id: int, db: Session = Depends(get_db)):
    """Retrieves full details of a specific handover report."""
    h = db.query(ShiftHandover).filter(ShiftHandover.id == handover_id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Handover report not found")
    return h

@router.put("/{handover_id}/acknowledge", response_model=ShiftHandoverOut)
def acknowledge_shift_handover(
    handover_id: int,
    req: ShiftHandoverAcknowledge,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Incoming caregiver reviews and formally acknowledges receipt of shift handover."""
    h = db.query(ShiftHandover).filter(ShiftHandover.id == handover_id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Handover report not found")

    user = get_current_user_from_token(authorization, db)
    incoming_name = req.incoming_caregiver_name or (user.full_name if user else "Incoming Caregiver Staff")
    incoming_id = req.incoming_caregiver_id or (user.id if user else None)

    h.incoming_caregiver_id = incoming_id
    h.incoming_caregiver_name = incoming_name
    h.status = "Acknowledged"
    h.acknowledged_at = datetime.utcnow()
    if req.notes:
        h.general_notes = f"{h.general_notes or ''} | Incoming Acknowledgement: {req.notes}".strip(" |")

    db.commit()
    db.refresh(h)

    log_audit_event(db, user, "ACKNOWLEDGE_SHIFT_HANDOVER", f"Handover #{handover_id} acknowledged by {incoming_name}", h.resident_id)

    return h
