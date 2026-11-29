"""
Dataset Generator for Elder Care Monitoring & Health Risk Management
Generates realistic multi-variate physiological and kinematic telemetry:
- Heart Rate (MAX30102)
- SpO2 Oxygen Saturation (MAX30102)
- Body / Ambient Temperature (DHT11/DHT22)
- 3-Axis Accelerometer & Gyroscope (MPU6050)
- Fall Event / Sudden Impact Patterns
- Synthetic anomaly annotations for ML model validation
"""

import os
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

def generate_eldercare_dataset(num_samples: int = 6000, anomaly_ratio: float = 0.08, random_seed: int = 42):
    np.random.seed(random_seed)
    
    # Baseline elder demographics & normal distributions
    # Elderly resting heart rate typically 65-82 bpm
    # Elderly SpO2 typically 95-99%
    # Elderly temperature typically 36.2 - 37.0 C
    # Acceleration magnitude at rest = 1.0g (gravity)
    
    num_anomalies = int(num_samples * anomaly_ratio)
    num_normal = num_samples - num_anomalies
    
    data = []
    base_time = datetime.now() - timedelta(days=14)
    
    # 1. Generate Normal Elder Care Vitals & Motion
    for i in range(num_normal):
        t = base_time + timedelta(seconds=i * 60)
        
        # Diurnal circadian variation
        hour = t.hour
        circadian_hr = np.sin((hour - 6) / 24.0 * 2 * np.pi) * 4.0
        
        hr = float(np.clip(np.random.normal(72.0 + circadian_hr, 5.5), 58.0, 92.0))
        spo2 = float(np.clip(np.random.normal(97.6, 1.1), 94.5, 99.8))
        temp = float(np.clip(np.random.normal(36.6, 0.25), 36.1, 37.2))
        
        # Activity posture state
        posture_prob = np.random.rand()
        if posture_prob < 0.45:
            # Sitting / resting
            posture = 'sitting'
            ax = np.random.normal(0.05, 0.04)
            ay = np.random.normal(0.85, 0.05)
            az = np.random.normal(0.50, 0.05)
            gx = np.random.normal(0.0, 1.2)
            gy = np.random.normal(0.0, 1.2)
            gz = np.random.normal(0.0, 1.2)
        elif posture_prob < 0.75:
            # Lying down in bed
            posture = 'lying'
            ax = np.random.normal(0.92, 0.05)
            ay = np.random.normal(0.10, 0.04)
            az = np.random.normal(0.35, 0.05)
            gx = np.random.normal(0.0, 0.8)
            gy = np.random.normal(0.0, 0.8)
            gz = np.random.normal(0.0, 0.8)
        else:
            # Slow gentle walking
            posture = 'walking'
            ax = np.random.normal(0.15, 0.15)
            ay = np.random.normal(0.95, 0.18)
            az = np.random.normal(0.25, 0.12)
            gx = np.random.normal(0.0, 8.5)
            gy = np.random.normal(0.0, 8.5)
            gz = np.random.normal(0.0, 8.5)
            
        motion_mag = float(np.sqrt(ax**2 + ay**2 + az**2))
        gyro_mag = float(np.sqrt(gx**2 + gy**2 + gz**2))
        
        data.append({
            'timestamp': t.isoformat(),
            'heart_rate': round(hr, 1),
            'spo2': round(spo2, 1),
            'temperature': round(temp, 2),
            'accel_x': round(ax, 3),
            'accel_y': round(ay, 3),
            'accel_z': round(az, 3),
            'gyro_x': round(gx, 2),
            'gyro_y': round(gy, 2),
            'gyro_z': round(gz, 2),
            'motion_magnitude': round(motion_mag, 3),
            'gyro_magnitude': round(gyro_mag, 2),
            'posture_state': posture,
            'fall_detected': 0,
            'is_anomaly': 0,
            'anomaly_category': 'normal'
        })
        
    # 2. Generate Clinically Meaningful Anomaly Scenarios
    # Category A: Sudden Fall Event (High impact acceleration > 2.6g followed by prone orientation)
    # Category B: Tachycardia / Elevated Heart Rate with distress
    # Category C: Bradycardia / Unusually low Heart Rate
    # Category D: Desaturation (Hypoxemia SpO2 < 90%)
    # Category E: Hyperthermia / High Fever Spike
    anomaly_types = ['fall_event', 'tachycardia', 'bradycardia', 'hypoxemia', 'fever_spike']
    
    for i in range(num_anomalies):
        t = base_time + timedelta(seconds=(num_normal + i) * 60)
        scenario = np.random.choice(anomaly_types, p=[0.30, 0.25, 0.15, 0.15, 0.15])
        
        # Defaults
        hr = float(np.random.normal(74.0, 5.0))
        spo2 = float(np.random.normal(97.0, 1.0))
        temp = float(np.random.normal(36.6, 0.3))
        ax = np.random.normal(0.1, 0.05)
        ay = np.random.normal(0.8, 0.05)
        az = np.random.normal(0.5, 0.05)
        gx = np.random.normal(0.0, 2.0)
        gy = np.random.normal(0.0, 2.0)
        gz = np.random.normal(0.0, 2.0)
        posture = 'sitting'
        fall_detected = 0
        
        if scenario == 'fall_event':
            # Impact acceleration shock 2.6g - 4.5g
            fall_detected = 1
            posture = 'sudden_impact'
            impact_scale = np.random.uniform(2.6, 4.2)
            ax = np.random.normal(1.8 * (impact_scale / 2.5), 0.3)
            ay = np.random.normal(2.1 * (impact_scale / 2.5), 0.3)
            az = np.random.normal(0.9, 0.2)
            gx = np.random.normal(45.0, 15.0)
            gy = np.random.normal(60.0, 20.0)
            gz = np.random.normal(35.0, 10.0)
            hr = float(np.random.normal(108.0, 12.0)) # Tachycardic panic reaction
        elif scenario == 'tachycardia':
            hr = float(np.random.uniform(115.0, 145.0))
            spo2 = float(np.random.normal(95.0, 2.0))
        elif scenario == 'bradycardia':
            hr = float(np.random.uniform(38.0, 48.0))
        elif scenario == 'hypoxemia':
            spo2 = float(np.random.uniform(82.0, 89.5))
            hr = float(np.random.normal(96.0, 8.0)) # Compensatory increase
        elif scenario == 'fever_spike':
            temp = float(np.random.uniform(38.4, 39.8))
            hr = float(np.random.normal(98.0, 6.0))
            
        motion_mag = float(np.sqrt(ax**2 + ay**2 + az**2))
        gyro_mag = float(np.sqrt(gx**2 + gy**2 + gz**2))
        
        data.append({
            'timestamp': t.isoformat(),
            'heart_rate': round(hr, 1),
            'spo2': round(spo2, 1),
            'temperature': round(temp, 2),
            'accel_x': round(ax, 3),
            'accel_y': round(ay, 3),
            'accel_z': round(az, 3),
            'gyro_x': round(gx, 2),
            'gyro_y': round(gy, 2),
            'gyro_z': round(gz, 2),
            'motion_magnitude': round(motion_mag, 3),
            'gyro_magnitude': round(gyro_mag, 2),
            'posture_state': posture,
            'fall_detected': fall_detected,
            'is_anomaly': 1,
            'anomaly_category': scenario
        })
        
    df = pd.DataFrame(data)
    # Shuffle dataframe
    df = df.sample(frac=1.0, random_state=random_seed).reset_index(drop=True)
    return df

if __name__ == '__main__':
    out_dir = os.path.dirname(os.path.abspath(__file__))
    csv_path = os.path.join(out_dir, 'dataset_eldercare_vitals.csv')
    print(f"[ML Data Generator] Generating synthetic eldercare telemetry...")
    df = generate_eldercare_dataset(num_samples=6000, anomaly_ratio=0.08)
    df.to_csv(csv_path, index=False)
    print(f"[ML Data Generator] Successfully saved {len(df)} samples to {csv_path}")
    print(f"[Summary] Normal cases: {(df['is_anomaly'] == 0).sum()}, Anomalous cases: {(df['is_anomaly'] == 1).sum()}")
    print(df['anomaly_category'].value_counts())
