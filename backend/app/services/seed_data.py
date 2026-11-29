"""
Database Initial Seeder for Elder Care System
Populates default accounts, elderly resident profiles, devices, 
rich 48-hour historical sensor telemetry, ML assessments, and alerts.
"""

from datetime import datetime, timedelta
import random
import json
from sqlalchemy.orm import Session
from app.models import (
    User, Resident, Device, SensorReading, MLRiskAssessment, Alert, CaregiverReport,
    UserResidentAccess, DoctorConsultationNote, CaregiverDailyUpdate, AccessAuditLog,
    DailyActivity, MedicationSchedule, MedicationAdministration,
    SocialInteraction, DailyWellbeingRecord, WellbeingNotification
)
from app.routes.auth import hash_password
import numpy as np

def seed_database(db: Session):
    # Check if already seeded
    # Check if already seeded base residents
    if db.query(Resident).count() > 0:
        print("[Database Seeder] Database already populated. Skipping initial seed.")
        print("[Database Seeder] Base residents exist. Ensuring portal accounts & links are populated...")
        seed_portal_data(db)
        return

    print("[Database Seeder] Seeding users, residents, devices, and historical telemetry...")
    now = datetime.utcnow()

    # 1. Create Default Users
    users = [
        User(
            username="caregiver",
            email="nurse.sarah@eldercare.org",
            password_hash=hash_password("password123"),
            full_name="Nurse Sarah Jenkins, RN",
            role="caregiver",
            phone="+1 (555) 789-0123"
        ),
        User(
            username="doctor",
            email="dr.mitchell@eldercare.org",
            password_hash=hash_password("password123"),
            full_name="Dr. William Mitchell, MD (Geriatrician)",
            role="doctor",
            phone="+1 (555) 234-5678"
        ),
        User(
            username="admin",
            email="admin@eldercare.org",
            password_hash=hash_password("admin123"),
            full_name="Facility Administrator",
            role="admin",
            phone="+1 (555) 999-0000"
        )
    ]
    db.add_all(users)
    db.flush()

    # 2. Create Elderly Resident Profiles
    residents = [
        Resident(
            full_name="Arthur Pendelton",
            age=79,
            gender="Male",
            room_no="204",
            blood_group="A+",
            emergency_contact_name="James Pendelton (Son)",
            emergency_contact_phone="+1 (555) 345-9876",
            doctor_name="Dr. William Mitchell, MD",
            doctor_phone="+1 (555) 234-5678",
            medical_conditions="Hypertension, Mild Atrial Fibrillation, Type 2 Diabetes",
            baseline_hr=72,
            baseline_spo2=97.5,
            baseline_temp=36.6,
            care_notes="Requires daily blood pressure monitoring. Prefers afternoon walks.",
            photo_url="https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=250"
        ),
        Resident(
            full_name="Eleanor Vance",
            age=83,
            gender="Female",
            room_no="108",
            blood_group="O+",
            emergency_contact_name="Clara Vance (Daughter)",
            emergency_contact_phone="+1 (555) 678-4321",
            doctor_name="Dr. Emily Vance-Miller, MD",
            doctor_phone="+1 (555) 876-1234",
            medical_conditions="Severe Osteoporosis, High Fall Risk, Mild Parkinson's Tremor",
            baseline_hr=76,
            baseline_spo2=96.8,
            baseline_temp=36.5,
            care_notes="High fall risk when getting out of bed. Bed sensor active.",
            photo_url="https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?auto=format&fit=crop&q=80&w=250"
        ),
        Resident(
            full_name="Robert Chen",
            age=75,
            gender="Male",
            room_no="312",
            blood_group="B+",
            emergency_contact_name="David Chen (Son)",
            emergency_contact_phone="+1 (555) 912-3456",
            doctor_name="Dr. William Mitchell, MD",
            doctor_phone="+1 (555) 234-5678",
            medical_conditions="Post-ischemic stroke recovery (left-side weakness), Mild COPD",
            baseline_hr=70,
            baseline_spo2=95.5,
            baseline_temp=36.7,
            care_notes="Physical therapy sessions every Tuesday & Thursday morning.",
            photo_url="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250"
        ),
        Resident(
            full_name="Margaret Higgins",
            age=87,
            gender="Female",
            room_no="102",
            blood_group="AB+",
            emergency_contact_name="Brenda Higgins (Daughter)",
            emergency_contact_phone="+1 (555) 432-8765",
            doctor_name="Dr. Sarah Mitchell, MD",
            doctor_phone="+1 (555) 234-5678",
            medical_conditions="Early-stage Alzheimer's, Nocturnal Wandering Risk",
            baseline_hr=74,
            baseline_spo2=98.0,
            baseline_temp=36.6,
            care_notes="Wandering alerts enabled between 10 PM and 6 AM.",
            photo_url="https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&q=80&w=250"
        )
    ]
    db.add_all(residents)
    db.flush()

    # 3. Create ESP32 IoT Devices
    devices = [
        Device(
            device_id="ESP32_ELDER_01",
            resident_id=residents[0].id,
            device_name="Arthur's Bedside & Wearable Node (ESP32-WROOM-32)",
            status="DISCONNECTED",
            last_seen=None,
            physical_last_seen=None,
            simulated_last_seen=None,
            is_simulated=False,
            ip_address="192.168.1.142",
            mac_address="24:6F:28:B1:C4:0A",
            wifi_rssi=-54,
            battery_pct=92,
            firmware_version="v1.4.2-release"
        ),
        Device(
            device_id="ESP32_ELDER_02",
            resident_id=residents[1].id,
            device_name="Eleanor's Motion & Vitals Band (ESP32-S3)",
            status="DISCONNECTED",
            last_seen=None,
            physical_last_seen=None,
            simulated_last_seen=None,
            is_simulated=False,
            ip_address="192.168.1.145",
            mac_address="40:22:D8:E5:99:1C",
            wifi_rssi=-62,
            battery_pct=78,
            firmware_version="v1.4.2-release"
        ),
        Device(
            device_id="ESP32_ELDER_03",
            resident_id=residents[2].id,
            device_name="Robert's Stroke Recovery Tracker (ESP32-WROOM-32)",
            status="DISCONNECTED",
            last_seen=None,
            physical_last_seen=None,
            simulated_last_seen=None,
            is_simulated=False,
            ip_address="192.168.1.148",
            mac_address="30:AE:A4:77:88:2E",
            wifi_rssi=-71,
            battery_pct=45,
            firmware_version="v1.4.2-release"
        ),
        Device(
            device_id="ESP32_ELDER_04",
            resident_id=residents[3].id,
            device_name="Margaret's Room & Gateway Unit (ESP32-C3)",
            status="DISCONNECTED",
            last_seen=None,
            physical_last_seen=None,
            simulated_last_seen=None,
            is_simulated=False,
            ip_address="192.168.1.150",
            mac_address="58:BF:25:9A:11:4F",
            wifi_rssi=-84,
            battery_pct=15,
            firmware_version="v1.4.1-patch"
        )
    ]
    db.add_all(devices)
    db.flush()

    # 4. Generate 48-Hour Historical Telemetry for Arthur & Eleanor
    print("[Database Seeder] Synthesizing 48-hour continuous sensor timeline...")
    random.seed(42)
    np.random.seed(42)

    for res, dev in [(residents[0], devices[0]), (residents[1], devices[1]), (residents[2], devices[2])]:
        # Generate 120 points spaced every 24 minutes over 48 hours
        for i in range(120):
            t = now - timedelta(hours=48) + timedelta(minutes=i * 24)
            
            # Normal baseline with noise
            hr = float(np.clip(np.random.normal(res.baseline_hr, 4.2), 56.0, 96.0))
            spo2 = float(np.clip(np.random.normal(res.baseline_spo2, 0.8), 94.0, 99.8))
            temp = float(np.clip(np.random.normal(res.baseline_temp, 0.2), 36.2, 37.1))
            
            ax = float(np.random.normal(0.05, 0.04))
            ay = float(np.random.normal(0.85, 0.05))
            az = float(np.random.normal(0.50, 0.05))
            gx = float(np.random.normal(0.0, 1.0))
            gy = float(np.random.normal(0.0, 1.0))
            gz = float(np.random.normal(0.0, 1.0))
            
            motion_mag = float(np.sqrt(ax**2 + ay**2 + az**2))
            posture = "sitting" if i % 3 == 0 else ("lying" if i % 3 == 1 else "walking")
            fall = False
            
            # Insert controlled realistic event:
            # 6 hours ago for Eleanor: Mild fall-like shock
            if res.id == residents[1].id and i == 105:
                fall = True
                posture = "sudden_impact"
                motion_mag = 3.25
                ax, ay, az = 2.1, 2.3, 0.4
                hr = 112.0
                spo2 = 94.0
            
            # 14 hours ago for Arthur: Mild tachycardia episode
            if res.id == residents[0].id and i == 85:
                hr = 124.0
                spo2 = 95.0

            reading = SensorReading(
                device_id=dev.device_id,
                resident_id=res.id,
                timestamp=t,
                heart_rate=round(hr, 1),
                spo2=round(spo2, 1),
                temperature=round(temp, 2),
                accel_x=round(ax, 3),
                accel_y=round(ay, 3),
                accel_z=round(az, 3),
                gyro_x=round(gx, 2),
                gyro_y=round(gy, 2),
                gyro_z=round(gz, 2),
                motion_magnitude=round(motion_mag, 3),
                posture_state=posture,
                fall_detected=fall,
                is_simulated=True
            )
            db.add(reading)
            
            # Periodically add ML assessment
            if i % 4 == 0:
                is_anom = fall or hr > 110 or spo2 < 93.0
                risk_score = 75.0 if fall else (55.0 if hr > 110 else 12.0)
                risk_lvl = "HIGH_ATTENTION" if risk_score > 60 else ("NEEDS_ATTENTION" if risk_score > 30 else "NORMAL")
                factors = ["Sudden impact acceleration detected"] if fall else (["Elevated heart rate"] if hr > 110 else ["Normal parameters"])
                
                db.add(MLRiskAssessment(
                    resident_id=res.id,
                    timestamp=t,
                    anomaly_score=-0.18 if is_anom else 0.22,
                    is_anomaly=is_anom,
                    risk_score=risk_score,
                    risk_level=risk_lvl,
                    primary_factors=json.dumps(factors),
                    recommendations="Caregiver attention advised" if is_anom else "Baseline stable",
                    model_version="IsolationForest-v2.1"
                ))

    # 5. Create Realistic Alerts (Normal, Needs Attention, High Attention)
    alerts = [
        Alert(
            resident_id=residents[1].id,
            device_id=devices[1].device_id,
            timestamp=now - timedelta(hours=6, minutes=15),
            category="HIGH_ATTENTION",
            title="POSSIBLE FALL EVENT DETECTED (Room 108)",
            message="Sudden acceleration impact (3.25g) followed by horizontal orientation detected for Eleanor Vance. Please check on the resident.",
            metric_values=json.dumps({"heart_rate": 112.0, "spo2": 94.0, "motion_magnitude": 3.25, "posture": "sudden_impact"}),
            is_acknowledged=True,
            acknowledged_by="Nurse Sarah Jenkins, RN",
            acknowledged_at=now - timedelta(hours=6, minutes=10),
            is_resolved=True,
            resolved_at=now - timedelta(hours=5, minutes=50),
            resolution_notes="Caregiver arrived at Room 108 within 2 minutes. Resident slipped off bed edge; no fractures or acute injury. Assisted back to bed and vitals re-stabilized."
        ),
        Alert(
            resident_id=residents[0].id,
            device_id=devices[0].device_id,
            timestamp=now - timedelta(hours=14, minutes=20),
            category="NEEDS_ATTENTION",
            title="Elevated Heart Rate Alert: Tachycardia Episode",
            message="Arthur Pendelton's heart rate elevated to 124 BPM (Baseline: 72 BPM). Rest suggested.",
            metric_values=json.dumps({"heart_rate": 124.0, "spo2": 95.0, "temperature": 36.8, "motion_magnitude": 1.1}),
            is_acknowledged=True,
            acknowledged_by="Dr. William Mitchell, MD",
            acknowledged_at=now - timedelta(hours=14, minutes=5),
            is_resolved=True,
            resolved_at=now - timedelta(hours=13, minutes=30),
            resolution_notes="Administered prescribed beta-blocker with water. Heart rate settled to 74 BPM within 45 minutes."
        ),
        Alert(
            resident_id=residents[2].id,
            device_id=devices[2].device_id,
            timestamp=now - timedelta(hours=1, minutes=45),
            category="NEEDS_ATTENTION",
            title="Unusual Movement & Motion Anomaly",
            message="Unusual movement detected. Please check on the resident.",
            metric_values=json.dumps({"heart_rate": 84.0, "spo2": 95.2, "temperature": 36.7, "motion_magnitude": 1.95}),
            is_acknowledged=False,
            acknowledged_by=None,
            acknowledged_at=None,
            is_resolved=False,
            resolved_at=None,
            resolution_notes=None
        ),
        Alert(
            resident_id=residents[0].id,
            device_id=devices[0].device_id,
            timestamp=now - timedelta(minutes=15),
            category="NORMAL",
            title="Routine Telemetry Baseline Synchronized",
            message="All vital signs and movement vectors verified within regular physiological thresholds.",
            metric_values=json.dumps({"heart_rate": 72.0, "spo2": 98.0, "temperature": 36.6, "motion_magnitude": 1.02}),
            is_acknowledged=True,
            acknowledged_by="System Auto-Log",
            acknowledged_at=now - timedelta(minutes=15),
            is_resolved=True,
            resolved_at=now - timedelta(minutes=15),
            resolution_notes="Automatic hourly health check routine passed."
        )
    ]
    db.add_all(alerts)

    # 6. Create Initial Reports
    reports = [
        CaregiverReport(
            resident_id=residents[0].id,
            report_title="Daily Health Summary - Arthur Pendelton",
            report_type="DAILY",
            period_start=now - timedelta(days=1),
            period_end=now,
            generated_at=now - timedelta(hours=2),
            avg_heart_rate=73.4,
            min_heart_rate=61.0,
            max_heart_rate=124.0,
            avg_spo2=97.4,
            min_spo2=94.5,
            avg_temp=36.65,
            fall_events_count=0,
            total_anomalies=1,
            overall_status="STABLE",
            summary_text="Resident exhibited overall good stability throughout the last 24 hours. A transient tachycardia episode occurred at 14h ago and was addressed promptly. Average SpO2 and temperature remained optimal.",
            doctor_notes="Continue current medication regimen. Re-evaluate blood pressure during rounds tomorrow."
        ),
        CaregiverReport(
            resident_id=residents[1].id,
            report_title="Weekly Health Risk Assessment - Eleanor Vance",
            report_type="WEEKLY",
            period_start=now - timedelta(days=7),
            period_end=now,
            generated_at=now - timedelta(hours=4),
            avg_heart_rate=77.2,
            min_heart_rate=66.0,
            max_heart_rate=112.0,
            avg_spo2=96.7,
            min_spo2=93.8,
            avg_temp=36.55,
            fall_events_count=1,
            total_anomalies=3,
            overall_status="MONITOR_CLOSELY",
            summary_text="Weekly review highlights 1 slip/fall event near bedside. ML risk indicators recommend keeping bed rails raised and ensuring walker is within immediate arm reach.",
            doctor_notes="Physical therapy referral for gait stabilization and balance training scheduled."
        )
    ]
    db.add_all(reports)
    db.commit()
    print("[Database Seeder] Database successfully seeded with rich initial healthcare data!")
    seed_portal_data(db)

