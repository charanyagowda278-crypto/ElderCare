"""
Alerts & Notifications Management API Routes
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from app.database import get_db
from app.models import Alert, Resident
from app.schemas import AlertOut, AlertAcknowledge, AlertResolve

router = APIRouter(prefix="/alerts", tags=["Alerts & Notifications"])

@router.get("", response_model=List[AlertOut])
def get_alerts(
    resident_id: Optional[int] = None,
    category: Optional[str] = None,
    unresolved_only: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Alert).join(Resident, Alert.resident_id == Resident.id)
    
    if resident_id:
        query = query.filter(Alert.resident_id == resident_id)
    if category:
        query = query.filter(Alert.category == category)
    if unresolved_only:
        query = query.filter(Alert.is_resolved == False)
        
    alerts = query.order_by(Alert.timestamp.desc()).limit(limit).all()
    
    # Enrich with resident name
    res = []
    for a in alerts:
        res.append({
            "id": a.id,
            "resident_id": a.resident_id,
            "resident_name": a.resident.full_name if a.resident else f"Resident #{a.resident_id}",
            "device_id": a.device_id,
            "timestamp": a.timestamp,
            "category": a.category,
            "title": a.title,
            "message": a.message,
            "metric_values": a.metric_values,
            "is_acknowledged": a.is_acknowledged,
            "acknowledged_by": a.acknowledged_by,
            "acknowledged_at": a.acknowledged_at,
            "is_resolved": a.is_resolved,
            "resolved_at": a.resolved_at,
            "resolution_notes": a.resolution_notes
        })
    return res

@router.post("/{alert_id}/acknowledge")
def acknowledge_alert(
    alert_id: int, 
    ack: AlertAcknowledge, 
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    alert.is_acknowledged = True
    alert.acknowledged_by = ack.acknowledged_by
    alert.acknowledged_at = datetime.utcnow()
    db.commit()
    db.refresh(alert)
    return {"status": "success", "message": "Alert acknowledged", "alert_id": alert.id}

@router.post("/{alert_id}/resolve")
def resolve_alert(
    alert_id: int, 
    res: AlertResolve, 
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
        
    alert.is_resolved = True
    alert.resolved_at = datetime.utcnow()
    alert.resolution_notes = res.resolution_notes
    if not alert.is_acknowledged:
        alert.is_acknowledged = True
        alert.acknowledged_at = alert.resolved_at
    db.commit()
    db.refresh(alert)
    return {"status": "success", "message": "Alert marked as resolved", "alert_id": alert.id}
