"""
Isolation Forest Model Training Pipeline for Elder Care Predictive Health Risk Management
- Trains an unsupervised anomaly detection model on elder health and motion metrics
- Evaluates against labeled anomaly scenarios (falls, tachycardia, hypoxemia, fever)
- Exports trained model and scaler artifacts (.joblib) for production inference in FastAPI
"""

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, 
    f1_score, roc_auc_score, confusion_matrix, classification_report
)
from generate_dataset import generate_eldercare_dataset

# Feature definitions
FEATURE_COLUMNS = [
    'heart_rate',
    'spo2',
    'temperature',
    'motion_magnitude',
    'gyro_magnitude',
    'accel_z'
]

def train_and_evaluate(dataset_csv_path: str = None, save_artifacts: bool = True):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    if dataset_csv_path is None or not os.path.exists(dataset_csv_path):
        dataset_csv_path = os.path.join(base_dir, 'dataset_eldercare_vitals.csv')
        if not os.path.exists(dataset_csv_path):
            print("[ML Train] Generating fresh dataset...")
            df = generate_eldercare_dataset(num_samples=6000, anomaly_ratio=0.08)
            df.to_csv(dataset_csv_path, index=False)
        else:
            df = pd.read_csv(dataset_csv_path)
    else:
        df = pd.read_csv(dataset_csv_path)

    print(f"[ML Train] Loaded dataset with {len(df)} samples.")
    print(f"[ML Train] Features: {FEATURE_COLUMNS}")
    
    X = df[FEATURE_COLUMNS].values
    y_ground_truth = df['is_anomaly'].values # 1 for anomaly, 0 for normal
    
    # Fit StandardScaler
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    # Train Isolation Forest
    # IsolationForest outputs -1 for outliers (anomalies) and +1 for inliers (normal)
    iso_forest = IsolationForest(
        n_estimators=150,
        max_samples='auto',
        contamination=0.08,
        random_state=42,
        bootstrap=False,
        n_jobs=-1
    )
    
    print("[ML Train] Fitting IsolationForest model...")
    iso_forest.fit(X_scaled)
    
    # Inference on dataset
    raw_preds = iso_forest.predict(X_scaled) # +1 normal, -1 anomaly
    y_pred_binary = np.where(raw_preds == -1, 1, 0)
    
    # Decision function: lower values mean more anomalous
    anomaly_scores = iso_forest.decision_function(X_scaled)
    
    # Evaluation
    acc = accuracy_score(y_ground_truth, y_pred_binary)
    prec = precision_score(y_ground_truth, y_pred_binary, zero_division=0)
    rec = recall_score(y_ground_truth, y_pred_binary, zero_division=0)
    f1 = f1_score(y_ground_truth, y_pred_binary, zero_division=0)
    auc = roc_auc_score(y_ground_truth, -anomaly_scores)
    cm = confusion_matrix(y_ground_truth, y_pred_binary)
    report = classification_report(y_ground_truth, y_pred_binary, target_names=['Normal (0)', 'Anomaly (1)'])
    
    print("\n" + "="*50)
    print("      ISOLATION FOREST EVALUATION RESULTS")
    print("="*50)
    print(f"Accuracy:                 {acc:.4f}")
    print(f"Precision (Anomaly):      {prec:.4f}")
    print(f"Recall (Anomaly):         {rec:.4f}")
    print(f"F1 Score (Anomaly Class): {f1:.4f}")
    print(f"ROC-AUC Score:            {auc:.4f}")
    print("Confusion Matrix:")
    print(f"  [TN={cm[0][0]:<5} FP={cm[0][1]:<5}]")
    print(f"  [FN={cm[1][0]:<5} TP={cm[1][1]:<5}]")
    print("\nDetailed Classification Report:")
    print(report)
    print("="*50)
    
    if save_artifacts:
        model_path = os.path.join(base_dir, 'eldercare_anomaly_model.joblib')
        scaler_path = os.path.join(base_dir, 'eldercare_scaler.joblib')
        metadata_path = os.path.join(base_dir, 'model_metadata.json')
        
        joblib.dump(iso_forest, model_path)
        joblib.dump(scaler, scaler_path)
        
        import json
        metadata = {
            "model_type": "IsolationForest",
            "n_estimators": 150,
            "contamination": 0.08,
            "feature_columns": FEATURE_COLUMNS,
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "roc_auc": round(float(auc), 4),
            "total_samples": len(df),
            "anomaly_ratio": 0.08,
            "trained_at": pd.Timestamp.now().isoformat(),
            "disclaimer": "Experimental AI Risk Assessment. Not certified medical diagnostics."
        }
        with open(metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)
            
        print(f"[ML Train] Saved model to: {model_path}")
        print(f"[ML Train] Saved scaler to: {scaler_path}")
        print(f"[ML Train] Saved metadata to: {metadata_path}")
        
    return iso_forest, scaler

if __name__ == '__main__':
    train_and_evaluate()
