"""
ESP32 IoT Hardware Live Simulator
Simulates a physical ESP32 streaming sensor telemetry over Wi-Fi
to the FastAPI backend (POST /api/sensor-data).

Usage:
    python hardware/esp32_simulator.py
    python hardware/esp32_simulator.py --scenario fall
    python hardware/esp32_simulator.py --scenario tachycardia
    python hardware/esp32_simulator.py --scenario normal
"""

import sys
import time
import argparse
import random
import requests
import numpy as np

API_URL = "http://localhost:8000/api/sensor-data"

def run_simulator(scenario: str = "normal", device_id: str = "ESP32_ELDER_01", resident_id: int = 1, interval: float = 2.0):
    print("=" * 65)
    print("       ESP32 IoT HARDWARE TELEMETRY STREAM SIMULATOR")
    print("=" * 65)
    print(f"Target Endpoint : {API_URL}")
    print(f"Emulated Device : {device_id}")
    print(f"Resident ID     : {resident_id}")
    print(f"Active Scenario : {scenario.upper()}")
    print(f"Transmit Rate   : Every {interval} seconds")
    print("=" * 65)
    print("Press Ctrl+C to terminate simulator at any time.\n")
    
    step = 0
    while True:
        step += 1
        # Baseline normal vitals
        hr = float(np.clip(random.normalvariate(73.0, 3.5), 62.0, 88.0))
        spo2 = float(np.clip(random.normalvariate(98.0, 0.7), 95.5, 99.8))
        temp = float(np.clip(random.normalvariate(36.6, 0.15), 36.3, 36.9))
        
        ax = random.normalvariate(0.06, 0.04)
        ay = random.normalvariate(0.85, 0.05)
        az = random.normalvariate(0.50, 0.05)
        gx = random.normalvariate(0.0, 1.2)
        gy = random.normalvariate(0.0, 1.2)
        gz = random.normalvariate(0.0, 1.2)
        fall_detected = False
        posture = "sitting"
        
        # Inject scenario specifics
        if scenario == "fall" and step % 4 == 0:
            fall_detected = True
            posture = "sudden_impact"
            ax = random.uniform(2.1, 3.2)
            ay = random.uniform(2.3, 3.5)
            az = random.uniform(0.3, 0.8)
            gx = random.uniform(35.0, 70.0)
            gy = random.uniform(40.0, 85.0)
            hr = random.uniform(105.0, 122.0)
        elif scenario == "tachycardia":
            hr = random.uniform(118.0, 138.0)
            spo2 = random.uniform(94.0, 96.0)
        elif scenario == "bradycardia":
            hr = random.uniform(42.0, 48.0)
        elif scenario == "hypoxemia":
            spo2 = random.uniform(84.0, 89.0)
            hr = random.uniform(98.0, 110.0)
        elif scenario == "walking":
            posture = "walking"
            ax = random.normalvariate(0.18, 0.12)
            ay = random.normalvariate(0.98, 0.15)
            az = random.normalvariate(0.28, 0.10)
            gx = random.normalvariate(0.0, 9.0)
            gy = random.normalvariate(0.0, 9.0)
            
        motion_mag = float(np.sqrt(ax**2 + ay**2 + az**2))
        
        payload = {
            "device_id": device_id,
            "resident_id": resident_id,
            "heart_rate": round(hr, 1),
            "spo2": round(spo2, 1),
            "temperature": round(temp, 2),
            "accel_x": round(ax, 3),
            "accel_y": round(ay, 3),
            "accel_z": round(az, 3),
            "gyro_x": round(gx, 2),
            "gyro_y": round(gy, 2),
            "gyro_z": round(gz, 2),
            "motion_magnitude": round(motion_mag, 3),
            "posture_state": posture,
            "fall_detected": fall_detected,
            "wifi_rssi": -56 + random.randint(-4, 4),
            "battery_pct": 91,
            "ip_address": "192.168.1.142",
            "is_simulated": True
        }
        
        try:
            resp = requests.post(API_URL, json=payload, timeout=3.0)
            if resp.status_code == 200:
                data = resp.json()
                print(f"[Packet #{step:03d}] Sent: HR={hr:.1f} bpm | SpO2={spo2:.1f}% | Temp={temp:.1f}C | Mag={motion_mag:.2f}g | Fall={fall_detected} -> Server Risk: {data.get('risk_level')} (Score: {data.get('risk_score')})")
            else:
                print(f"[Packet #{step:03d} Error] Server returned HTTP {resp.status_code}: {resp.text}")
        except Exception as e:
            print(f"[Packet #{step:03d} Error] Connection failed to {API_URL}: {e}")
            print("  Ensure FastAPI backend is running with: python backend/run.py")
            
        time.sleep(interval)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ElderCare ESP32 Hardware Simulator")
    parser.add_argument("--scenario", choices=["normal", "fall", "tachycardia", "bradycardia", "hypoxemia", "walking"], default="normal", help="Simulation health event scenario")
    parser.add_argument("--device", default="ESP32_ELDER_01", help="Device ID string")
    parser.add_argument("--resident", type=int, default=1, help="Resident ID integer")
    parser.add_argument("--interval", type=float, default=2.0, help="Seconds between telemetry packets")
    args = parser.parse_args()
    
    try:
        run_simulator(scenario=args.scenario, device_id=args.device, resident_id=args.resident, interval=args.interval)
    except KeyboardInterrupt:
        print("\n[Simulator] Stream stopped by user.")
