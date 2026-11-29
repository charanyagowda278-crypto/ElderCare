"""
Machine Learning Inference Engine for Elder Care Monitoring
- Loads trained IsolationForest & StandardScaler
- Evaluates real-time sensor packets
- Computes calibrated Health Risk Score (0 - 100)
- Identifies contributing physiological/kinematic factors
- Disclaims clinical diagnostic certification
"""

import os
import json
import joblib
import numpy as np
from typing import Dict, Any, List

FEATURE_COLUMNS = [
    'heart_rate',
    'spo2',
    'temperature',
    'motion_magnitude',
    'gyro_magnitude',
    'accel_z'
]

class MLEngine:
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(MLEngine, cls).__new__(cls)
            cls._instance._initialize()
        return cls._instance
        
    def _initialize(self):
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.model_path = os.path.join(base_dir, 'eldercare_anomaly_model.joblib')
        self.scaler_path = os.path.join(base_dir, 'eldercare_scaler.joblib')
        self.metadata_path = os.path.join(base_dir, 'model_metadata.json')
        
        self.model = None
        self.scaler = None
        self.metadata = {}
        
        if os.path.exists(self.model_path) and os.path.exists(self.scaler_path):
            try:
                self.model = joblib.load(self.model_path)
                self.scaler = joblib.load(self.scaler_path)
                if os.path.exists(self.metadata_path):
                    with open(self.metadata_path, 'r') as f:
                        self.metadata = json.load(f)
                print("[MLEngine] Successfully loaded IsolationForest model & scaler artifacts.")
            except Exception as e:
                print(f"[MLEngine] Warning: Error loading model artifacts: {e}")
        else:
            print("[MLEngine] Warning: Model artifacts not found. Engine will use rule-based fallback.")

    def evaluate_reading(self, reading: Dict[str, Any]) -> Dict[str, Any]:
        """
        Takes raw sensor telemetry and returns ML risk assessment:
        {
          "is_anomaly": bool,
          "anomaly_score": float,
          "risk_score": float (0-100),
          "risk_level": "NORMAL" | "NEEDS_ATTENTION" | "HIGH_ATTENTION",
          "primary_factors": List[str],
          "recommendations": str,
          "disclaimer": str
        }
        """
        hr = float(reading.get('heart_rate', 72.0))
        spo2 = float(reading.get('spo2', 98.0))
        temp = float(reading.get('temperature', 36.6))
        
        ax = float(reading.get('accel_x', 0.0))
        ay = float(reading.get('accel_y', 0.8))
        az = float(reading.get('accel_z', 0.5))
        
        gx = float(reading.get('gyro_x', 0.0))
        gy = float(reading.get('gyro_y', 0.0))
        gz = float(reading.get('gyro_z', 0.0))
        
        motion_mag = float(reading.get('motion_magnitude') or np.sqrt(ax**2 + ay**2 + az**2))
        gyro_mag = float(reading.get('gyro_magnitude') or np.sqrt(gx**2 + gy**2 + gz**2))
        fall_flag = bool(reading.get('fall_detected', False))
        
        # 1. ML Isolation Forest Evaluation
        is_ml_anomaly = False
        anomaly_score = 0.0
        
        if self.model is not None and self.scaler is not None:
            features = np.array([[hr, spo2, temp, motion_mag, gyro_mag, az]])
            scaled_feat = self.scaler.transform(features)
            raw_pred = self.model.predict(scaled_feat)[0] # -1 = anomaly, 1 = normal
            decision_score = self.model.decision_function(scaled_feat)[0]
            is_ml_anomaly = bool(raw_pred == -1)
            anomaly_score = float(round(-decision_score, 4))
            
        # 2. Contributing physiological factor extraction
        primary_factors: List[str] = []
        severity_points = 0.0
        
        # Sudden impact or fall
        if fall_flag or motion_mag > 2.5:
            primary_factors.append(f"Sudden acceleration spike ({motion_mag:.2f}g) indicating potential impact/fall")
            severity_points += 55.0
        elif motion_mag > 1.8:
            primary_factors.append(f"Elevated movement/tremor activity ({motion_mag:.2f}g)")
            severity_points += 15.0
            
        # Heart rate evaluation
        if hr > 120:
            primary_factors.append(f"Severe Tachycardia: Heart rate significantly elevated ({hr:.0f} BPM)")
            severity_points += 35.0
        elif hr > 100:
            primary_factors.append(f"Mild Tachycardia: Elevated heart rate ({hr:.0f} BPM)")
            severity_points += 18.0
        elif hr < 48:
            primary_factors.append(f"Severe Bradycardia: Abnormally low pulse ({hr:.0f} BPM)")
            severity_points += 35.0
        elif hr < 55:
            primary_factors.append(f"Mild Bradycardia: Low heart rate ({hr:.0f} BPM)")
            severity_points += 15.0
            
        # SpO2 evaluation
        if spo2 < 88.0:
            primary_factors.append(f"Critical Hypoxemia: SpO2 critically low ({spo2:.1f}%)")
            severity_points += 45.0
        elif spo2 < 93.0:
            primary_factors.append(f"Oxygen Desaturation: Below normal baseline ({spo2:.1f}%)")
            severity_points += 22.0
            
        # Temperature evaluation
        if temp >= 38.5:
            primary_factors.append(f"High pyrexia/fever detected ({temp:.1f}°C)")
            severity_points += 25.0
        elif temp >= 37.8:
            primary_factors.append(f"Elevated body temperature ({temp:.1f}°C)")
            severity_points += 12.0
        elif temp <= 35.0:
            primary_factors.append(f"Hypothermia warning: Low body temperature ({temp:.1f}°C)")
            severity_points += 28.0
            
        # Isolation Forest contribution
        if is_ml_anomaly:
            severity_points += 20.0
            if not primary_factors:
                primary_factors.append("Multi-variate statistical divergence from elder personal baseline")

        # Normalized Risk Score (0 - 100)
        risk_score = min(100.0, max(5.0, severity_points + (10.0 if is_ml_anomaly else 0.0)))
        
        # Categorize
        if risk_score >= 60.0 or fall_flag or spo2 < 89.0:
            risk_level = "HIGH_ATTENTION"
            recom = "Immediate caregiver bedside check recommended. Verify pulse and airway."
        elif risk_score >= 28.0 or is_ml_anomaly:
            risk_level = "NEEDS_ATTENTION"
            recom = "Caregiver attention requested: Monitor resident status and re-check vitals in 10 minutes."
        else:
            risk_level = "NORMAL"
            recom = "Telemetry parameters are within stable baseline limits."
            
        return {
            "is_anomaly": bool(is_ml_anomaly or (risk_score >= 35.0)),
            "anomaly_score": float(anomaly_score),
            "risk_score": float(round(risk_score, 1)),
            "risk_level": str(risk_level),
            "primary_factors": list(primary_factors) if primary_factors else ["All vital signs and motion patterns within standard resting thresholds."],
            "recommendations": str(recom),
            "model_version": str(self.metadata.get("model_type", "IsolationForest-v2.1")),
            "disclaimer": "Predictive ML assistive screening tool for caregivers. Not a certified clinical diagnostic diagnosis."
        }

# Global singleton helper
ml_engine = MLEngine()
