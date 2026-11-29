# Intelligent Elder Care IoT & ML Health Monitoring System

An end-to-end Healthcare IoT and Machine Learning platform engineered for continuous physiological monitoring, kinematic posture tracking, fall detection, and predictive health risk assessment for elderly residents in assisted living facilities and home-care settings.

---

## 🌟 Key Features

1. **Continuous Multi-Sensor IoT Telemetry**:
   - **MAX30102**: Heart Rate (BPM) and Blood Oxygen Saturation ($SpO_2$ %).
   - **MPU6050**: 3-Axis Accelerometer, Gyroscope, kinematic vector magnitude, posture tracking (`sitting`, `lying`, `walking`, `sudden_impact`), and threshold fall shock detection.
   - **DHT11 / DHT22**: Continuous body and room temperature monitoring.
2. **Machine Learning Anomaly Detection**:
   - Pre-trained **Isolation Forest** model (`Scikit-Learn`) trained on physiological vitals and kinematic vectors.
   - Dynamic real-time risk scoring ($0 - 100$) categorized into **NORMAL**, **NEEDS_ATTENTION**, and **HIGH_ATTENTION**.
   - Explainable primary factor attribution and actionable caregiver recommendations.
3. **Interactive Healthcare Web Application**:
   - Built with **React 18**, **Vite**, and custom medical-grade Glassmorphic UI styling.
   - Real-time bio-vital charts, active alerts with 1-click acknowledge & resolve workflows, resident health profiles, and interactive hardware simulator modal.
4. **Resilient Dual-Engine Database Architecture**:
   - Production **MySQL 8.0+** schema (`database/schema.sql`).
   - Seamless **zero-config automatic SQLite fallback** (`backend/eldercare.db`) when MySQL is inactive.
   - Comprehensive initial seed data with 4 resident profiles, 4 IoT devices, and 48 hours of baseline telemetry.

---

## 🚀 Quick Start Guide

### Option 1: 1-Click Launcher (Recommended)
Double-click:
```bat
start_all.bat
```
This automatically starts the FastAPI backend, boots the Vite frontend, and opens `http://localhost:5173` in your default browser.

---

### Option 2: Running Components Individually

#### 1. Backend Server
```bash
python backend/run.py
```
- API Base: `http://localhost:8000`
- Interactive Swagger Documentation: `http://localhost:8000/docs`
- ReDoc Documentation: `http://localhost:8000/redoc`

#### 2. React Frontend Dashboard
```bash
cd frontend
npm.cmd run dev
```
- Web Application: `http://localhost:5173`

#### 3. ESP32 Hardware Telemetry Simulator
Stream synthetic real-time IoT packets directly into the backend ingestion pipeline:
```bash
# Normal physiological baseline:
python hardware/esp32_simulator.py --scenario normal

# Inject sudden fall event:
python hardware/esp32_simulator.py --scenario fall

# Inject cardiac tachycardia episode:
python hardware/esp32_simulator.py --scenario tachycardia

# Inject oxygen desaturation:
python hardware/esp32_simulator.py --scenario hypoxemia
```
Or double-click `simulate_telemetry.bat`.

---

## 🔐 Pre-Seeded Demo Accounts

| Role | Username | Password | Full Name |
| :--- | :--- | :--- | :--- |
| **Caregiver** | `caregiver` | `password123` | Nurse Sarah Jenkins, RN |
| **Doctor** | `doctor` | `password123` | Dr. William Mitchell, MD |
| **Administrator** | `admin` | `admin123` | Facility Administrator |

---

## 🛠️ Hardware & Pinout Setup (Physical ESP32)

Refer to [`hardware/wiring_guide.md`](hardware/wiring_guide.md) for full schematic wiring diagrams and Arduino IDE configuration.

| Sensor Pin | ESP32 Pin | Function |
| :--- | :--- | :--- |
| **MAX30102 SDA** | `GPIO 21` | I2C Data |
| **MAX30102 SCL** | `GPIO 22` | I2C Clock |
| **MPU6050 SDA** | `GPIO 21` | Shared I2C Data Bus |
| **MPU6050 SCL** | `GPIO 22` | Shared I2C Clock Bus |
| **DHT11/22 DATA** | `GPIO 4` | Digital 1-Wire Data (with 10k pull-up) |
| **VCC / VIN** | `3V3` | 3.3V DC Power Rail |
| **GND** | `GND` | Common Ground Rail |

Flash sketch located at: [`hardware/esp32_firmware/esp32_firmware.ino`](hardware/esp32_firmware/esp32_firmware.ino).

---

## 📁 Repository Structure

```
ElderCare/
├── backend/
│   ├── app/
│   │   ├── config.py             # App & DB configuration
│   │   ├── database.py           # Engine & dual DB fallback handler
│   │   ├── models.py             # SQLAlchemy models (SQLite/MySQL compatible)
│   │   ├── schemas.py            # Pydantic request/response schemas
│   │   ├── routes/               # API endpoints (auth, sensors, residents, alerts, ml, devices, reports)
│   │   └── services/
│   │       └── seed_data.py      # Initial healthcare dataset seeder
│   ├── run.py                    # FastAPI server entry point
│   └── eldercare.db              # SQLite active database
├── database/
│   └── schema.sql                # Production MySQL DDL script
├── frontend/
│   ├── src/
│   │   ├── components/           # UI components (Navbar, Sidebar, MetricCard, VitalsChart, SimulatorModal)
│   │   ├── pages/                # Dashboard, Live Monitoring, ML Risk Analysis, Alerts, Reports, etc.
│   │   ├── services/api.js       # Centralized REST client
│   │   ├── App.jsx               # Main React orchestration & polling logic
│   │   └── index.css             # Glassmorphic healthcare design system
│   └── package.json
├── hardware/
│   ├── esp32_firmware/           # Arduino sketch for physical ESP32
│   ├── esp32_simulator.py        # Python IoT telemetry generator
│   └── wiring_guide.md           # Pinout & hardware connection documentation
├── machine_learning/
│   ├── generate_dataset.py       # Synthetic training data generator
│   ├── train_model.py            # Isolation Forest training script
│   ├── ml_engine.py              # Real-time inference engine
│   ├── eldercare_anomaly_model.joblib
│   └── model_metadata.json
├── start_all.bat                 # 1-Click Complete System Launcher
├── start_backend.bat             # FastAPI backend launcher
├── start_frontend.bat            # React frontend launcher
└── simulate_telemetry.bat        # ESP32 hardware simulator launcher
```

