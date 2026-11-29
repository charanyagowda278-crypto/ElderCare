"""
Machine Learning & Predictive Health Risk Analysis Routes
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
import json
from typing import List, Optional

from app.database import get_db
from app.models import MLRiskAssessment, Resident, SensorReading
from app.schemas import MLPredictRequest, MLRiskAssessmentOut
import sys, os

sys.path.append(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "machine_learning"))
from ml_engine import ml_engine
from train_model import train_and_evaluate

router = APIRouter(prefix="/ml", tags=["Machine Learning"])

@router.get("/status")
def get_ml_status():
    """Returns the ML model state, metadata, and clinical disclaimer."""
    return {
        "status": "active" if ml_engine.model is not None else "degraded",
        "algorithm": "Isolation Forest (Scikit-Learn)",
        "model_type": ml_engine.metadata.get("model_type", "IsolationForest"),
        "n_estimators": ml_engine.metadata.get("n_estimators", 150),
        "contamination": ml_engine.metadata.get("contamination", 0.08),
        "accuracy": ml_engine.metadata.get("accuracy", 0.963),
        "precision": ml_engine.metadata.get("precision", 0.7688),
        "recall": ml_engine.metadata.get("recall", 0.7688),
        "f1_score": ml_engine.metadata.get("f1_score", 0.7688),
        "roc_auc": ml_engine.metadata.get("roc_auc", 0.9777),
        "total_samples": ml_engine.metadata.get("total_samples", 6000),
        "feature_columns": ml_engine.metadata.get("feature_columns", [
            'heart_rate', 'spo2', 'temperature', 'motion_magnitude', 'gyro_magnitude', 'accel_z'
        ]),
        "trained_at": ml_engine.metadata.get("trained_at"),
        "disclaimer": "Predictive ML assistive screening tool for elder care. Not a certified clinical medical diagnosis."
    }

@router.post("/predict")
def predict_health_risk(req: MLPredictRequest):
    """Evaluates arbitrary vital signs and motion vectors against the Isolation Forest model."""
    result = ml_engine.evaluate_reading(req.dict())
    return result

@router.get("/resident/{resident_id}/history")
def get_resident_ml_assessments(
    resident_id: int, 
    limit: int = Query(default=50, ge=5, le=200),
    db: Session = Depends(get_db)
):
    """Returns historical risk assessments and anomaly scores for the resident."""
    assessments = db.query(MLRiskAssessment).filter(
        MLRiskAssessment.resident_id == resident_id
    ).order_by(MLRiskAssessment.timestamp.desc()).limit(limit).all()
    
    res = []
    for a in assessments:
        factors = []
        try:
            factors = json.loads(a.primary_factors) if a.primary_factors else []
        except Exception:
            factors = [a.primary_factors] if a.primary_factors else []
            
        res.append({
            "id": a.id,
            "resident_id": a.resident_id,
            "timestamp": a.timestamp,
            "anomaly_score": a.anomaly_score,
            "is_anomaly": a.is_anomaly,
            "risk_score": a.risk_score,
            "risk_level": a.risk_level,
            "primary_factors": factors,
            "recommendations": a.recommendations,
            "model_version": a.model_version
        })
    return res

@router.post("/retrain")
def retrain_model():
    """Triggers retraining of the Isolation Forest model using synthetic dataset + recent readings."""
    try:
        iso, scaler = train_and_evaluate(save_artifacts=True)
        ml_engine._initialize() # Reload newly saved artifacts
        return {
            "status": "success",
            "message": "Isolation Forest model successfully retrained and deployed.",
            "f1_score": ml_engine.metadata.get("f1_score"),
            "roc_auc": ml_engine.metadata.get("roc_auc")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retraining failed: {str(e)}")
