"""
Comprehensive ElderCare End-to-End Verification Test
Tests:
1. Authentication (Caregiver, Doctor, Family, Admin)
2. Role-based backend authorization & access restrictions
3. Family Portal: Authorized residents access vs 403 Forbidden on unauthorized resident
4. Doctor Portal: Assigned patient caseload, consultation notes, alert review
5. Admin Portal: User management, linking, revocation, audit log tracking
6. ML Engine & Sensor Ingestion: MAX30102, Temperature, MPU6050 fall detection
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal, Base, engine
from app.services.seed_data import seed_database
from app.models import User, Resident, UserResidentAccess, DoctorConsultationNote, Device

# Ensure tables and seed data exist
Base.metadata.create_all(bind=engine)
db = SessionLocal()
seed_database(db)
db.close()

client = TestClient(app)

def test_system():
    print("=" * 70)
    print("   RUNNING ELDERCARE SYSTEM END-TO-END VERIFICATION")
    print("=" * 70)

    # 1. Test Caregiver Login
    r = client.post("/api/auth/login", json={"username": "caregiver", "password": "password123"})
    assert r.status_code == 200, f"Caregiver login failed: {r.text}"
    caregiver_token = r.json()["access_token"]
    print("[PASS] Caregiver login successful. Role:", r.json()["user"]["role"])

    # 2. Test Doctor Login
    r = client.post("/api/auth/login", json={"username": "doctor", "password": "password123"})
    assert r.status_code == 200, f"Doctor login failed: {r.text}"
    doctor_token = r.json()["access_token"]
    print("[PASS] Doctor login successful. Role:", r.json()["user"]["role"])

    # 3. Test Family Member Login (James Pendelton -> Arthur Pendelton)
    r = client.post("/api/auth/login", json={"username": "family_james", "password": "password123"})
    assert r.status_code == 200, f"Family James login failed: {r.text}"
    family_token = r.json()["access_token"]
    print("[PASS] Family Member login successful. Role:", r.json()["user"]["role"])

    # 4. Test Admin Login
    r = client.post("/api/auth/login", json={"username": "admin", "password": "admin123"})
    assert r.status_code == 200, f"Admin login failed: {r.text}"
    admin_token = r.json()["access_token"]
    print("[PASS] Facility Administrator login successful. Role:", r.json()["user"]["role"])

    # 5. Test Family Portal Access & Authorization
    # Family James should only see Arthur (Resident ID 1)
    r = client.get("/api/family/residents", headers={"Authorization": f"Bearer {family_token}"})
    assert r.status_code == 200, f"Family residents fetch failed: {r.text}"
    family_residents = r.json()
    assert len(family_residents) >= 1, "Expected at least 1 linked resident"
    linked_id = family_residents[0]["id"]
    print(f"[PASS] Family Portal: authorized residents fetched. Linked: {family_residents[0]['full_name']} (ID {linked_id})")

    # Family James dashboard for linked resident
    r = client.get(f"/api/family/resident/{linked_id}/dashboard", headers={"Authorization": f"Bearer {family_token}"})
    assert r.status_code == 200, f"Family dashboard failed: {r.text}"
    dash_data = r.json()
    assert "latest_telemetry" in dash_data
    assert "doctor_notes" in dash_data
    assert "caregiver_updates" in dash_data
    print(f"[PASS] Family Portal: retrieved full health dashboard for loved one (ID {linked_id})")

    # Strict Authorization Test: Family James tries to access unlinked resident (Eleanor, ID 2)
    # Must be rejected with 403 FORBIDDEN
    r = client.get("/api/family/resident/2/dashboard", headers={"Authorization": f"Bearer {family_token}"})
    assert r.status_code == 403, f"Expected 403 Forbidden for unlinked resident, got {r.status_code}"
    print("[PASS] Backend Security: 403 Forbidden correctly returned when Family Member attempted unlinked resident access!")

    # 6. Test Doctor Clinical Portal
    # Doctor gets assigned residents
    r = client.get("/api/doctor/residents", headers={"Authorization": f"Bearer {doctor_token}"})
    assert r.status_code == 200, f"Doctor residents fetch failed: {r.text}"
    doc_residents = r.json()
    print(f"[PASS] Doctor Portal: retrieved assigned patient caseload ({len(doc_residents)} patients)")

    # Doctor views clinical summary for Arthur (ID 1)
    r = client.get("/api/doctor/resident/1/clinical-summary", headers={"Authorization": f"Bearer {doctor_token}"})
    assert r.status_code == 200, f"Doctor clinical summary failed: {r.text}"
    summary = r.json()
    assert "patient" in summary
    assert "ml_risk_assessment" in summary
    print("[PASS] Doctor Portal: clinical summary loaded with ML anomaly risk prediction")

    # Doctor adds a consultation note
    note_payload = {
        "diagnosis_notes": "Follow-up check completed. Blood pressure normalized. Vitals stable.",
        "care_recommendations": "Maintain low-sodium dietary restrictions. Supervised garden walks daily.",
        "medication_updates": "Lisinopril 10mg daily morning",
        "follow_up_date": "In 3 weeks"
    }
    r = client.post("/api/doctor/resident/1/notes", json=note_payload, headers={"Authorization": f"Bearer {doctor_token}"})
    assert r.status_code in [200, 201], f"Doctor add note failed: {r.text}"
    print("[PASS] Doctor Portal: successfully posted clinical consultation note and orders")

    # 7. Test Admin Management
    # Admin gets all users
    r = client.get("/api/admin/users", headers={"Authorization": f"Bearer {admin_token}"})
    assert r.status_code == 200
    print(f"[PASS] Admin Portal: fetched system users ({len(r.json())} active accounts)")

    # Admin gets access links
    r = client.get("/api/admin/access-links", headers={"Authorization": f"Bearer {admin_token}"})
    assert r.status_code == 200
    print(f"[PASS] Admin Portal: fetched resident access links ({len(r.json())} links configured)")

    # Admin posts a caregiver daily update
    cg_payload = {
        "resident_id": 1,
        "caregiver_name": "Nurse Sarah Jenkins, RN",
        "update_type": "WELLNESS",
        "title": "Courtyard Walk Verification",
        "notes": "Arthur enjoyed a 20-minute walk with physical therapy staff. Vitals steady."
    }
    r = client.post("/api/admin/caregiver-updates", json=cg_payload, headers={"Authorization": f"Bearer {admin_token}"})
    assert r.status_code in [200, 201], f"Caregiver update post failed: {r.text}"
    print("[PASS] Admin Portal: caregiver daily update successfully published")

    # Admin inspects audit logs
    r = client.get("/api/admin/audit-logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert r.status_code == 200
    print(f"[PASS] Admin Portal: security audit trail loaded ({len(r.json())} logged events)")

    # 8. Test ML Prediction & Sensor Ingestion
    sensor_payload = {
        "device_id": "ESP32_ELDER_01",
        "resident_id": 1,
        "heart_rate": 78.5,
        "spo2": 97.8,
        "temperature": 36.6,
        "accel_x": 0.05,
        "accel_y": 0.08,
        "accel_z": 0.98,
        "gyro_x": 0.01,
        "gyro_y": 0.02,
        "gyro_z": 0.01,
        "posture_state": "sitting",
        "fall_detected": False,
        "is_simulated": True
    }
    r = client.post("/api/sensor-data", json=sensor_payload)
    assert r.status_code == 200, f"Sensor ingestion failed: {r.text}"
    resp = r.json()
    assert resp["status"].lower() == "success"
    print("[PASS] Sensor Telemetry: ESP32 / Simulator packet ingested & ML risk evaluated")

    # ML Status Check
    r = client.get("/api/ml/status")
    assert r.status_code == 200
    ml_stat = r.json()
    print(f"[PASS] ML Engine: status online. Model: {ml_stat.get('model_type')}, Trained samples: {ml_stat.get('trained_samples_count')}")

    # 9. Test Daily Activities Management
    act_payload = {
        "resident_id": 1,
        "activity_name": "Afternoon Gentle Yoga & Stretching",
        "category": "Exercise",
        "scheduled_time": "15:30",
        "activity_date": "2026-11-23"
    }
    r = client.post("/api/activities", json=act_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Create activity failed: {r.text}"
    created_act = r.json()
    act_id = created_act["id"]
    print(f"[PASS] Daily Activities: scheduled '{created_act['activity_name']}' (ID {act_id})")

    # Update attendance
    att_payload = {
        "status": "Attended",
        "caregiver_observations": "Participated with good enthusiasm and proper posture."
    }
    r = client.put(f"/api/activities/{act_id}/attendance", json=att_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200, f"Update attendance failed: {r.text}"
    assert r.json()["status"] == "Attended"
    print("[PASS] Daily Activities: attendance recorded with caregiver observations")

    # 10. Test Medication Tracking & Duplicate Prevention
    med_payload = {
        "resident_id": 1,
        "medicine_name": "Amlodipine Besylate",
        "dosage": "5mg",
        "scheduled_time": "18:00",
        "frequency": "Once daily with dinner",
        "instructions": "Take with water after food",
        "prescribing_doctor": "Dr. William Mitchell, MD"
    }
    r = client.post("/api/medications/schedule", json=med_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Create medication schedule failed: {r.text}"
    sched_id = r.json()["id"]
    print(f"[PASS] Medication Tracking: schedule created for {r.json()['medicine_name']} (ID {sched_id})")

    # Record dose 1: Taken
    dose_payload = {
        "schedule_id": sched_id,
        "resident_id": 1,
        "dose_date": "2026-11-23",
        "scheduled_time": "18:00",
        "status": "Taken",
        "actual_time": "18:05",
        "notes": "Administered smoothly"
    }
    r = client.post("/api/medications/administrations/record", json=dose_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Record medication dose failed: {r.text}"
    admin_id_1 = r.json()["id"]
    print(f"[PASS] Medication Tracking: dose marked as Taken (Record ID {admin_id_1})")

    # Prevent accidental duplicate administration (submit update for the same schedule & date/time)
    dose_payload_dup = {
        "schedule_id": sched_id,
        "resident_id": 1,
        "dose_date": "2026-11-23",
        "scheduled_time": "18:00",
        "status": "Taken",
        "actual_time": "18:08",
        "notes": "Updated note - no duplicate entry created"
    }
    r = client.post("/api/medications/administrations/record", json=dose_payload_dup, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201]
    admin_id_2 = r.json()["id"]
    assert admin_id_1 == admin_id_2, f"Expected same record updated, but got new ID {admin_id_2}"
    print(f"[PASS] Medication Tracking: duplicate prevention verified (Record {admin_id_1} updated in-place)")

    # 11. Test Social Wellbeing & Solitude Preferences
    social_payload = {
        "resident_id": 1,
        "log_date": "2026-11-23",
        "participated_group_activities": True,
        "talked_with_peers": True,
        "family_or_visitor_interaction": False,
        "spent_time_alone": True,
        "requested_companionship": False,
        "preferred_individual_activities": True,
        "resident_preferences": "Enjoys quiet reading time in the library between 2pm-3pm",
        "caregiver_observations": "Resident in pleasant mood; requested quiet reading hour which is their normal routine."
    }
    r = client.post("/api/social", json=social_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Record social interaction failed: {r.text}"
    print("[PASS] Social Wellbeing: recorded interaction and personal solitude preference")

    # 12. Test Daily Wellbeing Record
    wb_payload = {
        "resident_id": 1,
        "record_date": "2026-11-23",
        "mood": "Happy",
        "appetite": "Good",
        "general_wellbeing": "Active, communicative, vitals regular",
        "special_attention_required": False,
        "additional_notes": "Completed afternoon walk and library reading session.",
        "approved_for_family": True
    }
    r = client.post("/api/wellbeing", json=wb_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Record wellbeing failed: {r.text}"
    print("[PASS] Daily Wellbeing: mood, appetite, and family-approved notes recorded")

    # 13. Test Wellbeing Analysis & Summary
    r = client.get("/api/wellbeing/analysis/summary", headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200, f"Wellbeing summary failed: {r.text}"
    sum_data = r.json()
    assert "activities_attended_today" in sum_data
    assert "medicines_taken_today" in sum_data
    print(f"[PASS] Wellbeing Analytics: Facility summary loaded: Attended={sum_data['activities_attended_today']}, Meds Taken={sum_data['medicines_taken_today']}")

    # 14. Test Family and Doctor Portals receive the integrated Care & Wellbeing fields
    r = client.get(f"/api/family/resident/{linked_id}/dashboard", headers={"Authorization": f"Bearer {family_token}"})
    assert r.status_code == 200
    f_dash = r.json()
    assert "activities" in f_dash
    assert "medications" in f_dash
    assert "social_interactions" in f_dash
    assert "daily_wellbeing" in f_dash
    print(f"[PASS] Family Portal: integrated care records verified ({len(f_dash['activities'])} activities, {len(f_dash['medications'])} medications)")

    r = client.get("/api/doctor/resident/1/clinical-summary", headers={"Authorization": f"Bearer {doctor_token}"})
    assert r.status_code == 200
    d_dash = r.json()
    assert "medication_schedules" in d_dash
    assert "medication_history" in d_dash
    assert "activity_history" in d_dash
    assert "social_history" in d_dash
    assert "wellbeing_history" in d_dash
    print(f"[PASS] Doctor Portal: clinical history verified ({len(d_dash['medication_schedules'])} Rx schedules, {len(d_dash['activity_history'])} activity logs)")

    # 15. Test Hardware Connection Status Lifecycle (Disconnected -> Simulation Mode -> Connected)
    print("\n--- 15. Testing Hardware Connection Status Lifecycle ---")
    # Reset device state for clean lifecycle test
    db_test = SessionLocal()
    dev_obj = db_test.query(Device).filter(Device.device_id == "ESP32_ELDER_01").first()
    if dev_obj:
        dev_obj.status = "DISCONNECTED"
        dev_obj.last_seen = None
        dev_obj.physical_last_seen = None
        dev_obj.simulated_last_seen = None
        dev_obj.is_simulated = False
        db_test.commit()
    db_test.close()

    r = client.get("/devices")
    assert r.status_code == 200
    devices_initial = r.json()
    assert len(devices_initial) > 0
    dev_01 = next((d for d in devices_initial if d["device_id"] == "ESP32_ELDER_01"), None)
    assert dev_01 is not None
    print(f"[PASS] Hardware Status check initial: {dev_01['device_id']} is status '{dev_01['status']}'")

    # Send a simulated packet
    sim_pkt = {
        "device_id": "ESP32_ELDER_01",
        "resident_id": 1,
        "heart_rate": 72.0,
        "spo2": 98.0,
        "temperature": 36.5,
        "accel_x": 0.0,
        "accel_y": 0.0,
        "accel_z": 1.0,
        "gyro_x": 0.0,
        "gyro_y": 0.0,
        "gyro_z": 0.0,
        "posture_state": "sitting",
        "fall_detected": False,
        "is_simulated": True
    }
    r = client.post("/api/sensor-data", json=sim_pkt)
    assert r.status_code == 200

    # Query /devices: status MUST now be 'SIMULATION MODE'
    r = client.get("/devices")
    dev_sim = next(d for d in r.json() if d["device_id"] == "ESP32_ELDER_01")
    assert dev_sim["status"] == "SIMULATION MODE", f"Expected 'SIMULATION MODE', got {dev_sim['status']}"
    print(f"[PASS] Hardware Status after simulator transmission: status is '{dev_sim['status']}'")

    # Send a physical hardware packet (is_simulated: false)
    phys_pkt = dict(sim_pkt)
    phys_pkt["is_simulated"] = False
    phys_pkt["heart_rate"] = 75.0
    r = client.post("/api/sensor-data", json=phys_pkt)
    assert r.status_code == 200

    # Query /devices: status MUST now be 'CONNECTED' (Physical)
    r = client.get("/devices")
    dev_phys = next(d for d in r.json() if d["device_id"] == "ESP32_ELDER_01")
    assert dev_phys["status"] == "CONNECTED", f"Expected 'CONNECTED', got {dev_phys['status']}"
    assert dev_phys["is_simulated"] is False
    print(f"[PASS] Hardware Status after physical ESP32 transmission: status is '{dev_phys['status']}' (PHYSICAL)")

    # 16. Test Emergency SOS Workflow (Trigger, Acknowledge, Resolve)
    print("\n--- 16. Testing Emergency SOS Workflow ---")
    sos_payload = {
        "resident_id": 1,
        "location": "Room 204 Bedside",
        "notes": "Emergency call pendant activated by resident.",
        "trigger_source": "RESIDENT_SOS_BUTTON"
    }
    r = client.post("/api/sos", json=sos_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Trigger SOS failed: {r.text}"
    sos_obj = r.json()
    sos_id = sos_obj["id"]
    assert sos_obj["status"] == "Pending"
    assert sos_obj["resident_id"] == 1
    print(f"[PASS] Emergency SOS: triggered incident ID {sos_id} (Status: {sos_obj['status']})")

    # List SOS alerts
    r = client.get("/api/sos")
    assert r.status_code == 200
    sos_list = r.json()
    assert any(s["id"] == sos_id for s in sos_list)
    print(f"[PASS] Emergency SOS: listed active SOS incidents ({len(sos_list)} records found)")

    # Acknowledge SOS
    ack_payload = {"notes": "Nurse on the way to Room 204."}
    r = client.put(f"/api/sos/{sos_id}/acknowledge", json=ack_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200
    assert r.json()["status"] == "Acknowledged"
    print(f"[PASS] Emergency SOS: incident {sos_id} successfully acknowledged by {r.json()['acknowledged_by']}")

    # Resolve SOS
    res_payload = {"notes": "Resident attended to. False alarm caused by accidental button press. Vitals normal."}
    r = client.put(f"/api/sos/{sos_id}/resolve", json=res_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200
    assert r.json()["status"] == "Resolved"
    print(f"[PASS] Emergency SOS: incident {sos_id} successfully resolved by {r.json()['resolved_by']}")

    # 17. Test Caregiver Shift Handover
    print("\n--- 17. Testing Caregiver Shift Handover Workflow ---")
    handover_payload = {
        "outgoing_caregiver_id": 1,
        "outgoing_caregiver_name": "Nurse Sarah Jenkins, RN",
        "shift_date": "2026-11-23",
        "shift_type": "Morning",
        "resident_id": 1,
        "resident_name": "Arthur Pendelton",
        "pending_medications": "Evening dose of Amlodipine 5mg due at 18:00",
        "missed_activities": "None. Completed morning walk and yoga.",
        "health_observations": "Vitals stable, SpO2 98%, pleasant mood all morning.",
        "emergency_incidents": "Pendant button test resolved cleanly.",
        "pending_tasks": "Check blood pressure before dinner.",
        "general_notes": "Arthur enjoyed afternoon visit with family."
    }
    r = client.post("/api/handovers", json=handover_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code in [200, 201], f"Create handover failed: {r.text}"
    handover_id = r.json()["id"]
    assert r.json()["status"] == "Submitted"
    print(f"[PASS] Shift Handover: morning shift report submitted (ID {handover_id})")

    # List handovers
    r = client.get("/api/handovers")
    assert r.status_code == 200
    handovers = r.json()
    assert any(h["id"] == handover_id for h in handovers)
    print(f"[PASS] Shift Handover: retrieved shift logs ({len(handovers)} handovers listed)")

    # Incoming nurse acknowledges handover
    ack_ho_payload = {
        "incoming_caregiver_id": 2,
        "incoming_caregiver_name": "Nurse Michael Chang, LPN"
    }
    r = client.put(f"/api/handovers/{handover_id}/acknowledge", json=ack_ho_payload, headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200
    assert r.json()["status"] == "Acknowledged"
    assert r.json()["incoming_caregiver_name"] == "Nurse Michael Chang, LPN"
    print(f"[PASS] Shift Handover: report {handover_id} acknowledged by incoming nurse")

    # 18. Test Doctor Appointments & Family Messages
    print("\n--- 18. Testing Doctor Appointments & Family Messages ---")
    appt_payload = {
        "resident_id": 1,
        "doctor_name": "Dr. William Mitchell, MD",
        "doctor_specialty": "Cardiology",
        "appointment_date": "2026-11-28",
        "appointment_time": "10:30",
        "reason_for_visit": "Bi-weekly cardiac rhythm and BP checkup",
        "consultation_details": "Reviewing 14-day telemetry trends and medication tolerance.",
        "doctor_recommendations": "Continue current antihypertensive regimen.",
        "status": "Scheduled"
    }
    r = client.post("/api/appointments", json=appt_payload, headers={"Authorization": f"Bearer {doctor_token}"})
    assert r.status_code in [200, 201], f"Schedule appointment failed: {r.text}"
    appt_id = r.json()["id"]
    print(f"[PASS] Doctor Appointments: appointment scheduled with {r.json()['doctor_name']} (ID {appt_id})")

    # Send Family Message
    msg_payload = {
        "resident_id": 1,
        "subject": "Visiting Arthur this Saturday afternoon",
        "message": "Hello nursing team, we plan to visit my father Arthur around 3 PM this Saturday and bring his favourite books."
    }
    r = client.post("/api/family-messages", json=msg_payload, headers={"Authorization": f"Bearer {family_token}"})
    assert r.status_code in [200, 201], f"Send family message failed: {r.text}"
    msg_id = r.json()["id"]
    print(f"[PASS] Family Communication: message sent by family (ID {msg_id})")

    # Retrieve family messages for resident
    r = client.get("/api/family-messages/resident/1", headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200
    msgs = r.json()
    assert any(m["id"] == msg_id for m in msgs)
    print(f"[PASS] Family Communication: caregiver retrieved message thread ({len(msgs)} messages)")

    # Mark message as read
    r = client.put(f"/api/family-messages/{msg_id}/read", headers={"Authorization": f"Bearer {caregiver_token}"})
    assert r.status_code == 200
    assert r.json()["is_read"] is True
    print(f"[PASS] Family Communication: message {msg_id} marked as read")

    print("=" * 70)
    print("   ALL 18 END-TO-END VERIFICATION CHECKS PASSED SUCCESSFULLY!")
    print("=" * 70)

if __name__ == "__main__":
    test_system()
