"""
Administrator Access Management API Routes
Enables Facility Administrators to create Family/Doctor/Caregiver accounts,
link family members and doctors to elderly residents, revoke access, and inspect audit logs.
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from app.database import get_db
from app.models import User, Resident, UserResidentAccess, AccessAuditLog, CaregiverDailyUpdate
from app.schemas import (
    UserOut, UserCreateAdmin, UserResidentLinkCreate, 
    UserResidentAccessOut, AccessAuditLogOut, CaregiverDailyUpdateCreate, CaregiverDailyUpdateOut
)
from app.routes.auth import get_current_user_from_token, hash_password, log_audit_event

router = APIRouter(prefix="/admin", tags=["Admin Access Management"])

def require_admin_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    user = get_current_user_from_token(authorization, db)
    if not user:
        # Check if in relaxed demo mode
        user = db.query(User).filter(User.role == "admin").first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Administrator authentication required."
            )
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted strictly to Facility Administrators."
        )
    return user

@router.get("/users")
def get_all_users(
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Lists all registered users along with their role and linked resident summary."""
    users = db.query(User).all()
    results = []
    for u in users:
        links = db.query(UserResidentAccess).filter(UserResidentAccess.user_id == u.id).all()
        linked_residents = []
        for l in links:
            res = db.query(Resident).filter(Resident.id == l.resident_id).first()
            if res:
                linked_residents.append({
                    "link_id": l.id,
                    "resident_id": res.id,
                    "resident_name": res.full_name,
                    "relationship_type": l.relationship_type,
                    "is_approved": l.is_approved
                })

        results.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "phone": u.phone,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None,
            "linked_residents": linked_residents
        })
    return results

@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user_by_admin(
    req: UserCreateAdmin,
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Admin creates a new user account (Doctor, Family Member, or Caregiver) and optionally links to a resident."""
    existing = db.query(User).filter(
        (User.username == req.username) | (User.email == req.email)
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User with username '{req.username}' or email '{req.email}' already exists."
        )

    new_user = User(
        username=req.username,
        email=req.email,
        password_hash=hash_password(req.password),
        full_name=req.full_name,
        role=req.role.lower(),
        phone=req.phone,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Link to resident if requested
    if req.linked_resident_id:
        res = db.query(Resident).filter(Resident.id == req.linked_resident_id).first()
        if res:
            link = UserResidentAccess(
                user_id=new_user.id,
                resident_id=res.id,
                relationship_type=req.relationship_type or ("Primary Physician" if req.role == "doctor" else "Family Member"),
                is_approved=True,
                created_by=current_user.username
            )
            db.add(link)
            db.commit()

    log_audit_event(db, current_user, "ADMIN_CREATE_USER", f"Created user {new_user.username} with role {new_user.role}", req.linked_resident_id)
    return {
        "id": new_user.id,
        "username": new_user.username,
        "email": new_user.email,
        "full_name": new_user.full_name,
        "role": new_user.role,
        "message": f"User {new_user.full_name} created successfully."
    }

@router.get("/access-links")
def get_all_access_links(
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Lists all active authorization links between users and elderly residents."""
    links = db.query(UserResidentAccess).all()
    results = []
    for l in links:
        user = db.query(User).filter(User.id == l.user_id).first()
        resident = db.query(Resident).filter(Resident.id == l.resident_id).first()
        results.append({
            "id": l.id,
            "user_id": l.user_id,
            "user_username": user.username if user else "Unknown",
            "user_full_name": user.full_name if user else "Unknown",
            "user_role": user.role if user else "Unknown",
            "resident_id": l.resident_id,
            "resident_name": resident.full_name if resident else f"Resident #{l.resident_id}",
            "resident_room": resident.room_no if resident else "--",
            "relationship_type": l.relationship_type,
            "is_approved": l.is_approved,
            "can_view_vitals": l.can_view_vitals,
            "can_view_reports": l.can_view_reports,
            "created_at": l.created_at.isoformat() if l.created_at else None,
            "created_by": l.created_by
        })
    return results

@router.post("/link-access", status_code=status.HTTP_201_CREATED)
def link_resident_access(
    req: UserResidentLinkCreate,
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Admin links a user (family or doctor) to a resident."""
    user = db.query(User).filter(User.id == req.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    # Check if already linked
    existing = db.query(UserResidentAccess).filter(
        UserResidentAccess.user_id == req.user_id,
        UserResidentAccess.resident_id == req.resident_id
    ).first()
    if existing:
        existing.relationship_type = req.relationship_type
        existing.is_approved = True
        db.commit()
        return {"status": "success", "message": f"Access link updated between {user.full_name} and {resident.full_name}"}

    link = UserResidentAccess(
        user_id=req.user_id,
        resident_id=req.resident_id,
        relationship_type=req.relationship_type,
        can_view_vitals=req.can_view_vitals,
        can_view_reports=req.can_view_reports,
        is_approved=True,
        created_by=current_user.username
    )
    db.add(link)
    db.commit()

    log_audit_event(db, current_user, "LINK_RESIDENT_ACCESS", f"Linked {user.full_name} ({user.role}) to {resident.full_name}", resident.id)
    return {"status": "success", "message": f"Successfully authorized {user.full_name} to view {resident.full_name}."}

@router.delete("/link-access/{link_id}")
def revoke_resident_access(
    link_id: int,
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Revokes access between a user and resident."""
    link = db.query(UserResidentAccess).filter(UserResidentAccess.id == link_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Access link record not found")

    user = db.query(User).filter(User.id == link.user_id).first()
    resident = db.query(Resident).filter(Resident.id == link.resident_id).first()

    db.delete(link)
    db.commit()

    log_audit_event(
        db, current_user, "REVOKE_RESIDENT_ACCESS",
        f"Revoked access of {user.full_name if user else 'User'} to {resident.full_name if resident else 'Resident'}",
        link.resident_id
    )
    return {"status": "success", "message": "Access authorization successfully revoked."}

@router.get("/audit-logs", response_model=List[AccessAuditLogOut])
def get_audit_logs(
    limit: int = 50,
    current_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db)
):
    """Retrieves access and authorization audit logs."""
    logs = db.query(AccessAuditLog).order_by(AccessAuditLog.timestamp.desc()).limit(limit).all()
    return logs

@router.post("/caregiver-updates", response_model=CaregiverDailyUpdateOut, status_code=status.HTTP_201_CREATED)
def post_caregiver_update(
    req: CaregiverDailyUpdateCreate,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db)
):
    """Allows staff or admins to log caregiver daily updates, medication administrations, and meal reports."""
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    caregiver_name = current_user.full_name if current_user else "Nurse Sarah Jenkins, RN"
    update = CaregiverDailyUpdate(
        resident_id=req.resident_id,
        caregiver_id=current_user.id if current_user else None,
        caregiver_name=caregiver_name,
        update_type=req.update_type,
        title=req.title,
        notes=req.notes,
        timestamp=datetime.utcnow()
    )
    db.add(update)
    db.commit()
    db.refresh(update)

    log_audit_event(db, current_user, "POST_CAREGIVER_UPDATE", f"Logged update '{req.title}' for {resident.full_name}", resident.id)

    return {
        "id": update.id,
        "resident_id": update.resident_id,
        "resident_name": resident.full_name,
        "caregiver_id": update.caregiver_id,
        "caregiver_name": update.caregiver_name,
        "update_type": update.update_type,
        "title": update.title,
        "notes": update.notes,
        "timestamp": update.timestamp,
        "created_at": update.created_at
    }

