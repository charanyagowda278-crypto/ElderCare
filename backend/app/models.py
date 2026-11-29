"""
SQLAlchemy Database Models for Elder Care Monitoring System
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, BigInteger, String, Float, Boolean, 
    DateTime, ForeignKey, Text, JSON
)
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(120), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=False)
    role = Column(String(20), default="caregiver", nullable=False) # admin, caregiver, doctor, family
    phone = Column(String(20), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Resident(Base):
    __tablename__ = "residents"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    full_name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(10), nullable=False) # Male, Female, Other
    room_no = Column(String(20), nullable=False, index=True)
    blood_group = Column(String(10), default="O+")
    emergency_contact_name = Column(String(100), nullable=False)
    emergency_contact_phone = Column(String(25), nullable=False)
    doctor_name = Column(String(100), default="Dr. Sarah Mitchell, MD")
    doctor_phone = Column(String(25), default="+1 (555) 234-5678")
    medical_conditions = Column(Text, nullable=True)
    baseline_hr = Column(Integer, default=72)
    baseline_spo2 = Column(Float, default=97.5)
    baseline_temp = Column(Float, default=36.6)
    care_notes = Column(Text, nullable=True)
    photo_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    devices = relationship("Device", back_populates="resident")
    sensor_readings = relationship("SensorReading", back_populates="resident", cascade="all, delete-orphan")
    ml_assessments = relationship("MLRiskAssessment", back_populates="resident", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="resident", cascade="all, delete-orphan")
    reports = relationship("CaregiverReport", back_populates="resident", cascade="all, delete-orphan")

class Device(Base):
    __tablename__ = "devices"
    
    device_id = Column(String(50), primary_key=True, index=True) # e.g. ESP32_ELDER_01
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=True)
    device_name = Column(String(100), nullable=False)
    status = Column(String(30), default="DISCONNECTED") # CONNECTED, SIMULATION MODE, DISCONNECTED
    last_seen = Column(DateTime, nullable=True)
    physical_last_seen = Column(DateTime, nullable=True) # Tracks true physical ESP32 communication
    simulated_last_seen = Column(DateTime, nullable=True) # Tracks simulator communication
    is_simulated = Column(Boolean, default=False)
    ip_address = Column(String(45), nullable=True)
    mac_address = Column(String(30), nullable=True)
    wifi_rssi = Column(Integer, nullable=True) # dBm
    battery_pct = Column(Integer, default=100)
    firmware_version = Column(String(20), default="v1.4.2-release")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    resident = relationship("Resident", back_populates="devices")
    sensor_readings = relationship("SensorReading", back_populates="device")

class SensorReading(Base):
    __tablename__ = "sensor_readings"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    device_id = Column(String(50), ForeignKey("devices.device_id"), nullable=False, index=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # MAX30102 Vitals
    heart_rate = Column(Float, nullable=False)
    spo2 = Column(Float, nullable=False)
    
    # DHT11/DHT22 Environmental/Body Temp
    temperature = Column(Float, nullable=False)
    
    # MPU6050 Accelerometer & Gyroscope
    accel_x = Column(Float, default=0.0, nullable=False)
    accel_y = Column(Float, default=0.0, nullable=False)
    accel_z = Column(Float, default=1.0, nullable=False)
    gyro_x = Column(Float, default=0.0, nullable=False)
    gyro_y = Column(Float, default=0.0, nullable=False)
    gyro_z = Column(Float, default=0.0, nullable=False)
    motion_magnitude = Column(Float, default=1.0, nullable=False)
    
    # State flags
    posture_state = Column(String(30), default="sitting") # lying, sitting, standing, walking, sudden_impact
    fall_detected = Column(Boolean, default=False, nullable=False)
    is_simulated = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", back_populates="sensor_readings")
    device = relationship("Device", back_populates="sensor_readings")

class MLRiskAssessment(Base):
    __tablename__ = "ml_risk_assessments"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    anomaly_score = Column(Float, nullable=False)
    is_anomaly = Column(Boolean, default=False, nullable=False)
    risk_score = Column(Float, nullable=False) # 0 - 100
    risk_level = Column(String(30), default="NORMAL", nullable=False) # NORMAL, NEEDS_ATTENTION, HIGH_ATTENTION
    primary_factors = Column(Text, nullable=True) # JSON list or string
    recommendations = Column(Text, nullable=True)
    model_version = Column(String(50), default="IsolationForest-v2.1")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", back_populates="ml_assessments")

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    device_id = Column(String(50), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    category = Column(String(30), nullable=False) # NORMAL, NEEDS_ATTENTION, HIGH_ATTENTION
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    metric_values = Column(Text, nullable=True) # JSON string of telemetry snapshot
    is_acknowledged = Column(Boolean, default=False, nullable=False)
    acknowledged_by = Column(String(100), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    is_resolved = Column(Boolean, default=False, nullable=False)
    resolved_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", back_populates="alerts")

class CaregiverReport(Base):
    __tablename__ = "caregiver_reports"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    report_title = Column(String(150), nullable=False)
    report_type = Column(String(30), default="DAILY", nullable=False) # DAILY, WEEKLY, MONTHLY, INCIDENT
    period_start = Column(DateTime, nullable=False)
    period_end = Column(DateTime, nullable=False)
    generated_at = Column(DateTime, default=datetime.utcnow)
    avg_heart_rate = Column(Float, nullable=True)
    min_heart_rate = Column(Float, nullable=True)
    max_heart_rate = Column(Float, nullable=True)
    avg_spo2 = Column(Float, nullable=True)
    min_spo2 = Column(Float, nullable=True)
    avg_temp = Column(Float, nullable=True)
    fall_events_count = Column(Integer, default=0)
    total_anomalies = Column(Integer, default=0)
    overall_status = Column(String(30), default="STABLE") # STABLE, MONITOR_CLOSELY, CRITICAL_REVIEW
    summary_text = Column(Text, nullable=False)
    doctor_notes = Column(Text, nullable=True)
    
    resident = relationship("Resident", back_populates="reports")

class UserResidentAccess(Base):
    __tablename__ = "user_resident_access"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    relationship_type = Column(String(50), default="Family Member") # Son, Daughter, Primary Doctor, Consulting Physician, etc.
    is_approved = Column(Boolean, default=True, nullable=False)
    can_view_vitals = Column(Boolean, default=True, nullable=False)
    can_view_reports = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    created_by = Column(String(100), default="admin")
    
    user = relationship("User", backref="resident_access_links")
    resident = relationship("Resident", backref="user_access_links")

class DoctorConsultationNote(Base):
    __tablename__ = "doctor_consultation_notes"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    doctor_name = Column(String(100), nullable=False)
    visit_date = Column(DateTime, default=datetime.utcnow, nullable=False)
    diagnosis_notes = Column(Text, nullable=False)
    care_recommendations = Column(Text, nullable=False)
    medication_updates = Column(Text, nullable=True) # e.g. "Amlodipine 5mg daily, Beta-blocker reduced"
    follow_up_date = Column(String(50), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="doctor_consultation_notes")
    doctor = relationship("User", backref="consultations")

class CaregiverDailyUpdate(Base):
    __tablename__ = "caregiver_daily_updates"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    caregiver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    caregiver_name = Column(String(100), nullable=False)
    update_type = Column(String(50), default="DAILY_UPDATE") # MEDICATION, MEAL, MOBILITY, SLEEP, WELLNESS
    title = Column(String(150), nullable=False)
    notes = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="caregiver_daily_updates")

class AccessAuditLog(Base):
    __tablename__ = "access_audit_logs"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, nullable=True)
    username = Column(String(50), nullable=False)
    role = Column(String(30), nullable=False)
    action = Column(String(100), nullable=False) # e.g. "LOGIN", "LINK_RESIDENT", "REVOKE_ACCESS", "ADD_DOCTOR_NOTE"
    details = Column(Text, nullable=True)
    target_resident_id = Column(Integer, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

class DailyActivity(Base):
    __tablename__ = "daily_activities"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    activity_name = Column(String(120), nullable=False) # e.g. "Morning Courtyard Walk", "Chair Yoga", "Memory Games & Trivia", "Reading & Library Hour", "Evening Classical Music", "Arts & Crafts"
    category = Column(String(50), default="Physical Exercise") # Physical Exercise, Cognitive & Mind, Social & Cultural, Recreational
    scheduled_time = Column(String(30), default="09:00 AM", nullable=False)
    activity_date = Column(String(20), nullable=False, index=True) # YYYY-MM-DD
    status = Column(String(30), default="Scheduled") # Scheduled, Attended, Did Not Attend, Cancelled
    reason_non_attendance = Column(Text, nullable=True) # e.g. "Resting in room", "Family call", "Mild fatigue"
    caregiver_observations = Column(Text, nullable=True) # e.g. "Active participation, pleasant mood, engaged with peers"
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    recorded_by_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    resident = relationship("Resident", backref="activities")

class MedicationSchedule(Base):
    __tablename__ = "medication_schedules"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    medicine_name = Column(String(120), nullable=False) # e.g. "Lisinopril", "Metformin"
    dosage = Column(String(50), nullable=False) # e.g. "10 mg", "500 mg"
    scheduled_time = Column(String(30), nullable=False) # e.g. "08:00 AM", "01:00 PM", "08:00 PM"
    frequency = Column(String(50), default="Once Daily", nullable=False) # Once Daily, Twice Daily, Before Bed
    instructions = Column(Text, nullable=True) # "Take with food and full glass of water"
    prescribing_doctor = Column(String(100), default="Dr. William Mitchell, MD")
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="medication_schedules")

class MedicationAdministration(Base):
    __tablename__ = "medication_administrations"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    schedule_id = Column(BigInteger().with_variant(Integer, "sqlite"), ForeignKey("medication_schedules.id"), nullable=False, index=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    dose_date = Column(String(20), nullable=False, index=True) # YYYY-MM-DD
    scheduled_time = Column(String(30), nullable=False)
    status = Column(String(30), default="Pending") # Pending, Taken, Missed, Refused
    actual_time = Column(DateTime, nullable=True)
    caregiver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    caregiver_name = Column(String(100), nullable=True)
    reason_missed_or_refused = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    schedule = relationship("MedicationSchedule", backref="administrations")
    resident = relationship("Resident", backref="medication_administrations")

class SocialInteraction(Base):
    __tablename__ = "social_interactions"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    log_date = Column(String(20), nullable=False, index=True) # YYYY-MM-DD
    participated_group_activities = Column(Boolean, default=False)
    talked_with_peers = Column(Boolean, default=True)
    family_or_visitor_interaction = Column(Boolean, default=False)
    spent_time_alone = Column(Boolean, default=False)
    requested_companionship = Column(Boolean, default=False)
    preferred_individual_activities = Column(Boolean, default=False)
    resident_preferences = Column(Text, nullable=True) # e.g. "Likes solitary garden time to read books"
    caregiver_observations = Column(Text, nullable=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    recorded_by_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="social_interactions")

class DailyWellbeingRecord(Base):
    __tablename__ = "daily_wellbeing_records"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    record_date = Column(String(20), nullable=False, index=True) # YYYY-MM-DD
    mood = Column(String(30), default="Normal") # Happy, Normal, Sad, Anxious
    appetite = Column(String(30), default="Good") # Good, Average, Poor
    general_wellbeing = Column(String(100), default="Comfortable and stable")
    special_attention_required = Column(Boolean, default=False)
    attention_reason = Column(Text, nullable=True)
    additional_notes = Column(Text, nullable=True)
    approved_for_family = Column(Boolean, default=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    recorded_by_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="wellbeing_records")

class WellbeingNotification(Base):
    __tablename__ = "wellbeing_notifications"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    alert_type = Column(String(60), nullable=False) # ACTIVITY_PARTICIPATION_DECLINE, MEDICATION_ADHERENCE_ATTENTION, SOCIAL_PATTERN_OBSERVATION
    severity = Column(String(20), default="ATTENTION") # INFO, ATTENTION, HIGH
    summary = Column(String(255), nullable=False)
    details = Column(Text, nullable=False)
    suggested_action = Column(Text, nullable=False)
    is_reviewed = Column(Boolean, default=False)
    reviewed_by = Column(String(100), nullable=True)
    disclaimer = Column(String(255), default="Observational routine notice based on attendance & engagement records. Does not diagnose any medical or psychological condition.")
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="wellbeing_notifications")

class EmergencySOS(Base):
    __tablename__ = "emergency_sos"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    resident_name = Column(String(100), nullable=True)
    room_no = Column(String(20), nullable=True)
    status = Column(String(30), default="Pending", nullable=False) # Pending, Acknowledged, Resolved
    severity = Column(String(20), default="CRITICAL") # HIGH, CRITICAL
    trigger_source = Column(String(50), default="RESIDENT_SOS_BUTTON") # RESIDENT_SOS_BUTTON, WEARABLE_FALL, STAFF_PANIC
    location = Column(String(100), default="Resident Suite")
    notes = Column(Text, nullable=True)
    acknowledged_by = Column(String(100), nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_by = Column(String(100), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    resident = relationship("Resident", backref="sos_alerts")

class ShiftHandover(Base):
    __tablename__ = "shift_handovers"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    outgoing_caregiver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    outgoing_caregiver_name = Column(String(100), nullable=False)
    incoming_caregiver_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    incoming_caregiver_name = Column(String(100), nullable=True)
    shift_date = Column(String(20), nullable=False, index=True) # YYYY-MM-DD
    shift_type = Column(String(50), nullable=False) # Morning (07:00 - 15:00), Evening (15:00 - 23:00), Night (23:00 - 07:00)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=True)
    resident_name = Column(String(100), nullable=True)
    pending_medications = Column(Text, nullable=True)
    missed_activities = Column(Text, nullable=True)
    health_observations = Column(Text, nullable=True)
    emergency_incidents = Column(Text, nullable=True)
    pending_tasks = Column(Text, nullable=True)
    general_notes = Column(Text, nullable=True)
    status = Column(String(30), default="Submitted") # Submitted, Acknowledged
    acknowledged_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class DoctorAppointment(Base):
    __tablename__ = "doctor_appointments"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    doctor_name = Column(String(100), nullable=False)
    doctor_specialty = Column(String(100), default="Geriatric Medicine")
    appointment_date = Column(String(20), nullable=False) # YYYY-MM-DD
    appointment_time = Column(String(20), nullable=False) # e.g. 10:30 AM
    reason_for_visit = Column(String(255), nullable=False)
    consultation_details = Column(Text, nullable=True)
    doctor_recommendations = Column(Text, nullable=True)
    status = Column(String(30), default="Scheduled") # Scheduled, Completed, Cancelled
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="doctor_appointments")

class FamilyMessage(Base):
    __tablename__ = "family_messages"
    
    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, index=True, autoincrement=True)
    resident_id = Column(Integer, ForeignKey("residents.id"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    sender_name = Column(String(100), nullable=False)
    sender_role = Column(String(20), nullable=False) # family, caregiver, doctor, admin
    subject = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    resident = relationship("Resident", backref="family_messages")