def seed_portal_data(db: Session):
    """
    Safely seeds Portal specific accounts (Family Members), Access Control Links,
    Doctor Consultation Notes, and Caregiver Daily Updates without disturbing existing data.
    """
    now = datetime.utcnow()
    
    # 1. Ensure Family Users exist
    family_james = db.query(User).filter(User.username == "family_james").first()
    if not family_james:
        family_james = User(
            username="family_james",
            email="james.pendelton@gmail.com",
            password_hash=hash_password("password123"),
            full_name="James Pendelton",
            role="family",
            phone="+1 (555) 345-9876"
        )
        db.add(family_james)
        print("[Portal Seeder] Added family user: family_james")

    family_clara = db.query(User).filter(User.username == "family_clara").first()
    if not family_clara:
        family_clara = User(
            username="family_clara",
            email="clara.vance@gmail.com",
            password_hash=hash_password("password123"),
            full_name="Clara Vance",
            role="family",
            phone="+1 (555) 678-4321"
        )
        db.add(family_clara)
        print("[Portal Seeder] Added family user: family_clara")

    db.commit()
    print("[Database Seeder] Database successfully seeded with rich initial healthcare data!")
    
    # Reload users to have IDs
    family_james = db.query(User).filter(User.username == "family_james").first()
    family_clara = db.query(User).filter(User.username == "family_clara").first()
    doctor = db.query(User).filter(User.role == "doctor").first()
    
    resident_arthur = db.query(Resident).filter(Resident.full_name.ilike("%Arthur%")).first()
    resident_eleanor = db.query(Resident).filter(Resident.full_name.ilike("%Eleanor%")).first()
    resident_robert = db.query(Resident).filter(Resident.full_name.ilike("%Robert%")).first()

    # 2. Seed UserResidentAccess links
    if family_james and resident_arthur:
        existing_link = db.query(UserResidentAccess).filter(
            UserResidentAccess.user_id == family_james.id,
            UserResidentAccess.resident_id == resident_arthur.id
        ).first()
        if not existing_link:
            db.add(UserResidentAccess(
                user_id=family_james.id,
                resident_id=resident_arthur.id,
                relationship_type="Son",
                is_approved=True,
                can_view_vitals=True,
                can_view_reports=True,
                created_by="admin"
            ))
            print(f"[Portal Seeder] Linked James Pendelton -> Arthur Pendelton (ID {resident_arthur.id})")

    if family_clara and resident_eleanor:
        existing_link = db.query(UserResidentAccess).filter(
            UserResidentAccess.user_id == family_clara.id,
            UserResidentAccess.resident_id == resident_eleanor.id
        ).first()
        if not existing_link:
            db.add(UserResidentAccess(
                user_id=family_clara.id,
                resident_id=resident_eleanor.id,
                relationship_type="Daughter",
                is_approved=True,
                can_view_vitals=True,
                can_view_reports=True,
                created_by="admin"
            ))
            print(f"[Portal Seeder] Linked Clara Vance -> Eleanor Vance (ID {resident_eleanor.id})")

    if doctor and resident_arthur:
        existing_link = db.query(UserResidentAccess).filter(
            UserResidentAccess.user_id == doctor.id,
            UserResidentAccess.resident_id == resident_arthur.id
        ).first()
        if not existing_link:
            db.add(UserResidentAccess(
                user_id=doctor.id,
                resident_id=resident_arthur.id,
                relationship_type="Primary Geriatrician",
                is_approved=True,
                can_view_vitals=True,
                can_view_reports=True,
                created_by="admin"
            ))

    if doctor and resident_robert:
        existing_link = db.query(UserResidentAccess).filter(
            UserResidentAccess.user_id == doctor.id,
            UserResidentAccess.resident_id == resident_robert.id
        ).first()
        if not existing_link:
            db.add(UserResidentAccess(
                user_id=doctor.id,
                resident_id=resident_robert.id,
                relationship_type="Attending Physician",
                is_approved=True,
                can_view_vitals=True,
                can_view_reports=True,
                created_by="admin"
            ))

    db.commit()

    # 3. Seed Doctor Consultation Notes if table is empty
    if db.query(DoctorConsultationNote).count() == 0 and doctor and resident_arthur:
        notes = [
            DoctorConsultationNote(
                resident_id=resident_arthur.id,
                doctor_id=doctor.id,
                doctor_name="Dr. William Mitchell, MD",
                visit_date=now - timedelta(days=2),
                diagnosis_notes="Hypertension well controlled. Sinus rhythm normal. Mild resting tachycardia observed during afternoon activity, within safe limits.",
                care_recommendations="Continue low-sodium cardiovascular diet. Encourage 20-30 minute guided garden walks. Hydration check at 14:00 daily.",
                medication_updates="Lisinopril 10mg daily morning; Metformin 500mg with evening dinner.",
                follow_up_date="In 2 weeks (Routine geriatric review)"
            )
        ]
        if resident_eleanor:
            notes.append(
                DoctorConsultationNote(
                    resident_id=resident_eleanor.id,
                    doctor_id=doctor.id,
                    doctor_name="Dr. William Mitchell, MD",
                    visit_date=now - timedelta(days=4),
                    diagnosis_notes="Severe osteoporosis; previous slip incident reviewed. Postural stability improving with physiotherapy.",
                    care_recommendations="Ensure bedside assist rails remain locked overnight. Walking frame must be stationed within arm reach.",
                    medication_updates="Calcium 600mg + Vitamin D3 twice daily; Alendronate 70mg weekly Sunday.",
                    follow_up_date="Next Monday 10:00 AM"
                )
            )
        db.add_all(notes)
        print("[Portal Seeder] Seeded initial doctor consultation notes.")

    # 4. Seed Caregiver Daily Updates if table is empty
    if db.query(CaregiverDailyUpdate).count() == 0 and resident_arthur:
        caregiver_user = db.query(User).filter(User.role == "caregiver").first()
        cg_name = caregiver_user.full_name if caregiver_user else "Nurse Sarah Jenkins, RN"
        cg_id = caregiver_user.id if caregiver_user else None
        
        updates = [
            CaregiverDailyUpdate(
                resident_id=resident_arthur.id,
                caregiver_id=cg_id,
                caregiver_name=cg_name,
                update_type="WELLNESS",
                title="Morning Garden Walk & Hydration",
                notes="Arthur enjoyed a 25-minute walk in the courtyard garden. Drank full glass of orange juice. Cheerful mood and engaged in conversation.",
                timestamp=now - timedelta(hours=4)
            ),
            CaregiverDailyUpdate(
                resident_id=resident_arthur.id,
                caregiver_id=cg_id,
                caregiver_name=cg_name,
                update_type="MEDICATION",
                title="Midday Blood Pressure & Meds",
                notes="Administered Lisinopril 10mg. Sitting BP measured 126/80 mmHg, SpO2 98%, Heart rate 72 bpm. Stable baseline.",
                timestamp=now - timedelta(hours=8)
            )
        ]
        if resident_eleanor:
            updates.append(
                CaregiverDailyUpdate(
                    resident_id=resident_eleanor.id,
                    caregiver_id=cg_id,
                    caregiver_name=cg_name,
                    update_type="MOBILITY",
                    title="Physical Therapy & Gait Exercises",
                    notes="Completed 30 minutes of gentle gait training with physical therapist. Eleanor expressed feeling more confident when standing.",
                    timestamp=now - timedelta(hours=5)
                )
            )
        db.add_all(updates)
        print("[Portal Seeder] Seeded initial caregiver daily updates.")

    # 5. Seed Initial Audit Logs if empty
    if db.query(AccessAuditLog).count() == 0:
        audit_entries = [
            AccessAuditLog(
                user_id=1,
                username="admin",
                role="admin",
                action="INITIALIZE_PORTALS",
                details="Configured role-based access for Family, Doctor, and Caregiver portals.",
                target_resident_id=None,
                timestamp=now - timedelta(days=1)
            ),
            AccessAuditLog(
                user_id=family_james.id if family_james else None,
                username="family_james",
                role="family",
                action="LOGIN",
                details="Family member logged in to review Arthur Pendelton telemetry.",
                target_resident_id=resident_arthur.id if resident_arthur else None,
                timestamp=now - timedelta(hours=1)
            )
        ]
        db.add_all(audit_entries)
        print("[Portal Seeder] Seeded initial audit log records.")

    today_str = datetime.utcnow().date().isoformat()
    yesterday_str = (datetime.utcnow().date() - timedelta(days=1)).isoformat()
    two_days_ago_str = (datetime.utcnow().date() - timedelta(days=2)).isoformat()

    # 6. Seed Daily Activities if empty
    if db.query(DailyActivity).count() == 0 and resident_arthur:
        activities = [
            # Arthur's schedule
            DailyActivity(
                resident_id=resident_arthur.id,
                activity_name="Morning Courtyard Walk",
                category="Physical Exercise",
                scheduled_time="09:00 AM",
                activity_date=today_str,
                status="Attended",
                caregiver_observations="Arthur walked 25 minutes briskly with peers, good balance and cheerful mood.",
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(hours=3)
            ),
            DailyActivity(
                resident_id=resident_arthur.id,
                activity_name="Gentle Chair Yoga & Stretching",
                category="Physical Exercise",
                scheduled_time="11:30 AM",
                activity_date=today_str,
                status="Attended",
                caregiver_observations="Participated actively in breathing and arm exercises.",
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(hours=1)
            ),
            DailyActivity(
                resident_id=resident_arthur.id,
                activity_name="Memory Games & Trivia Challenge",
                category="Cognitive & Mind",
                scheduled_time="03:00 PM",
                activity_date=today_str,
                status="Scheduled",
                caregiver_observations=None,
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now
            ),
            DailyActivity(
                resident_id=resident_arthur.id,
                activity_name="Evening Classical Music & Tea",
                category="Social & Cultural",
                scheduled_time="06:30 PM",
                activity_date=today_str,
                status="Scheduled",
                caregiver_observations=None,
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now
            ),
            DailyActivity(
                resident_id=resident_arthur.id,
                activity_name="Courtyard Walk",
                category="Physical Exercise",
                scheduled_time="09:00 AM",
                activity_date=yesterday_str,
                status="Attended",
                caregiver_observations="Walked full perimeter twice, steady gait.",
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(days=1)
            )
        ]

        if resident_eleanor:
            activities.extend([
                DailyActivity(
                    resident_id=resident_eleanor.id,
                    activity_name="Morning Physical Therapy & Gait Session",
                    category="Physical Exercise",
                    scheduled_time="09:30 AM",
                    activity_date=today_str,
                    status="Attended",
                    caregiver_observations="Eleanor utilized walker safely, completed 15 mins guided stepping.",
                    recorded_by_name="Nurse Sarah Jenkins, RN",
                    created_at=now - timedelta(hours=2)
                ),
                DailyActivity(
                    resident_id=resident_eleanor.id,
                    activity_name="Arts & Watercolor Painting",
                    category="Social & Cultural",
                    scheduled_time="02:00 PM",
                    activity_date=today_str,
                    status="Scheduled",
                    caregiver_observations=None,
                    recorded_by_name="Nurse Sarah Jenkins, RN",
                    created_at=now
                ),
                DailyActivity(
                    resident_id=resident_eleanor.id,
                    activity_name="Gentle Chair Yoga",
                    category="Physical Exercise",
                    scheduled_time="11:30 AM",
                    activity_date=yesterday_str,
                    status="Did Not Attend",
                    reason_non_attendance="Knee stiffness in the morning, preferred to rest in room with heat pack.",
                    caregiver_observations="Administered warm compress, resident reported relief by afternoon.",
                    recorded_by_name="Nurse Sarah Jenkins, RN",
                    created_at=now - timedelta(days=1)
                ),
                DailyActivity(
                    resident_id=resident_eleanor.id,
                    activity_name="Courtyard Social Hour",
                    category="Social & Cultural",
                    scheduled_time="04:30 PM",
                    activity_date=two_days_ago_str,
                    status="Did Not Attend",
                    reason_non_attendance="Family video call scheduled during same hour.",
                    caregiver_observations="Spent time speaking happily with daughter Clara.",
                    recorded_by_name="Nurse Sarah Jenkins, RN",
                    created_at=now - timedelta(days=2)
                )
            ])
        db.add_all(activities)
        print("[Portal Seeder] Seeded initial daily activity schedules & attendance history.")

    # 7. Seed Medication Schedules & Administrations if empty
    if db.query(MedicationSchedule).count() == 0 and resident_arthur:
        schedules = [
            MedicationSchedule(
                resident_id=resident_arthur.id,
                medicine_name="Lisinopril",
                dosage="10 mg",
                scheduled_time="08:00 AM",
                frequency="Once Daily",
                instructions="Take with full glass of water after breakfast.",
                prescribing_doctor="Dr. William Mitchell, MD",
                is_active=True,
                created_at=now - timedelta(days=30)
            ),
            MedicationSchedule(
                resident_id=resident_arthur.id,
                medicine_name="Metformin",
                dosage="500 mg",
                scheduled_time="01:00 PM",
                frequency="Twice Daily (Lunch & Dinner)",
                instructions="Take with meals to minimize gastrointestinal discomfort.",
                prescribing_doctor="Dr. William Mitchell, MD",
                is_active=True,
                created_at=now - timedelta(days=30)
            ),
            MedicationSchedule(
                resident_id=resident_arthur.id,
                medicine_name="Atorvastatin",
                dosage="20 mg",
                scheduled_time="08:00 PM",
                frequency="Once Daily (Bedtime)",
                instructions="Take at bedtime.",
                prescribing_doctor="Dr. William Mitchell, MD",
                is_active=True,
                created_at=now - timedelta(days=30)
            )
        ]

        if resident_eleanor:
            schedules.extend([
                MedicationSchedule(
                    resident_id=resident_eleanor.id,
                    medicine_name="Alendronate Sodium",
                    dosage="70 mg",
                    scheduled_time="08:00 AM",
                    frequency="Weekly (Sunday)",
                    instructions="Take 30 minutes before first food/drink with plain water only. Remain upright.",
                    prescribing_doctor="Dr. Emily Vance-Miller, MD",
                    is_active=True,
                    created_at=now - timedelta(days=30)
                ),
                MedicationSchedule(
                    resident_id=resident_eleanor.id,
                    medicine_name="Calcium Carbonate + Vitamin D3",
                    dosage="600 mg / 400 IU",
                    scheduled_time="12:30 PM",
                    frequency="Twice Daily",
                    instructions="Take with lunch and dinner.",
                    prescribing_doctor="Dr. Emily Vance-Miller, MD",
                    is_active=True,
                    created_at=now - timedelta(days=30)
                )
            ])
        db.add_all(schedules)
        db.flush()

        # Seed Administrations for Today and Yesterday
        administrations = [
            MedicationAdministration(
                schedule_id=schedules[0].id,
                resident_id=resident_arthur.id,
                dose_date=today_str,
                scheduled_time="08:00 AM",
                status="Taken",
                actual_time=now - timedelta(hours=4),
                caregiver_name="Nurse Sarah Jenkins, RN",
                notes="Taken with water after breakfast.",
                created_at=now - timedelta(hours=4)
            ),
            MedicationAdministration(
                schedule_id=schedules[1].id,
                resident_id=resident_arthur.id,
                dose_date=today_str,
                scheduled_time="01:00 PM",
                status="Pending",
                actual_time=None,
                caregiver_name="Nurse Sarah Jenkins, RN",
                notes="Scheduled for lunchtime.",
                created_at=now
            ),
            MedicationAdministration(
                schedule_id=schedules[2].id,
                resident_id=resident_arthur.id,
                dose_date=today_str,
                scheduled_time="08:00 PM",
                status="Pending",
                actual_time=None,
                caregiver_name="Nurse Sarah Jenkins, RN",
                notes="Scheduled for evening rounds.",
                created_at=now
            ),
            MedicationAdministration(
                schedule_id=schedules[0].id,
                resident_id=resident_arthur.id,
                dose_date=yesterday_str,
                scheduled_time="08:00 AM",
                status="Taken",
                actual_time=now - timedelta(days=1, hours=4),
                caregiver_name="Nurse Sarah Jenkins, RN",
                notes="Taken smoothly.",
                created_at=now - timedelta(days=1)
            )
        ]

        if resident_eleanor and len(schedules) > 4:
            administrations.extend([
                MedicationAdministration(
                    schedule_id=schedules[4].id,
                    resident_id=resident_eleanor.id,
                    dose_date=today_str,
                    scheduled_time="12:30 PM",
                    status="Taken",
                    actual_time=now - timedelta(hours=1),
                    caregiver_name="Nurse Sarah Jenkins, RN",
                    notes="Taken with lunch.",
                    created_at=now - timedelta(hours=1)
                ),
                MedicationAdministration(
                    schedule_id=schedules[4].id,
                    resident_id=resident_eleanor.id,
                    dose_date=yesterday_str,
                    scheduled_time="12:30 PM",
                    status="Refused",
                    actual_time=None,
                    caregiver_name="Nurse Sarah Jenkins, RN",
                    reason_missed_or_refused="Resident felt nauseous after breakfast and requested delay.",
                    notes="Offered water and salt crackers. Re-attempted at 2 PM.",
                    created_at=now - timedelta(days=1)
                )
            ])
        db.add_all(administrations)
        print("[Portal Seeder] Seeded initial medication schedules & administrations.")

    # 8. Seed Social Interactions & Preferences if empty
    if db.query(SocialInteraction).count() == 0 and resident_arthur:
        socials = [
            SocialInteraction(
                resident_id=resident_arthur.id,
                log_date=today_str,
                participated_group_activities=True,
                talked_with_peers=True,
                family_or_visitor_interaction=True,
                spent_time_alone=True,
                requested_companionship=False,
                preferred_individual_activities=True,
                resident_preferences="Arthur enjoys a healthy balance: lively morning walk with peers and quiet reading in the garden between 2-3 PM.",
                caregiver_observations="Engaged warmly in conversation with Robert Chen over morning coffee. Spoke happily with son James by phone.",
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(hours=2)
            ),
            SocialInteraction(
                resident_id=resident_arthur.id,
                log_date=yesterday_str,
                participated_group_activities=True,
                talked_with_peers=True,
                family_or_visitor_interaction=False,
                spent_time_alone=True,
                requested_companionship=False,
                preferred_individual_activities=True,
                resident_preferences="Prefers quiet solitary time for crossword puzzles in afternoon.",
                caregiver_observations="Pleasant demeanor, enjoyed chess in common lounge.",
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(days=1)
            )
        ]

        if resident_eleanor:
            socials.append(
                SocialInteraction(
                    resident_id=resident_eleanor.id,
                    log_date=today_str,
                    participated_group_activities=True,
                    talked_with_peers=True,
                    family_or_visitor_interaction=True,
                    spent_time_alone=False,
                    requested_companionship=False,
                    preferred_individual_activities=False,
                    resident_preferences="Eleanor appreciates group discussions and musical circles; prefers company over solitary activities.",
                    caregiver_observations="Participated actively in discussion with table mates during lunch. Very appreciative of physical therapy support.",
                    recorded_by_name="Nurse Sarah Jenkins, RN",
                    created_at=now - timedelta(hours=1)
                )
            )
        db.add_all(socials)
        print("[Portal Seeder] Seeded initial social wellbeing and preference records.")

    # 9. Seed Daily Wellbeing Records if empty
    if db.query(DailyWellbeingRecord).count() == 0 and resident_arthur:
        wellbeing_records = [
            DailyWellbeingRecord(
                resident_id=resident_arthur.id,
                record_date=today_str,
                mood="Happy",
                appetite="Good",
                general_wellbeing="Energetic, conversational, and comfortable",
                special_attention_required=False,
                attention_reason=None,
                additional_notes="Ate full portions of oatmeal and fresh fruit. Vitals steady.",
                approved_for_family=True,
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(hours=3)
            ),
            DailyWellbeingRecord(
                resident_id=resident_arthur.id,
                record_date=yesterday_str,
                mood="Normal",
                appetite="Good",
                general_wellbeing="Stable baseline, good spirits",
                special_attention_required=False,
                attention_reason=None,
                additional_notes="Slept soundly for 8 hours without night-time awakening.",
                approved_for_family=True,
                recorded_by_name="Nurse Sarah Jenkins, RN",
                created_at=now - timedelta(days=1)
            )
        ]

        if resident_eleanor:
            wellbeing_records.append(
                DailyWellbeingRecord(
                    resident_id=resident_eleanor.id,
                    record_date=today_str,
                    mood="Normal",
                    appetite="Average",
                    general_wellbeing="Comfortable, walking frame assistance active",
                    special_attention_required=False,
                    attention_reason=None,
                    additional_notes="Reported feeling steady on her feet today. Good hydration intake.",
                    approved_for_family=True,
                    recorded_by_name="Nurse Sarah Jenkins, RN",
                    created_at=now - timedelta(hours=2)
                )
            )
        db.add_all(wellbeing_records)
        print("[Portal Seeder] Seeded initial daily wellbeing records.")

    # 10. Seed Rule-Based Wellbeing Notifications if empty
    if db.query(WellbeingNotification).count() == 0 and resident_eleanor:
        notices = [
            WellbeingNotification(
                resident_id=resident_eleanor.id,
                alert_type="ACTIVITY_PARTICIPATION_DECLINE",
                severity="ATTENTION",
                summary="Reduced activity attendance: 2 activities missed in past 48 hours",
                details="Eleanor Vance missed Chair Yoga (knee stiffness) and Courtyard Social (family call).",
                suggested_action="Consult physical therapy staff regarding knee comfort; coordinate activity schedule with family call times.",
                is_reviewed=False,
                reviewed_by=None,
                disclaimer="Observational routine notice based on attendance & engagement records. Does not diagnose any medical or psychological condition.",
                created_at=now - timedelta(hours=6)
            )
        ]
        db.add_all(notices)
        print("[Portal Seeder] Seeded initial wellbeing follow-up notices.")

    db.commit()
    print("[Portal Seeder] Portal accounts, links, notes, and updates verified.")
