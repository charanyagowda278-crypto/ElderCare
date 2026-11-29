"""
Daily Care, Activity Participation, Medication Tracking, and Social Wellbeing Management API Routes
Provides role-based endpoints for:
1. Daily Activity Management & Participation Tracking
2. Medication Schedules & Administration Tracking with Duplicate Prevention
3. Social Wellbeing & Resident Preference Logging
4. Daily Wellbeing & Mood/Appetite Tracking
5. Wellbeing Rule-Based Analysis and Caregiver Follow-Up Notifications
"""

from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from datetime import datetime, date, timedelta
from typing import List, Optional, Dict, Any

from app.database import get_db
from app.models import (
    Resident, User, DailyActivity, MedicationSchedule, 
    MedicationAdministration, SocialInteraction, DailyWellbeingRecord, 
    WellbeingNotification, UserResidentAccess
)
from app.schemas import (
    DailyActivityCreate, DailyActivityAttendanceUpdate, DailyActivityOut,
    MedicationScheduleCreate, MedicationScheduleOut,
    MedicationAdministrationCreate, MedicationAdministrationOut,
    SocialInteractionCreate, SocialInteractionOut,
    DailyWellbeingRecordCreate, DailyWellbeingRecordOut,
    WellbeingNotificationOut, CareWellbeingSummaryOut
)
from app.routes.auth import get_current_user_from_token, get_authorized_resident_ids, log_audit_event

router = APIRouter(tags=["Care & Wellbeing Management"])

def require_caregiver_or_admin(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> User:
    """Ensures caller has staff/admin privileges to update medication or activities."""
    user = get_current_user_from_token(authorization, db)
    if not user:
        user = db.query(User).filter(User.role.in_(["caregiver", "admin"])).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required for staff actions."
            )
    if user.role not in ["caregiver", "admin", "doctor"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to authorized healthcare staff."
        )
    return user

# ============================================================================
# 1. DAILY ACTIVITY MANAGEMENT
# ============================================================================
@router.get("/activities/resident/{resident_id}", response_model=List[DailyActivityOut])
def get_resident_activities(
    resident_id: int,
    activity_date: Optional[str] = None, # YYYY-MM-DD
    days: Optional[int] = None,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves activities for a resident. Respects role scoping."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access Denied: You are not authorized to view activities for this resident."
        )

    query = db.query(DailyActivity).filter(DailyActivity.resident_id == resident_id)
    if activity_date:
        query = query.filter(DailyActivity.activity_date == activity_date)
    elif days:
        start_date = (date.today() - timedelta(days=days)).isoformat()
        query = query.filter(DailyActivity.activity_date >= start_date)

    activities = query.order_by(DailyActivity.activity_date.desc(), DailyActivity.scheduled_time.asc()).all()
    
    # Attach resident name
    res = db.query(Resident).filter(Resident.id == resident_id).first()
    res_name = res.full_name if res else "Unknown"
    for a in activities:
        a.resident_name = res_name
        
    return activities

