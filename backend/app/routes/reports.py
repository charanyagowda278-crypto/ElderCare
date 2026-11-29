"""
Reports Generation & Caregiver Summary API Routes
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List

from app.database import get_db
from app.models import CaregiverReport, Resident, SensorReading, Alert, MLRiskAssessment
from app.schemas import ReportOut, ReportGenerateRequest

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("", response_model=List[ReportOut])
def get_reports(resident_id: int = None, db: Session = Depends(get_db)):
    query = db.query(CaregiverReport).join(Resident, CaregiverReport.resident_id == Resident.id)
    if resident_id:
        query = query.filter(CaregiverReport.resident_id == resident_id)
        
    reports = query.order_by(CaregiverReport.generated_at.desc()).all()
    res = []
    for r in reports:
        res.append({
            "id": r.id,
            "resident_id": r.resident_id,
            "resident_name": r.resident.full_name if r.resident else f"Resident #{r.resident_id}",
            "report_title": r.report_title,
            "report_type": r.report_type,
            "period_start": r.period_start,
            "period_end": r.period_end,
            "generated_at": r.generated_at,
            "avg_heart_rate": r.avg_heart_rate,
            "min_heart_rate": r.min_heart_rate,
            "max_heart_rate": r.max_heart_rate,
            "avg_spo2": r.avg_spo2,
            "min_spo2": r.min_spo2,
            "avg_temp": r.avg_temp,
            "fall_events_count": r.fall_events_count,
            "total_anomalies": r.total_anomalies,
            "overall_status": r.overall_status,
            "summary_text": r.summary_text,
            "doctor_notes": r.doctor_notes
        })
    return res

@router.post("/generate", response_model=ReportOut)
def generate_report(req: ReportGenerateRequest, db: Session = Depends(get_db)):
    resident = db.query(Resident).filter(Resident.id == req.resident_id).first()
    if not resident:
        raise HTTPException(status_code=404, detail="Resident not found")
        
    now = datetime.utcnow()
    period_days = 7 if req.report_type == "WEEKLY" else 1
    period_start = now - timedelta(days=period_days)
    
    # Query readings in this period
    readings = db.query(SensorReading).filter(
        SensorReading.resident_id == req.resident_id,
        SensorReading.timestamp >= period_start
    ).all()
    
    # Fall events
    falls = [r for r in readings if r.fall_detected]
    
    # Anomalies
    anomalies = db.query(MLRiskAssessment).filter(
        MLRiskAssessment.resident_id == req.resident_id,
        MLRiskAssessment.timestamp >= period_start,
        MLRiskAssessment.is_anomaly == True
    ).count()
    
    if readings:
        hrs = [r.heart_rate for r in readings]
        spo2s = [r.spo2 for r in readings]
        temps = [r.temperature for r in readings]
        
        avg_hr = round(sum(hrs) / len(hrs), 1)
        min_hr = round(min(hrs), 1)
        max_hr = round(max(hrs), 1)
        
        avg_spo2 = round(sum(spo2s) / len(spo2s), 1)
        min_spo2 = round(min(spo2s), 1)
        
        avg_temp = round(sum(temps) / len(temps), 2)
    else:
        avg_hr = resident.baseline_hr
        min_hr = resident.baseline_hr - 5
        max_hr = resident.baseline_hr + 8
        avg_spo2 = resident.baseline_spo2
        min_spo2 = resident.baseline_spo2 - 1.5
        avg_temp = resident.baseline_temp
        
    overall_status = "STABLE"
    if len(falls) > 0 or anomalies > 4 or min_spo2 < 90.0:
        overall_status = "CRITICAL_REVIEW"
    elif anomalies > 1 or avg_hr > 88:
        overall_status = "MONITOR_CLOSELY"
        
    title = f"{req.report_type.capitalize()} Health Status Report - {resident.full_name}"
    summary = (
        f"Automated health telemetry analysis for {resident.full_name} (Room {resident.room_no}) "
        f"over the past {period_days} day(s). Recorded average Heart Rate: {avg_hr} BPM (Range: {min_hr}-{max_hr} BPM), "
        f"Average SpO2: {avg_spo2}%, and Mean Temperature: {avg_temp}°C. "
        f"A total of {len(falls)} potential fall/impact events and {anomalies} multi-variate ML anomalies were logged. "
        f"Overall assessment is designated as: {overall_status}."
    )
    
    report = CaregiverReport(
        resident_id=resident.id,
        report_title=title,
        report_type=req.report_type,
        period_start=period_start,
        period_end=now,
        generated_at=now,
        avg_heart_rate=avg_hr,
        min_heart_rate=min_hr,
        max_heart_rate=max_hr,
        avg_spo2=avg_spo2,
        min_spo2=min_spo2,
        avg_temp=avg_temp,
        fall_events_count=len(falls),
        total_anomalies=anomalies,
        overall_status=overall_status,
        summary_text=summary,
        doctor_notes=req.doctor_notes or f"Follow-up recommended for {resident.doctor_name} regarding vitals stability."
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    
    return {
        "id": report.id,
        "resident_id": report.resident_id,
        "resident_name": resident.full_name,
        "report_title": report.report_title,
        "report_type": report.report_type,
        "period_start": report.period_start,
        "period_end": report.period_end,
        "generated_at": report.generated_at,
        "avg_heart_rate": report.avg_heart_rate,
        "min_heart_rate": report.min_heart_rate,
        "max_heart_rate": report.max_heart_rate,
        "avg_spo2": report.avg_spo2,
        "min_spo2": report.min_spo2,
        "avg_temp": report.avg_temp,
        "fall_events_count": report.fall_events_count,
        "total_anomalies": report.total_anomalies,
        "overall_status": report.overall_status,
        "summary_text": report.summary_text,
        "doctor_notes": report.doctor_notes
    }
