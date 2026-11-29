"""
Family Member & Caregiver Secure Two-Way Communication Routes
Enables loved ones to send notes, inquiry questions, and receive caregiver updates.
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from app.database import get_db
from app.models import FamilyMessage, Resident, User
from app.schemas import FamilyMessageCreate, FamilyMessageOut
from app.routes.auth import get_current_user_from_token, get_authorized_resident_ids, log_audit_event

router = APIRouter(prefix="/family-messages", tags=["Family Communication"])

@router.post("", response_model=FamilyMessageOut, status_code=status.HTTP_201_CREATED)
def send_family_message(
    req: FamilyMessageCreate,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Sends a message between family member and caregiver regarding a resident."""
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    user = get_current_user_from_token(authorization, db)
    sender_name = user.full_name if user else "Family Contact"
    sender_role = user.role if user else "family"
    sender_id = user.id if user else None

    # Check authorized access if user is family
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and req.resident_id not in authorized_ids:
        raise HTTPException(status_code=403, detail="Access denied: You cannot send messages for this resident.")

    msg = FamilyMessage(
        resident_id=req.resident_id,
        sender_id=sender_id,
        sender_name=sender_name,
        sender_role=sender_role,
        subject=req.subject,
        message=req.message,
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    log_audit_event(db, user, "SEND_FAMILY_MESSAGE", f"Sent message '{req.subject}' regarding {resident.full_name}", resident.id)

    msg.resident_name = resident.full_name
    return msg

@router.get("/resident/{resident_id}", response_model=List[FamilyMessageOut])
def get_resident_messages(
    resident_id: int,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves conversation thread between family and caregivers for a resident."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(status_code=403, detail="Access denied for this resident's messages.")

    resident = db.query(Resident).filter(Resident.id == resident_id).first()
    res_name = resident.full_name if resident else "Unknown"

    messages = db.query(FamilyMessage).filter(
        FamilyMessage.resident_id == resident_id
    ).order_by(FamilyMessage.created_at.asc()).all()

    for m in messages:
        m.resident_name = res_name

    return messages

@router.put("/{message_id}/read")
def mark_message_read(message_id: int, db: Session = Depends(get_db)):
    """Marks a message as read."""
    m = db.query(FamilyMessage).filter(FamilyMessage.id == message_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Message not found")
    m.is_read = True
    db.commit()
    return {"status": "success", "message": "Marked as read", "is_read": True, "id": message_id}