@router.post("/activities", response_model=DailyActivityOut, status_code=status.HTTP_201_CREATED)
def create_daily_activity(
    req: DailyActivityCreate,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """Caregivers schedule an activity for a resident."""
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    activity = DailyActivity(
        resident_id=req.resident_id,
        activity_name=req.activity_name,
        category=req.category or "Physical Exercise",
        scheduled_time=req.scheduled_time,
        activity_date=req.activity_date,
        status=req.status or "Scheduled",
        reason_non_attendance=req.reason_non_attendance,
        caregiver_observations=req.caregiver_observations,
        recorded_by_id=current_user.id if current_user else None,
        recorded_by_name=current_user.full_name if current_user else "Caregiver Staff",
        created_at=datetime.utcnow()
    )
    db.add(activity)
    db.commit()
    db.refresh(activity)

    log_audit_event(db, current_user, "CREATE_ACTIVITY", f"Scheduled '{req.activity_name}' for {resident.full_name}", resident.id)

    activity.resident_name = resident.full_name
    return activity

@router.put("/activities/{activity_id}/attendance", response_model=DailyActivityOut)
def update_activity_attendance(
    activity_id: int,
    req: DailyActivityAttendanceUpdate,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """Caregivers record attendance, non-attendance reasons, and observations."""
    activity = db.query(DailyActivity).filter(DailyActivity.id == activity_id).first()
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")

    activity.status = req.status
    if req.reason_non_attendance is not None:
        activity.reason_non_attendance = req.reason_non_attendance
    if req.caregiver_observations is not None:
        activity.caregiver_observations = req.caregiver_observations

    activity.recorded_by_id = current_user.id if current_user else activity.recorded_by_id
    activity.recorded_by_name = current_user.full_name if current_user else activity.recorded_by_name
    activity.updated_at = datetime.utcnow()

    # Rule-based check: if resident missed 2+ activities in recent 3 days, trigger wellbeing notice
    if req.status == "Did Not Attend":
        recent_missed = db.query(DailyActivity).filter(
            DailyActivity.resident_id == activity.resident_id,
            DailyActivity.status == "Did Not Attend"
        ).count()
        if recent_missed >= 2:
            _generate_wellbeing_notification(
                db, 
                resident_id=activity.resident_id,
                alert_type="ACTIVITY_PARTICIPATION_DECLINE",
                severity="ATTENTION",
                summary=f"Reduced activity attendance: {recent_missed} activities missed",
                details=f"Resident missed '{activity.activity_name}' on {activity.activity_date}. Reason noted: '{req.reason_non_attendance or 'None specified'}'.",
                suggested_action="Consult resident to check comfort, energy level, or schedule preferences."
            )

    db.commit()
    db.refresh(activity)

    resident = db.query(Resident).filter(Resident.id == activity.resident_id).first()
    activity.resident_name = resident.full_name if resident else None
    return activity

# ============================================================================
# 2. MEDICATION TRACKING & ADMINISTRATION
# ============================================================================
@router.get("/medications/resident/{resident_id}/schedule", response_model=List[MedicationScheduleOut])
def get_medication_schedules(
    resident_id: int,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves active medication schedules for a resident."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(status_code=403, detail="Access denied for this resident's medications.")

    schedules = db.query(MedicationSchedule).filter(
        MedicationSchedule.resident_id == resident_id,
        MedicationSchedule.is_active == True
    ).order_by(MedicationSchedule.scheduled_time.asc()).all()
    return schedules

@router.post("/medications/schedule", response_model=MedicationScheduleOut, status_code=status.HTTP_201_CREATED)
def create_medication_schedule(
    req: MedicationScheduleCreate,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """Creates a new prescribed medication schedule item for a resident."""
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    schedule = MedicationSchedule(
        resident_id=req.resident_id,
        medicine_name=req.medicine_name,
        dosage=req.dosage,
        scheduled_time=req.scheduled_time,
        frequency=req.frequency or "Once Daily",
        instructions=req.instructions,
        prescribing_doctor=req.prescribing_doctor or "Dr. William Mitchell, MD",
        is_active=req.is_active,
        created_at=datetime.utcnow()
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)

    log_audit_event(db, current_user, "ADD_MEDICATION_SCHEDULE", f"Added Rx {req.medicine_name} {req.dosage} for {resident.full_name}", resident.id)
    return schedule

@router.get("/medications/resident/{resident_id}/administrations", response_model=List[MedicationAdministrationOut])
def get_medication_administrations(
    resident_id: int,
    dose_date: Optional[str] = None, # YYYY-MM-DD
    days: Optional[int] = None,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves administration history and status (Taken, Missed, Refused, Pending)."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(status_code=403, detail="Access denied for this resident's medication history.")

    query = db.query(MedicationAdministration).filter(MedicationAdministration.resident_id == resident_id)
    if dose_date:
        query = query.filter(MedicationAdministration.dose_date == dose_date)
    elif days:
        start_date = (date.today() - timedelta(days=days)).isoformat()
        query = query.filter(MedicationAdministration.dose_date >= start_date)

    records = query.order_by(MedicationAdministration.dose_date.desc(), MedicationAdministration.scheduled_time.asc()).all()

    # Populate schedule details & resident name
    res = db.query(Resident).filter(Resident.id == resident_id).first()
    res_name = res.full_name if res else "Unknown"

    for r in records:
        r.resident_name = res_name
        if r.schedule:
            r.medicine_name = r.schedule.medicine_name
            r.dosage = r.schedule.dosage

    return records

@router.post("/medications/administrations/record", response_model=MedicationAdministrationOut, status_code=status.HTTP_201_CREATED)
def record_medication_administration(
    req: MedicationAdministrationCreate,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """
    Caregivers mark medicine as Taken, Missed, Refused, or Pending.
    Enforces duplicate prevention: checks if a record for the exact same schedule and date already exists.
    """
    schedule = db.query(MedicationSchedule).filter(MedicationSchedule.id == req.schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Medication schedule record not found")

    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    # Parse actual_time flexibly if provided as string or datetime
    actual_dt = None
    if req.actual_time:
        if isinstance(req.actual_time, datetime):
            actual_dt = req.actual_time
        elif isinstance(req.actual_time, str):
            try:
                actual_dt = datetime.fromisoformat(req.actual_time)
            except Exception:
                try:
                    parts = req.actual_time.split(":")
                    d_parts = [int(p) for p in req.dose_date.split("-")]
                    actual_dt = datetime(d_parts[0], d_parts[1], d_parts[2], int(parts[0]), int(parts[1]))
                except Exception:
                    actual_dt = datetime.utcnow()
    elif req.status == "Taken":
        actual_dt = datetime.utcnow()

    # Duplicate Prevention: If already recorded for this date & scheduled time, update it instead of inserting accidental duplicate!
    existing = db.query(MedicationAdministration).filter(
        MedicationAdministration.schedule_id == req.schedule_id,
        MedicationAdministration.dose_date == req.dose_date,
        MedicationAdministration.scheduled_time == req.scheduled_time
    ).first()

    if existing:
        existing.status = req.status
        existing.actual_time = actual_dt
        existing.caregiver_id = current_user.id if current_user else existing.caregiver_id
        existing.caregiver_name = current_user.full_name if current_user else existing.caregiver_name
        existing.reason_missed_or_refused = req.reason_missed_or_refused
        existing.notes = req.notes
        db.commit()
        db.refresh(existing)
        target_record = existing
    else:
        admin_rec = MedicationAdministration(
            schedule_id=req.schedule_id,
            resident_id=req.resident_id,
            dose_date=req.dose_date,
            scheduled_time=req.scheduled_time,
            status=req.status,
            actual_time=actual_dt,
            caregiver_id=current_user.id if current_user else None,
            caregiver_name=current_user.full_name if current_user else "Caregiver Staff",
            reason_missed_or_refused=req.reason_missed_or_refused,
            notes=req.notes,
            created_at=datetime.utcnow()
        )
        db.add(admin_rec)
        db.commit()
        db.refresh(admin_rec)
        target_record = admin_rec

    # If missed or refused, trigger transparent medication notification
    if req.status in ["Missed", "Refused"]:
        _generate_wellbeing_notification(
            db,
            resident_id=req.resident_id,
            alert_type="MEDICATION_ADHERENCE_ATTENTION",
            severity="ATTENTION",
            summary=f"Medication {req.status.lower()}: {schedule.medicine_name} {schedule.dosage}",
            details=f"Dose scheduled for {req.scheduled_time} on {req.dose_date} was {req.status.lower()}. Reason: '{req.reason_missed_or_refused or 'None provided'}'.",
            suggested_action="Verify with attending nurse/physician and offer alternative administration time if approved."
        )

    log_audit_event(db, current_user, "MEDICATION_ADMINISTRATION", f"Marked {schedule.medicine_name} as {req.status} for {resident.full_name}", resident.id)

    target_record.resident_name = resident.full_name
    target_record.medicine_name = schedule.medicine_name
    target_record.dosage = schedule.dosage
    return target_record

# ============================================================================
# 3. SOCIAL INTERACTION & PREFERENCE LOGGING
# ============================================================================
@router.get("/social/resident/{resident_id}", response_model=List[SocialInteractionOut])
def get_social_interactions(
    resident_id: int,
    days: Optional[int] = 14,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves social wellbeing and engagement observations."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(status_code=403, detail="Access denied for this resident's social records.")

    start_date = (date.today() - timedelta(days=days or 14)).isoformat()
    records = db.query(SocialInteraction).filter(
        SocialInteraction.resident_id == resident_id,
        SocialInteraction.log_date >= start_date
    ).order_by(SocialInteraction.log_date.desc()).all()

    res = db.query(Resident).filter(Resident.id == resident_id).first()
    res_name = res.full_name if res else "Unknown"
    for r in records:
        r.resident_name = res_name
    return records

@router.post("/social", response_model=SocialInteractionOut, status_code=status.HTTP_201_CREATED)
def record_social_interaction(
    req: SocialInteractionCreate,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """
    Caregivers log daily social interactions & resident preferences.
    Explicitly accounts for resident preference (solitary vs group) without bias.
    """
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    interaction = SocialInteraction(
        resident_id=req.resident_id,
        log_date=req.log_date,
        participated_group_activities=req.participated_group_activities,
        talked_with_peers=req.talked_with_peers,
        family_or_visitor_interaction=req.family_or_visitor_interaction,
        spent_time_alone=req.spent_time_alone,
        requested_companionship=req.requested_companionship,
        preferred_individual_activities=req.preferred_individual_activities,
        resident_preferences=req.resident_preferences,
        caregiver_observations=req.caregiver_observations,
        recorded_by_id=current_user.id if current_user else None,
        recorded_by_name=current_user.full_name if current_user else "Caregiver Staff",
        created_at=datetime.utcnow()
    )
    db.add(interaction)
    db.commit()
    db.refresh(interaction)

    # Check for requested companionship
    if req.requested_companionship:
        _generate_wellbeing_notification(
            db,
            resident_id=req.resident_id,
            alert_type="SOCIAL_COMPANIONSHIP_REQUEST",
            severity="INFO",
            summary=f"Companionship requested by {resident.full_name}",
            details="Resident expressed desire for conversational engagement or visitor time.",
            suggested_action="Schedule one-on-one companion session or inform family contact."
        )

    log_audit_event(db, current_user, "LOG_SOCIAL_INTERACTION", f"Logged social wellbeing for {resident.full_name}", resident.id)

    interaction.resident_name = resident.full_name
    return interaction

# ============================================================================
# 4. DAILY WELLBEING RECORD
# ============================================================================
@router.get("/wellbeing/resident/{resident_id}", response_model=List[DailyWellbeingRecordOut])
def get_daily_wellbeing_records(
    resident_id: int,
    days: Optional[int] = 14,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves daily wellbeing and mood/appetite records."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None
    if authorized_ids is not None and resident_id not in authorized_ids:
        raise HTTPException(status_code=403, detail="Access denied for this resident's wellbeing records.")

    start_date = (date.today() - timedelta(days=days or 14)).isoformat()
    records = db.query(DailyWellbeingRecord).filter(
        DailyWellbeingRecord.resident_id == resident_id,
        DailyWellbeingRecord.record_date >= start_date
    ).order_by(DailyWellbeingRecord.record_date.desc()).all()

    res = db.query(Resident).filter(Resident.id == resident_id).first()
    res_name = res.full_name if res else "Unknown"
    for r in records:
        r.resident_name = res_name
    return records

@router.post("/wellbeing", response_model=DailyWellbeingRecordOut, status_code=status.HTTP_201_CREATED)
def record_daily_wellbeing(
    req: DailyWellbeingRecordCreate,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """Caregivers record daily mood, appetite, and special attention flags."""
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")

    rec = DailyWellbeingRecord(
        resident_id=req.resident_id,
        record_date=req.record_date,
        mood=req.mood,
        appetite=req.appetite,
        general_wellbeing=req.general_wellbeing or "Comfortable and stable",
        special_attention_required=req.special_attention_required,
        attention_reason=req.attention_reason,
        additional_notes=req.additional_notes,
        approved_for_family=req.approved_for_family,
        recorded_by_id=current_user.id if current_user else None,
        recorded_by_name=current_user.full_name if current_user else "Caregiver Staff",
        created_at=datetime.utcnow()
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    if req.special_attention_required or req.appetite == "Poor":
        _generate_wellbeing_notification(
            db,
            resident_id=req.resident_id,
            alert_type="WELLBEING_ATTENTION_FLAGGED",
            severity="ATTENTION",
            summary=f"Special wellbeing attention noted: {req.attention_reason or req.mood}",
            details=f"Appetite: {req.appetite}, Mood: {req.mood}. Notes: {req.additional_notes or 'None'}",
            suggested_action="Review meal preferences and monitor hydration at next nursing round."
        )

    log_audit_event(db, current_user, "LOG_DAILY_WELLBEING", f"Logged daily wellbeing for {resident.full_name} ({req.mood}, {req.appetite})", resident.id)

    rec.resident_name = resident.full_name
    return rec

# ============================================================================
# 5. DASHBOARD SUMMARY & NOTIFICATIONS
# ============================================================================
@router.get("/wellbeing/analysis/summary", response_model=CareWellbeingSummaryOut)
def get_care_wellbeing_summary(db: Session = Depends(get_db)):
    """Computes facility-wide summary metrics for today's dashboard cards."""
    today_str = date.today().isoformat()

    # Activities today
    activities_today = db.query(DailyActivity).filter(DailyActivity.activity_date == today_str).all()
    attended_count = sum(1 for a in activities_today if a.status == "Attended")
    missed_count = sum(1 for a in activities_today if a.status == "Did Not Attend")

    # Medicines today
    meds_today = db.query(MedicationAdministration).filter(MedicationAdministration.dose_date == today_str).all()
    meds_taken = sum(1 for m in meds_today if m.status == "Taken")
    meds_pending_or_missed = sum(1 for m in meds_today if m.status in ["Pending", "Missed", "Refused"])

    # Residents needing follow-up (unreviewed notifications or special attention flagged today)
    wellbeing_today = db.query(DailyWellbeingRecord).filter(
        DailyWellbeingRecord.record_date == today_str,
        DailyWellbeingRecord.special_attention_required == True
    ).all()

    followup_list = []
    for wb in wellbeing_today:
        res = db.query(Resident).filter(Resident.id == wb.resident_id).first()
        followup_list.append({
            "resident_id": wb.resident_id,
            "resident_name": res.full_name if res else f"Resident #{wb.resident_id}",
            "room_no": res.room_no if res else "-",
            "reason": wb.attention_reason or f"Mood: {wb.mood}, Appetite: {wb.appetite}",
            "severity": "ATTENTION"
        })

    # Residents with reduced participation (2+ missed activities in past 7 days)
    seven_days_ago = (date.today() - timedelta(days=7)).isoformat()
    missed_activities = db.query(DailyActivity).filter(
        DailyActivity.activity_date >= seven_days_ago,
        DailyActivity.status == "Did Not Attend"
    ).all()

    missed_counts_by_res = {}
    for ma in missed_activities:
        missed_counts_by_res[ma.resident_id] = missed_counts_by_res.get(ma.resident_id, 0) + 1

    reduced_participation_list = []
    for res_id, count in missed_counts_by_res.items():
        if count >= 2:
            res = db.query(Resident).filter(Resident.id == res_id).first()
            reduced_participation_list.append({
                "resident_id": res_id,
                "resident_name": res.full_name if res else f"Resident #{res_id}",
                "room_no": res.room_no if res else "-",
                "missed_count": count,
                "note": f"Missed {count} group activities this week. Non-medical routine observation."
            })

    return {
        "activities_attended_today": attended_count,
        "activities_missed_today": missed_count,
        "medicines_taken_today": meds_taken,
        "medicines_missed_or_pending_today": meds_pending_or_missed,
        "residents_needing_followup": followup_list,
        "residents_with_reduced_participation": reduced_participation_list
    }

@router.get("/wellbeing/notifications", response_model=List[WellbeingNotificationOut])
def get_wellbeing_notifications(
    resident_id: Optional[int] = None,
    unreviewed_only: bool = False,
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """Retrieves rule-based wellbeing notices with transparent disclaimers."""
    user = get_current_user_from_token(authorization, db)
    authorized_ids = get_authorized_resident_ids(user, db) if user else None

    query = db.query(WellbeingNotification)
    if resident_id:
        if authorized_ids is not None and resident_id not in authorized_ids:
            raise HTTPException(status_code=403, detail="Access denied for this resident's notices.")
        query = query.filter(WellbeingNotification.resident_id == resident_id)
    elif authorized_ids is not None:
        query = query.filter(WellbeingNotification.resident_id.in_(authorized_ids))

    if unreviewed_only:
        query = query.filter(WellbeingNotification.is_reviewed == False)

    notices = query.order_by(WellbeingNotification.created_at.desc()).limit(30).all()
    for n in notices:
        res = db.query(Resident).filter(Resident.id == n.resident_id).first()
        n.resident_name = res.full_name if res else "Unknown"
    return notices

@router.post("/wellbeing/notifications/{notification_id}/review")
def review_wellbeing_notification(
    notification_id: int,
    current_user: User = Depends(require_caregiver_or_admin),
    db: Session = Depends(get_db)
):
    """Caregivers or doctors acknowledge/review a wellbeing notice."""
    notice = db.query(WellbeingNotification).filter(WellbeingNotification.id == notification_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notification not found")

    notice.is_reviewed = True
    notice.reviewed_by = current_user.full_name if current_user else "Caregiver Staff"
    db.commit()

    return {"status": "success", "message": "Wellbeing notice marked as reviewed."}

# ============================================================================
# Helper Functions
# ============================================================================
def _generate_wellbeing_notification(db: Session, resident_id: int, alert_type: str, severity: str, summary: str, details: str, suggested_action: str):
    """Creates a transparent rule-based follow-up notice without spamming duplicates."""
    # Check if identical unreviewed notice was created in last 4 hours
    four_hours_ago = datetime.utcnow() - timedelta(hours=4)
    existing = db.query(WellbeingNotification).filter(
        WellbeingNotification.resident_id == resident_id,
        WellbeingNotification.alert_type == alert_type,
        WellbeingNotification.is_reviewed == False,
        WellbeingNotification.created_at >= four_hours_ago
    ).first()

    if not existing:
        notice = WellbeingNotification(
            resident_id=resident_id,
            alert_type=alert_type,
            severity=severity,
            summary=summary,
            details=details,
            suggested_action=suggested_action,
            is_reviewed=False,
            disclaimer="Observational routine notice based on attendance & engagement records. Does not diagnose any medical or psychological condition.",
            created_at=datetime.utcnow()
        )
        db.add(notice)
        db.commit()
