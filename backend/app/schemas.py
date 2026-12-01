"""
Pydantic Validation Schemas for FastAPI Request/Response serialization
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any, Union
from datetime import datetime

# ============================================================================
# User & Authentication Schemas
# ============================================================================
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: str
    role: str = "caregiver" # admin, caregiver, doctor, family
    phone: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class UserOut(BaseModel):
    id: int
    username: str
    email: EmailStr
    full_name: str
    role: str
    phone: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

TokenResponse = Token

class UserCreateAdmin(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: str
    role: str = Field(..., example="family") # family, doctor, caregiver, admin
    phone: Optional[str] = None
    linked_resident_id: Optional[int] = None
    relationship_type: Optional[str] = "Family Member"

class FamilyRegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None
    requested_resident_name: Optional[str] = None
    requested_resident_id: Optional[int] = None
    relationship_to_resident: Optional[str] = "Family Member"

class UserResidentLinkCreate(BaseModel):
    user_id: int
    resident_id: int
    relationship_type: str = "Family Member"
    is_approved: bool = True
    can_view_vitals: bool = True
    can_view_reports: bool = True

class UserResidentAccessOut(BaseModel):
    id: int
    user_id: int
    user_username: Optional[str] = None
    user_full_name: Optional[str] = None
    user_role: Optional[str] = None
    resident_id: int
    resident_name: Optional[str] = None
    relationship_type: str
    is_approved: bool
    can_view_vitals: bool
    can_view_reports: bool
    created_at: Optional[datetime] = None
    created_by: Optional[str] = None

    class Config:
        from_attributes = True

# ============================================================================
# Resident Schemas
# ============================================================================
class ResidentCreate(BaseModel):
    full_name: str
    age: int
    gender: str = "Female"
    room_no: str
    blood_group: Optional[str] = "O+"
    emergency_contact_name: str
    emergency_contact_phone: str
    doctor_name: Optional[str] = "Dr. William Mitchell, MD"
    doctor_phone: Optional[str] = "+1 (555) 234-5678"
    medical_conditions: Optional[str] = None
    baseline_hr: Optional[int] = 72
    baseline_spo2: Optional[float] = 97.5
    baseline_temp: Optional[float] = 36.6
    care_notes: Optional[str] = None
    photo_url: Optional[str] = None

class ResidentUpdate(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    room_no: Optional[str] = None
    blood_group: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    doctor_name: Optional[str] = None
    doctor_phone: Optional[str] = None
    medical_conditions: Optional[str] = None
    baseline_hr: Optional[int] = None
    baseline_spo2: Optional[float] = None
    baseline_temp: Optional[float] = None
    care_notes: Optional[str] = None
    photo_url: Optional[str] = None

class ResidentOut(BaseModel):
    id: int
    full_name: str
    age: int
    gender: str
    room_no: str
    blood_group: Optional[str] = None
    emergency_contact_name: str
    emergency_contact_phone: str
    doctor_name: Optional[str] = None
    doctor_phone: Optional[str] = None
    medical_conditions: Optional[str] = None
    baseline_hr: int
    baseline_spo2: float
    baseline_temp: float
    care_notes: Optional[str] = None
    photo_url: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ============================================================================
# Sensor Ingestion & Telemetry Schemas
# ============================================================================
class SensorDataPayload(BaseModel):
    device_id: str
    resident_id: Optional[int] = None
    timestamp: Optional[datetime] = None
    heart_rate: float = Field(..., ge=20.0, le=250.0)
    spo2: float = Field(..., ge=50.0, le=100.0)
    temperature: float = Field(..., ge=20.0, le=45.0)
    accel_x: float = 0.0
    accel_y: float = 0.0
    accel_z: float = 1.0
    gyro_x: float = 0.0
    gyro_y: float = 0.0
    gyro_z: float = 0.0
    motion_magnitude: Optional[float] = None
    posture_state: Optional[str] = "sitting"
    fall_detected: bool = False
    is_simulated: bool = False
    ip_address: Optional[str] = None
    wifi_rssi: Optional[int] = None
    battery_pct: Optional[int] = None

class SensorDataResponse(BaseModel):
    status: str
    message: str
    reading_id: Optional[int] = None
    timestamp: datetime
    risk_level: str
    risk_score: float
    alert_triggered: bool
    alert_category: Optional[str] = None
    device_status: str = "CONNECTED"

class SensorReadingOut(BaseModel):
    id: int
    device_id: Optional[str] = None
    resident_id: int
    timestamp: datetime
    heart_rate: float
    spo2: float
    temperature: float
    accel_x: float
    accel_y: float
    accel_z: float
    gyro_x: float
    gyro_y: float
    gyro_z: float
    motion_magnitude: float
    posture_state: str
    fall_detected: bool
    is_simulated: bool

    class Config:
        from_attributes = True

# ============================================================================
# Device Schemas
# ============================================================================
class DeviceRegister(BaseModel):
    device_id: str
    resident_id: Optional[int] = None
    device_name: str
    firmware_version: Optional[str] = "v1.4.2"
    ip_address: Optional[str] = None
    mac_address: Optional[str] = None

class DeviceOut(BaseModel):
    device_id: str
    resident_id: Optional[int] = None
    resident_name: Optional[str] = None
    device_name: str
    status: str # CONNECTED, SIMULATION MODE, DISCONNECTED
    mode: Optional[str] = "NONE" # PHYSICAL HARDWARE, SIMULATION MODE, DISCONNECTED
    last_seen: Optional[datetime] = None
    physical_last_seen: Optional[datetime] = None
    simulated_last_seen: Optional[datetime] = None
    is_simulated: bool = False
    seconds_since_last_seen: Optional[float] = None
    battery_pct: Optional[int] = None
    wifi_rssi: Optional[int] = None
    ip_address: Optional[str] = None
    mac_address: Optional[str] = None
    firmware_version: Optional[str] = None

    class Config:
        from_attributes = True

# ============================================================================
# Alert Schemas
# ============================================================================
class AlertOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    device_id: Optional[str] = None
    timestamp: datetime
    category: str # NORMAL, NEEDS_ATTENTION, HIGH_ATTENTION, CRITICAL_FALL, VITAL_ANOMALY
    title: str
    message: str
    metric_values: Optional[str] = None
    is_acknowledged: bool
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    is_resolved: bool
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None

    class Config:
        from_attributes = True

class AlertAcknowledge(BaseModel):
    acknowledged_by: str = "Caregiver Nurse"

class AlertResolve(BaseModel):
    resolution_notes: str

# ============================================================================
# Machine Learning Schemas
# ============================================================================
class MLPredictRequest(BaseModel):
    heart_rate: float
    spo2: float
    temperature: float
    accel_x: float = 0.05
    accel_y: float = 0.85
    accel_z: float = 0.50
    gyro_x: float = 0.0
    gyro_y: float = 0.0
    gyro_z: float = 0.0
    fall_detected: bool = False

class MLRiskAssessmentOut(BaseModel):
    id: Optional[int] = None
    resident_id: int
    timestamp: datetime
    risk_level: str
    risk_score: float
    is_anomaly: bool
    risk_reasons: Optional[str] = None
    recommended_action: Optional[str] = None
    model_version: Optional[str] = None

    class Config:
        from_attributes = True

class MLStatusResponse(BaseModel):
    model_type: str
    status: str
    last_trained: Optional[datetime] = None
    trained_samples_count: Optional[int] = None
    features: List[str]
    training_metrics: Optional[Dict[str, Any]] = None

# ============================================================================
# Report Schemas
# ============================================================================
class ReportGenerateRequest(BaseModel):
    resident_id: int
    report_type: str = "DAILY" # DAILY, WEEKLY, MONTHLY
    days: int = 1

class ReportOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    report_title: str
    report_type: str
    period_start: datetime
    period_end: datetime
    generated_at: datetime
    avg_heart_rate: Optional[float] = None
    min_heart_rate: Optional[float] = None
    max_heart_rate: Optional[float] = None
    avg_spo2: Optional[float] = None
    min_spo2: Optional[float] = None
    avg_temp: Optional[float] = None
    fall_events_count: int
    total_anomalies: int
    overall_status: str
    summary_text: str
    doctor_notes: Optional[str] = None

    class Config:
        from_attributes = True

# ============================================================================
# Clinical & Care Notes Schemas
# ============================================================================
class DoctorNoteCreate(BaseModel):
    resident_id: Optional[int] = None
    diagnosis_notes: str
    care_recommendations: str
    medication_updates: Optional[str] = None
    follow_up_date: Optional[str] = None

class DoctorNoteOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    doctor_id: int
    doctor_name: str
    visit_date: datetime
    diagnosis_notes: str
    care_recommendations: str
    medication_updates: Optional[str] = None
    follow_up_date: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class CaregiverDailyUpdateCreate(BaseModel):
    resident_id: int
    update_type: str = "DAILY_UPDATE" # MEDICATION, MEAL, MOBILITY, SLEEP, GENERAL, WELLNESS
    title: str
    notes: str

class CaregiverDailyUpdateOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    caregiver_id: Optional[int] = None
    caregiver_name: str
    update_type: str
    title: str
    notes: str
    timestamp: datetime
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AccessAuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    username: str
    role: str
    action: str
    details: Optional[str] = None
    target_resident_id: Optional[int] = None
    timestamp: datetime

    class Config:
        from_attributes = True

# ============================================================================
# Care, Activity, Medication, Social & Wellbeing Schemas
# ============================================================================
class DailyActivityCreate(BaseModel):
    resident_id: int
    activity_name: str
    category: Optional[str] = "Physical Exercise"
    scheduled_time: str = "09:00 AM"
    activity_date: str # YYYY-MM-DD
    status: Optional[str] = "Scheduled"
    reason_non_attendance: Optional[str] = None
    caregiver_observations: Optional[str] = None

class DailyActivityAttendanceUpdate(BaseModel):
    status: str # Attended, Did Not Attend, Cancelled
    reason_non_attendance: Optional[str] = None
    caregiver_observations: Optional[str] = None

class DailyActivityOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    activity_name: str
    category: str
    scheduled_time: str
    activity_date: str
    status: str
    reason_non_attendance: Optional[str] = None
    caregiver_observations: Optional[str] = None
    recorded_by_name: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class MedicationScheduleCreate(BaseModel):
    resident_id: int
    medicine_name: str
    dosage: str
    scheduled_time: str
    frequency: Optional[str] = "Once Daily"
    instructions: Optional[str] = None
    prescribing_doctor: Optional[str] = "Dr. William Mitchell, MD"
    is_active: bool = True

class MedicationScheduleOut(BaseModel):
    id: int
    resident_id: int
    medicine_name: str
    dosage: str
    scheduled_time: str
    frequency: str
    instructions: Optional[str] = None
    prescribing_doctor: Optional[str] = None
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class MedicationAdministrationCreate(BaseModel):
    schedule_id: int
    resident_id: int
    dose_date: str # YYYY-MM-DD
    scheduled_time: str
    status: str # Taken, Missed, Refused, Pending
    actual_time: Optional[Union[datetime, str]] = None
    reason_missed_or_refused: Optional[str] = None
    notes: Optional[str] = None

class MedicationAdministrationOut(BaseModel):
    id: int
    schedule_id: int
    medicine_name: Optional[str] = None
    dosage: Optional[str] = None
    resident_id: int
    resident_name: Optional[str] = None
    dose_date: str
    scheduled_time: str
    status: str
    actual_time: Optional[Union[datetime, str]] = None
    caregiver_name: Optional[str] = None
    reason_missed_or_refused: Optional[str] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class SocialInteractionCreate(BaseModel):
    resident_id: int
    log_date: str # YYYY-MM-DD
    participated_group_activities: bool = False
    talked_with_peers: bool = True
    family_or_visitor_interaction: bool = False
    spent_time_alone: bool = False
    requested_companionship: bool = False
    preferred_individual_activities: bool = False
    resident_preferences: Optional[str] = None
    caregiver_observations: Optional[str] = None

class SocialInteractionOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    log_date: str
    participated_group_activities: bool
    talked_with_peers: bool
    family_or_visitor_interaction: bool
    spent_time_alone: bool
    requested_companionship: bool
    preferred_individual_activities: bool
    resident_preferences: Optional[str] = None
    caregiver_observations: Optional[str] = None
    recorded_by_name: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class DailyWellbeingRecordCreate(BaseModel):
    resident_id: int
    record_date: str # YYYY-MM-DD
    mood: str = "Normal" # Happy, Normal, Sad, Anxious
    appetite: str = "Good" # Good, Average, Poor
    general_wellbeing: Optional[str] = "Comfortable and stable"
    special_attention_required: bool = False
    attention_reason: Optional[str] = None
    additional_notes: Optional[str] = None
    approved_for_family: bool = True

class DailyWellbeingRecordOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    record_date: str
    mood: str
    appetite: str
    general_wellbeing: str
    special_attention_required: bool
    attention_reason: Optional[str] = None
    additional_notes: Optional[str] = None
    approved_for_family: bool
    recorded_by_name: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class WellbeingNotificationOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    alert_type: str
    severity: str
    summary: str
    details: str
    suggested_action: str
    is_reviewed: bool
    reviewed_by: Optional[str] = None
    disclaimer: str
    created_at: datetime

    class Config:
        from_attributes = True

class CareWellbeingSummaryOut(BaseModel):
    activities_attended_today: int
    activities_missed_today: int
    medicines_taken_today: int
    medicines_missed_or_pending_today: int
    residents_needing_followup: List[Dict[str, Any]]
    residents_with_reduced_participation: List[Dict[str, Any]]

# ============================================================================
# Emergency SOS Schemas
# ============================================================================
class EmergencySOSCreate(BaseModel):
    resident_id: int
    location: Optional[str] = "Resident Suite"
    notes: Optional[str] = None
    trigger_source: Optional[str] = "RESIDENT_SOS_BUTTON"

class EmergencySOSUpdate(BaseModel):
    status: Optional[str] = "Resolved"
    resolution_notes: Optional[str] = None
    notes: Optional[str] = None

class EmergencySOSOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    room_no: Optional[str] = None
    status: str
    severity: str
    trigger_source: str
    location: str
    notes: Optional[str] = None
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    resolved_by: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ============================================================================
# Caregiver Shift Handover Schemas
# ============================================================================
class ShiftHandoverCreate(BaseModel):
    shift_date: str # YYYY-MM-DD
    shift_type: str # Morning, Evening, Night
    resident_id: Optional[int] = None
    pending_medications: Optional[str] = None
    missed_activities: Optional[str] = None
    health_observations: Optional[str] = None
    emergency_incidents: Optional[str] = None
    pending_tasks: Optional[str] = None
    general_notes: Optional[str] = None

class ShiftHandoverAcknowledge(BaseModel):
    incoming_caregiver_id: Optional[int] = None
    incoming_caregiver_name: Optional[str] = None
    notes: Optional[str] = None

class ShiftHandoverOut(BaseModel):
    id: int
    outgoing_caregiver_id: Optional[int] = None
    outgoing_caregiver_name: str
    incoming_caregiver_id: Optional[int] = None
    incoming_caregiver_name: Optional[str] = None
    shift_date: str
    shift_type: str
    resident_id: Optional[int] = None
    resident_name: Optional[str] = None
    pending_medications: Optional[str] = None
    missed_activities: Optional[str] = None
    health_observations: Optional[str] = None
    emergency_incidents: Optional[str] = None
    pending_tasks: Optional[str] = None
    general_notes: Optional[str] = None
    status: str
    acknowledged_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ============================================================================
# Doctor Appointments Schemas
# ============================================================================
class DoctorAppointmentCreate(BaseModel):
    resident_id: int
    doctor_name: str
    doctor_specialty: Optional[str] = "Geriatric Medicine"
    appointment_date: str # YYYY-MM-DD
    appointment_time: str # e.g. 10:30 AM
    reason_for_visit: str
    consultation_details: Optional[str] = None
    doctor_recommendations: Optional[str] = None

class DoctorAppointmentUpdate(BaseModel):
    status: Optional[str] = None
    consultation_details: Optional[str] = None
    doctor_recommendations: Optional[str] = None

class DoctorAppointmentOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    room_no: Optional[str] = None
    doctor_name: str
    doctor_specialty: str
    appointment_date: str
    appointment_time: str
    reason_for_visit: str
    consultation_details: Optional[str] = None
    doctor_recommendations: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# ============================================================================
# Family - Caregiver Communication Schemas
# ============================================================================
class FamilyMessageCreate(BaseModel):
    resident_id: int
    subject: str
    message: str

class FamilyMessageOut(BaseModel):
    id: int
    resident_id: int
    resident_name: Optional[str] = None
    sender_id: Optional[int] = None
    sender_name: str
    sender_role: str
    subject: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
