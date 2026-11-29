import React, { useState, useEffect } from 'react';
import { 
  User, Phone, MapPin, Heart, AlertCircle, FileText, 
  Stethoscope, ShieldCheck, UserPlus, X, Check, Activity,
  Pill, Calendar, Smile, Clock, Bell, Edit3, Trash2, Plus,
  AlertTriangle, CheckCircle2, XCircle, Info, RefreshCw,
  ChevronRight, Sparkles, MessageSquare
} from 'lucide-react';
import api from '../services/api';

export default function ResidentProfilePage({
  residents = [],
  activeResident,
  onSelectResident,
  onResidentCreated,
  onResidentUpdated,
  onResidentDischarged,
  currentUser,
}) {
  const r = activeResident || residents[0];
  const [activeSubTab, setActiveSubTab] = useState('overview'); // overview, health, medicines, activities, social, history, alerts

  // Modals state
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [dischargeModalOpen, setDischargeModalOpen] = useState(false);

  // Quick Action Modals for resident profile tabs
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [doseModalOpen, setDoseModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [careUpdateModalOpen, setCareUpdateModalOpen] = useState(false);

  // Care history & tab data for active resident
  const [careData, setCareData] = useState({
    latest_telemetry: null,
    caregiver_updates: [],
    doctor_notes: [],
    activities: [],
    medication_schedules: [],
    medication_administrations: [],
    social_records: [],
    wellbeing_records: [],
    alerts: []
  });
  const [loadingCare, setLoadingCare] = useState(false);

  // Feedback states
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Registration & Edit Form State
  const [formData, setFormData] = useState({
    full_name: '',
    age: '',
    gender: 'Female',
    room_no: '',
    blood_group: 'O+',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    doctor_name: 'Dr. William Mitchell, MD',
    doctor_phone: '+1 (555) 234-5678',
    medical_conditions: '',
    baseline_hr: 72,
    baseline_spo2: 97.5,
    baseline_temp: 36.6,
    care_notes: '',
    photo_url: '',
  });

  // Dose recording form state
  const [doseForm, setDoseForm] = useState({
    status: 'Taken',
    scheduled_time: '08:00',
    actual_time: '',
    reason_missed_or_refused: '',
    notes: ''
  });

  // Activity recording form state
  const [actAttendanceForm, setActAttendanceForm] = useState({
    status: 'Attended',
    reason_non_attendance: '',
    caregiver_observations: ''
  });

  // Caregiver update form state
  const [careUpdateForm, setCareUpdateForm] = useState({
    update_type: 'WELLNESS',
    title: '',
    notes: ''
  });

  // Social & Wellbeing quick log state
  const [socialForm, setSocialForm] = useState({
    participated_group_activities: true,
    talked_with_peers: true,
    family_or_visitor_interaction: false,
    spent_time_alone: false,
    requested_companionship: false,
    preferred_individual_activities: false,
    resident_preferences: '',
    caregiver_observations: '',
    mood: 'Happy',
    appetite: 'Good',
    general_wellbeing: 'Stable and responsive',
    special_attention_required: false,
    attention_reason: '',
    approved_for_family: true
  });

  // Load comprehensive care records whenever active resident changes
  const loadResidentCareHistory = async () => {
    if (!r?.id) return;
    setLoadingCare(true);
    try {
      const data = await api.getResidentCareHistory(r.id);
      setCareData(data);
    } catch (err) {
      console.warn('Could not load care history:', err);
    } finally {
      setLoadingCare(false);
    }
  };

  useEffect(() => {
    loadResidentCareHistory();
  }, [r?.id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'age' || name === 'baseline_hr' ? (parseInt(value) || '') :
              name === 'baseline_spo2' || name === 'baseline_temp' ? (parseFloat(value) || '') :
              value
    }));
  };

  // Open Edit Modal with active resident data prefilled
  const handleOpenEdit = () => {
    if (!r) return;
    setFormData({
      full_name: r.full_name || '',
      age: r.age || '',
      gender: r.gender || 'Female',
      room_no: r.room_no || '',
      blood_group: r.blood_group || 'O+',
      emergency_contact_name: r.emergency_contact_name || '',
      emergency_contact_phone: r.emergency_contact_phone || '',
      doctor_name: r.doctor_name || 'Dr. William Mitchell, MD',
      doctor_phone: r.doctor_phone || '+1 (555) 234-5678',
      medical_conditions: r.medical_conditions || '',
      baseline_hr: r.baseline_hr || 72,
      baseline_spo2: r.baseline_spo2 || 97.5,
      baseline_temp: r.baseline_temp || 36.6,
      care_notes: r.care_notes || '',
      photo_url: r.photo_url || '',
    });
    setErrorMsg('');
    setSuccessMsg('');
    setEditModalOpen(true);
  };

  // Handle Edit Resident Submission
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!r?.id) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const payload = {
        ...formData,
        age: parseInt(formData.age),
        baseline_hr: parseInt(formData.baseline_hr) || 72,
        baseline_spo2: parseFloat(formData.baseline_spo2) || 97.5,
        baseline_temp: parseFloat(formData.baseline_temp) || 36.6,
      };
      const updated = await api.updateResident(r.id, payload);
      setSuccessMsg(`Resident ${updated.full_name} updated successfully!`);
      if (onResidentUpdated) onResidentUpdated(updated);
      setTimeout(() => {
        setEditModalOpen(false);
        setSuccessMsg('');
        loadResidentCareHistory();
      }, 1000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update resident.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Discharge Resident
  const handleDischargeConfirm = async () => {
    if (!r?.id) return;
    setSubmitting(true);
    try {
      await api.dischargeResident(r.id);
      setSuccessMsg(`Resident ${r.full_name} has been safely discharged.`);
      if (onResidentDischarged) onResidentDischarged(r.id);
      setTimeout(() => {
        setDischargeModalOpen(false);
        setSuccessMsg('');
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to discharge resident.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Register New Resident (Admission)
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.full_name.trim()) {
      setErrorMsg('Resident full name is required.');
      return;
    }
    if (!formData.age || formData.age < 50 || formData.age > 120) {
      setErrorMsg('Please enter a valid age between 50 and 120.');
      return;
    }
    if (!formData.room_no.trim()) {
      setErrorMsg('Room number is required.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        age: parseInt(formData.age),
        baseline_hr: parseInt(formData.baseline_hr) || 72,
        baseline_spo2: parseFloat(formData.baseline_spo2) || 97.5,
        baseline_temp: parseFloat(formData.baseline_temp) || 36.6,
        photo_url: formData.photo_url.trim() || `https://images.unsplash.com/photo-${formData.gender === 'Male' ? '1506794778202-cad84cf45f1d' : '1544717305-2782549b5136'}?auto=format&fit=crop&q=80&w=250`
      };

      const newRes = await api.createResident(payload);
      setSuccessMsg(`Resident ${newRes.full_name} registered successfully!`);
      if (onResidentCreated) {
        onResidentCreated(newRes);
      }
      setTimeout(() => {
        setRegisterModalOpen(false);
        setSuccessMsg('');
      }, 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save resident information to the database.');
    } finally {
      setSubmitting(false);
    }
  };

  // Record Medication Dose
  const handleRecordDose = async (e) => {
    e.preventDefault();
    if (!selectedSchedule || !r?.id) return;
    setSubmitting(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const payload = {
        schedule_id: selectedSchedule.id,
        resident_id: r.id,
        dose_date: todayStr,
        scheduled_time: selectedSchedule.scheduled_time,
        status: doseForm.status,
        actual_time: doseForm.status === 'Taken' ? (doseForm.actual_time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : null,
        reason_missed_or_refused: doseForm.status !== 'Taken' ? doseForm.reason_missed_or_refused : null,
        notes: doseForm.notes
      };
      await api.recordMedicationAdministration(payload);
      setDoseModalOpen(false);
      loadResidentCareHistory();
    } catch (err) {
      alert(err.message || 'Failed to record medication dose');
    } finally {
      setSubmitting(false);
    }
  };

  // Update Activity Attendance
  const handleUpdateAttendance = async (e) => {
    e.preventDefault();
    if (!selectedActivity) return;
    setSubmitting(true);
    try {
      await api.updateActivityAttendance(selectedActivity.id, {
        status: actAttendanceForm.status,
        reason_non_attendance: actAttendanceForm.status !== 'Attended' ? actAttendanceForm.reason_non_attendance : null,
        caregiver_observations: actAttendanceForm.caregiver_observations
      });
      setAttendanceModalOpen(false);
      loadResidentCareHistory();
    } catch (err) {
      alert(err.message || 'Failed to update activity attendance');
    } finally {
      setSubmitting(false);
    }
  };

  // Save Social & Daily Wellbeing Quick Record
  const handleSaveSocialAndWellbeing = async (e) => {
    e.preventDefault();
    if (!r?.id) return;
    setSubmitting(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      // 1. Social Record
      await api.recordSocialInteraction({
        resident_id: r.id,
        log_date: todayStr,
        participated_group_activities: socialForm.participated_group_activities,
        talked_with_peers: socialForm.talked_with_peers,
        family_or_visitor_interaction: socialForm.family_or_visitor_interaction,
        spent_time_alone: socialForm.spent_time_alone,
        requested_companionship: socialForm.requested_companionship,
        preferred_individual_activities: socialForm.preferred_individual_activities,
        resident_preferences: socialForm.resident_preferences,
        caregiver_observations: socialForm.caregiver_observations
      });
      // 2. Daily Wellbeing Record
      await api.recordDailyWellbeing({
        resident_id: r.id,
        record_date: todayStr,
        mood: socialForm.mood,
        appetite: socialForm.appetite,
        general_wellbeing: socialForm.general_wellbeing,
        special_attention_required: socialForm.special_attention_required,
        attention_reason: socialForm.special_attention_required ? socialForm.attention_reason : null,
        additional_notes: socialForm.caregiver_observations,
        approved_for_family: socialForm.approved_for_family
      });

      alert(`Social interaction and wellbeing observations logged for ${r.full_name}!`);
      loadResidentCareHistory();
    } catch (err) {
      alert(err.message || 'Failed to log social wellbeing.');
    } finally {
      setSubmitting(false);
    }
  };

  // Post Caregiver Daily Update
  const handlePostCaregiverUpdate = async (e) => {
    e.preventDefault();
    if (!r?.id) return;
    setSubmitting(true);
    try {
      await api.addCaregiverDailyUpdate({
        resident_id: r.id,
        caregiver_name: currentUser?.full_name || 'Nurse Sarah Jenkins, RN',
        update_type: careUpdateForm.update_type,
        title: careUpdateForm.title,
        notes: careUpdateForm.notes
      });
      setCareUpdateModalOpen(false);
      setCareUpdateForm({ update_type: 'WELLNESS', title: '', notes: '' });
      loadResidentCareHistory();
    } catch (err) {
      alert(err.message || 'Failed to post care update');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header: Resident Switcher & Action Buttons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', flex: 1 }}>
          {residents.map((res) => {
            const isSelected = res.id === r?.id;
            return (
              <button
                key={res.id}
                onClick={() => onSelectResident(res)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: isSelected ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  border: isSelected ? '1px solid var(--border-active)' : '1px solid var(--border-subtle)',
                  color: isSelected ? 'var(--cyan-400)' : 'var(--text-secondary)',
                  fontWeight: isSelected ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  fontSize: '0.85rem'
                }}
              >
                <img
                  src={res.photo_url || "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=100"}
                  alt={res.full_name}
                  style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span>{res.full_name} (Rm {res.room_no})</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={handleOpenEdit}
            className="btn btn-secondary btn-sm"
            style={{ gap: '6px' }}
          >
            <Edit3 size={15} />
            <span>Edit Resident</span>
          </button>

          <button
            onClick={() => setDischargeModalOpen(true)}
            className="btn btn-danger btn-sm"
            style={{ gap: '6px' }}
          >
            <Trash2 size={15} />
            <span>Discharge</span>
          </button>

          <button
            onClick={() => {
              setFormData({
                full_name: '',
                age: '',
                gender: 'Female',
                room_no: '',
                blood_group: 'O+',
                emergency_contact_name: '',
                emergency_contact_phone: '',
                doctor_name: 'Dr. William Mitchell, MD',
                doctor_phone: '+1 (555) 234-5678',
                medical_conditions: 'Mild Hypertension',
                baseline_hr: 72,
                baseline_spo2: 97.5,
                baseline_temp: 36.6,
                care_notes: 'Standard monitoring protocol.',
                photo_url: '',
              });
              setErrorMsg('');
              setSuccessMsg('');
              setRegisterModalOpen(true);
            }}
            className="btn btn-primary btn-sm"
            style={{ whiteSpace: 'nowrap', gap: '6px' }}
          >
            <UserPlus size={15} />
            <span>Register Resident</span>
          </button>
        </div>
      </div>

      {/* Resident Identity Banner */}
      <div className="glass-panel" style={{
        padding: '18px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        background: 'linear-gradient(135deg, rgba(26, 36, 61, 0.7), rgba(15, 23, 42, 0.9))',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <img
            src={r?.photo_url || "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=150"}
            alt={r?.full_name}
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--cyan-500)',
              boxShadow: '0 0 15px rgba(14, 165, 233, 0.3)',
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {r?.full_name}
              </h2>
              <span className="badge badge-normal">Room {r?.room_no}</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Age: {r?.age} • Gender: {r?.gender} • Blood: {r?.blood_group || 'O+'}
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
              Physician: <strong>{r?.doctor_name}</strong> | Emergency: {r?.emergency_contact_name} ({r?.emergency_contact_phone})
            </p>
          </div>
        </div>

        <button
          onClick={loadResidentCareHistory}
          className="btn btn-secondary btn-sm"
          title="Refresh All Tabs"
        >
          <RefreshCw size={14} className={loadingCare ? "spin" : ""} />
          <span>Sync Data</span>
        </button>
      </div>

      {/* 7 Dedicated Sub-Navigation Tabs */}
      <div style={{
        display: 'flex',
        gap: '6px',
        borderBottom: '1px solid var(--border-subtle)',
        paddingBottom: '2px',
        overflowX: 'auto'
      }}>
        {[
          { id: 'overview', label: 'Overview & Demographics', icon: User },
          { id: 'health', label: 'Health Monitoring', icon: Heart },
          { id: 'medicines', label: `Medicines (${careData.medication_schedules.length})`, icon: Pill },
          { id: 'activities', label: `Activities (${careData.activities.length})`, icon: Calendar },
          { id: 'social', label: 'Social & Wellbeing', icon: Smile },
          { id: 'history', label: `Care History (${careData.caregiver_updates.length + careData.doctor_notes.length})`, icon: FileText },
          { id: 'alerts', label: `Alerts (${careData.alerts.length})`, icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                border: 'none',
                background: isActive ? 'rgba(14, 165, 233, 0.15)' : 'transparent',
                borderBottom: isActive ? '2px solid var(--cyan-400)' : '2px solid transparent',
                color: isActive ? 'var(--cyan-300)' : 'var(--text-secondary)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                whiteSpace: 'nowrap',
                borderRadius: '6px 6px 0 0'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* TAB 1: OVERVIEW & DEMOGRAPHICS */}
      {/* ============================================================== */}
      {activeSubTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
          {/* Left Column: Demographics & Contact */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              Resident Summary & Baseline
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Room Number</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>{r?.room_no}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Age / Gender</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>{r?.age} yrs / {r?.gender}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Blood Group</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--cyan-400)' }}>{r?.blood_group || 'O+'}</span>
              </div>
            </div>

            <hr style={{ borderColor: 'var(--border-subtle)', margin: '4px 0' }} />

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.82rem', fontWeight: 600 }}>
                <Phone size={14} color="var(--cyan-400)" /> Emergency Contact
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>{r?.emergency_contact_name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--cyan-400)', marginTop: '2px' }}>{r?.emergency_contact_phone}</div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.82rem', fontWeight: 600 }}>
                <Stethoscope size={14} color="var(--emerald-400)" /> Attending Geriatrician
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>{r?.doctor_name}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>{r?.doctor_phone}</div>
              </div>
            </div>
          </div>

          {/* Right Column: Baselines, Diagnoses, Protocol */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Baselines */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
                Resting Baseline Physiology Standards
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Resting Heart Rate</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f43f5e', marginTop: '2px' }}>{r?.baseline_hr} <span style={{ fontSize: '0.75rem' }}>BPM</span></div>
                </div>
                <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Baseline SpO2</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0ea5e9', marginTop: '2px' }}>{r?.baseline_spo2}%</div>
                </div>
                <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Baseline Temp</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981', marginTop: '2px' }}>{r?.baseline_temp}°C</div>
                </div>
              </div>
            </div>

            {/* Diagnosed Conditions */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
                Diagnosed Medical Conditions
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {r?.medical_conditions ? r.medical_conditions.split(',').map((c, i) => (
                  <span key={i} style={{ padding: '6px 12px', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#fca5a5', fontSize: '0.82rem', fontWeight: 600 }}>
                    {c.trim()}
                  </span>
                )) : <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No diagnosed conditions logged</span>}
              </div>
            </div>

            {/* Caregiver Protocol */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
                Caregiver Protocol & Special Instructions
              </h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                {r?.care_notes || 'Standard monitoring protocol active. Monitor vitals and encourage daytime hydration.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: HEALTH MONITORING */}
      {/* ============================================================== */}
      {activeSubTab === 'health' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Latest Pulse (MAX30102)</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f43f5e', marginTop: '4px' }}>
                {careData.latest_telemetry?.heart_rate ? `${careData.latest_telemetry.heart_rate} BPM` : `${r?.baseline_hr || 72} BPM`}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Baseline: {r?.baseline_hr} BPM
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Oxygen Saturation (SpO2)</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0ea5e9', marginTop: '4px' }}>
                {careData.latest_telemetry?.spo2 ? `${careData.latest_telemetry.spo2}%` : `${r?.baseline_spo2 || 98}%`}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Baseline: {r?.baseline_spo2}%
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Skin Temperature</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981', marginTop: '4px' }}>
                {careData.latest_telemetry?.temperature ? `${careData.latest_telemetry.temperature}°C` : `${r?.baseline_temp || 36.6}°C`}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Baseline: {r?.baseline_temp}°C
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Kinematics & Posture</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f59e0b', marginTop: '8px', textTransform: 'capitalize' }}>
                {careData.latest_telemetry?.posture_state || 'Sitting'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Impact Mag: {careData.latest_telemetry?.motion_magnitude ? careData.latest_telemetry.motion_magnitude.toFixed(2) : '1.00'}g
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>
              Wearable ESP32 Node Status & Connectivity
            </h4>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Assigned Device Node:</span> <strong style={{ color: 'var(--cyan-400)' }}>ESP32_ELDER_{String(r?.id).padStart(2, '0')}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Firmware:</span> <strong style={{ color: 'var(--text-main)' }}>v1.4.2-release</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Sensors Integrated:</span> <strong style={{ color: 'var(--emerald-400)' }}>MAX30102 + DHT22 + MPU6050</strong>
              </div>
              <span className="badge badge-normal">Active Simulation Node</span>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: MEDICINES */}
      {/* ============================================================== */}
      {activeSubTab === 'medicines' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Daily Scheduled Medications & Administration Tracking
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Enforces duplicate prevention: recording the same scheduled dose updates the existing administration record.
              </p>
            </div>
          </div>

          {/* Active Prescriptions Table */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
              Active Prescriptions ({careData.medication_schedules.length})
            </div>

            {careData.medication_schedules.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No active medication schedules recorded for this resident.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '8px' }}>Medicine</th>
                      <th style={{ padding: '8px' }}>Dosage</th>
                      <th style={{ padding: '8px' }}>Scheduled Time</th>
                      <th style={{ padding: '8px' }}>Frequency</th>
                      <th style={{ padding: '8px' }}>Prescribing Doctor</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careData.medication_schedules.map((m) => (
                      <tr key={m.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--text-main)' }}>{m.medicine_name}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--cyan-400)' }}>{m.dosage}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-main)' }}>{m.scheduled_time}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>{m.frequency}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{m.prescribing_doctor}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                          <button
                            onClick={() => {
                              setSelectedSchedule(m);
                              setDoseForm({
                                status: 'Taken',
                                scheduled_time: m.scheduled_time,
                                actual_time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                reason_missed_or_refused: '',
                                notes: ''
                              });
                              setDoseModalOpen(true);
                            }}
                            className="btn btn-primary btn-sm"
                            style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                          >
                            Mark Dose
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Administration History */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
              Administration History & Adherence Log
            </div>

            {careData.medication_administrations.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No dose administration records logged yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '8px' }}>Date</th>
                      <th style={{ padding: '8px' }}>Medicine</th>
                      <th style={{ padding: '8px' }}>Scheduled</th>
                      <th style={{ padding: '8px' }}>Status</th>
                      <th style={{ padding: '8px' }}>Admin Time</th>
                      <th style={{ padding: '8px' }}>Caregiver</th>
                      <th style={{ padding: '8px' }}>Notes / Reasons</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careData.medication_administrations.map((adm) => {
                      const isTaken = adm.status === 'Taken';
                      const isMissed = adm.status === 'Missed';
                      const isRefused = adm.status === 'Refused';
                      return (
                        <tr key={adm.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '8px', color: 'var(--text-muted)' }}>{adm.dose_date}</td>
                          <td style={{ padding: '8px', fontWeight: 700, color: 'var(--text-main)' }}>{adm.medicine_name || 'Rx Item'}</td>
                          <td style={{ padding: '8px' }}>{adm.scheduled_time}</td>
                          <td style={{ padding: '8px' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              background: isTaken ? 'rgba(16, 185, 129, 0.15)' : isMissed ? 'rgba(239, 68, 68, 0.15)' : isRefused ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.08)',
                              color: isTaken ? '#34d399' : isMissed ? '#f87171' : isRefused ? '#fbbf24' : 'var(--text-muted)',
                            }}>
                              {adm.status}
                            </span>
                          </td>
                          <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>
                            {adm.actual_time ? new Date(adm.actual_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                          </td>
                          <td style={{ padding: '8px', color: 'var(--cyan-300)' }}>{adm.caregiver_name}</td>
                          <td style={{ padding: '8px', color: 'var(--text-muted)' }}>
                            {adm.reason_missed_or_refused ? `Reason: ${adm.reason_missed_or_refused}` : (adm.notes || '-')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: ACTIVITIES */}
      {/* ============================================================== */}
      {activeSubTab === 'activities' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Daily Activity Schedule & Participation History
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Track attendance for walks, yoga, music, and group games. Non-attendance reasons are permanently documented.
              </p>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '20px' }}>
            {careData.activities.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No activity records scheduled or logged for this resident.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '8px' }}>Date</th>
                      <th style={{ padding: '8px' }}>Time</th>
                      <th style={{ padding: '8px' }}>Activity</th>
                      <th style={{ padding: '8px' }}>Category</th>
                      <th style={{ padding: '8px' }}>Status</th>
                      <th style={{ padding: '8px' }}>Reason / Notes</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careData.activities.map((act) => {
                      const isAttended = act.status === 'Attended';
                      const isMissed = act.status === 'Did Not Attend';
                      const isCancelled = act.status === 'Cancelled';
                      return (
                        <tr key={act.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{act.activity_date}</td>
                          <td style={{ padding: '10px 8px' }}>{act.scheduled_time}</td>
                          <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--text-main)' }}>{act.activity_name}</td>
                          <td style={{ padding: '10px 8px', color: 'var(--cyan-400)' }}>{act.category}</td>
                          <td style={{ padding: '10px 8px' }}>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              background: isAttended ? 'rgba(16, 185, 129, 0.15)' : isMissed ? 'rgba(239, 68, 68, 0.15)' : isCancelled ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255,255,255,0.08)',
                              color: isAttended ? '#34d399' : isMissed ? '#f87171' : isCancelled ? '#fbbf24' : 'var(--text-muted)',
                            }}>
                              {act.status}
                            </span>
                          </td>
                          <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>
                            {act.reason_non_attendance ? `Reason: ${act.reason_non_attendance}` : (act.caregiver_observations || '-')}
                          </td>
                          <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                            <button
                              onClick={() => {
                                setSelectedActivity(act);
                                setActAttendanceForm({
                                  status: act.status !== 'Scheduled' ? act.status : 'Attended',
                                  reason_non_attendance: act.reason_non_attendance || '',
                                  caregiver_observations: act.caregiver_observations || ''
                                });
                                setAttendanceModalOpen(true);
                              }}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.74rem', padding: '4px 10px' }}
                            >
                              Update Status
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: SOCIAL WELLBEING */}
      {/* ============================================================== */}
      {activeSubTab === 'social' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
          {/* Quick Entry Form */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
              Log Social Interaction & Daily Wellbeing
            </h4>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Respects individual preferences for solitude without bias. Do not assume solitude equals illness or loneliness.
            </p>

            <form onSubmit={handleSaveSocialAndWellbeing} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={socialForm.participated_group_activities}
                    onChange={(e) => setSocialForm(p => ({ ...p, participated_group_activities: e.target.checked }))}
                  />
                  Group Activities
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={socialForm.talked_with_peers}
                    onChange={(e) => setSocialForm(p => ({ ...p, talked_with_peers: e.target.checked }))}
                  />
                  Talked with Peers
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={socialForm.family_or_visitor_interaction}
                    onChange={(e) => setSocialForm(p => ({ ...p, family_or_visitor_interaction: e.target.checked }))}
                  />
                  Family / Visitors
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={socialForm.spent_time_alone}
                    onChange={(e) => setSocialForm(p => ({ ...p, spent_time_alone: e.target.checked }))}
                  />
                  Spent Time Alone
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={socialForm.preferred_individual_activities}
                    onChange={(e) => setSocialForm(p => ({ ...p, preferred_individual_activities: e.target.checked }))}
                  />
                  Prefers Quiet/Solitude
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#fbbf24', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={socialForm.requested_companionship}
                    onChange={(e) => setSocialForm(p => ({ ...p, requested_companionship: e.target.checked }))}
                  />
                  Requested Companionship
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Mood</label>
                  <select
                    value={socialForm.mood}
                    onChange={(e) => setSocialForm(p => ({ ...p, mood: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}
                  >
                    <option value="Happy">Happy</option>
                    <option value="Normal">Normal</option>
                    <option value="Sad">Sad</option>
                    <option value="Anxious">Anxious</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Appetite</label>
                  <select
                    value={socialForm.appetite}
                    onChange={(e) => setSocialForm(p => ({ ...p, appetite: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}
                  >
                    <option value="Good">Good</option>
                    <option value="Average">Average</option>
                    <option value="Poor">Poor</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Caregiver Observations</label>
                <textarea
                  rows={2}
                  value={socialForm.caregiver_observations}
                  onChange={(e) => setSocialForm(p => ({ ...p, caregiver_observations: e.target.value }))}
                  placeholder="e.g. Read morning newspaper in courtyard. Pleasant mood."
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary"
                style={{ padding: '8px 16px', fontSize: '0.82rem', justifyContent: 'center' }}
              >
                <Check size={14} />
                <span>Save Observation to Database</span>
              </button>
            </form>
          </div>

          {/* Recent Social & Wellbeing Records */}
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              Recent Wellbeing & Preference History
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '420px', overflowY: 'auto' }}>
              {careData.social_records.map((s) => (
                <div key={s.id} style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <span>{s.log_date}</span>
                    <span style={{ color: 'var(--cyan-400)' }}>{s.recorded_by_name}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                    {s.participated_group_activities && <span className="badge badge-normal" style={{ fontSize: '0.68rem' }}>Group Activities</span>}
                    {s.talked_with_peers && <span className="badge badge-normal" style={{ fontSize: '0.68rem' }}>Peer Talks</span>}
                    {s.spent_time_alone && <span style={{ padding: '2px 6px', borderRadius: '4px', background: 'rgba(14,165,233,0.1)', color: 'var(--cyan-300)', fontSize: '0.68rem' }}>Quiet Time</span>}
                    {s.preferred_individual_activities && <span style={{ padding: '2px 6px', borderRadius: '4px', background: 'rgba(168,85,247,0.1)', color: '#d8b4fe', fontSize: '0.68rem' }}>Solitude Preference</span>}
                    {s.requested_companionship && <span style={{ padding: '2px 6px', borderRadius: '4px', background: 'rgba(245,158,11,0.1)', color: '#fbbf24', fontSize: '0.68rem' }}>Companionship Requested</span>}
                  </div>
                  {s.caregiver_observations && (
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '6px', margin: 0 }}>
                      "{s.caregiver_observations}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: CARE HISTORY */}
      {/* ============================================================== */}
      {activeSubTab === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Comprehensive Care History & Clinical Notes
              </h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Timeline combining attending doctor consultation orders and caregiver daily nursing updates.
              </p>
            </div>
            <button
              onClick={() => setCareUpdateModalOpen(true)}
              className="btn btn-primary btn-sm"
              style={{ gap: '6px' }}
            >
              <Plus size={14} />
              <span>Log Caregiver Update</span>
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            {/* Doctor Clinical Notes */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Stethoscope size={18} color="var(--emerald-400)" />
                <h5 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Doctor Consultations & Orders ({careData.doctor_notes.length})
                </h5>
              </div>

              {careData.doctor_notes.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No doctor consultation notes logged yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {careData.doctor_notes.map((n) => (
                    <div key={n.id} style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'rgba(16, 185, 129, 0.04)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <span style={{ color: 'var(--emerald-400)', fontWeight: 700 }}>{n.doctor_name}</span>
                        <span>{new Date(n.visit_date).toLocaleDateString()}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', marginTop: '4px', fontWeight: 600 }}>
                        {n.diagnosis_notes}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        <strong>Orders:</strong> {n.care_recommendations}
                      </div>
                      {n.medication_updates && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--cyan-300)', marginTop: '4px' }}>
                          Rx: {n.medication_updates}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Caregiver Updates */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <ShieldCheck size={18} color="var(--cyan-400)" />
                <h5 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Caregiver Daily Updates ({careData.caregiver_updates.length})
                </h5>
              </div>

              {careData.caregiver_updates.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No caregiver daily updates logged yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {careData.caregiver_updates.map((u) => (
                    <div key={u.id} style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'rgba(14, 165, 233, 0.04)', border: '1px solid rgba(14, 165, 233, 0.2)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <span style={{ color: 'var(--cyan-400)', fontWeight: 700 }}>{u.title}</span>
                        <span>{new Date(u.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
                        {u.notes}
                      </p>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                        By: {u.caregiver_name} • Type: {u.update_type}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 7: ALERTS */}
      {/* ============================================================== */}
      {activeSubTab === 'alerts' && (
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <Bell size={18} color="var(--rose-400)" />
            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Alerts & Critical Vitals Notices ({careData.alerts.length})
            </h4>
          </div>

          {careData.alerts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No active or historical alerts for this resident.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {careData.alerts.map((a) => {
                const isCrit = a.severity === 'CRITICAL';
                return (
                  <div key={a.id} style={{
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-sm)',
                    background: isCrit ? 'rgba(239, 68, 68, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                    border: isCrit ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: isCrit ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                          color: isCrit ? '#f87171' : '#fbbf24'
                        }}>
                          {a.severity}
                        </span>
                        <strong style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>{a.alert_type}</strong>
                      </div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                        {a.message}
                      </p>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Timestamp: {new Date(a.timestamp).toLocaleString()} • {a.is_resolved ? 'Resolved' : 'Active'}
                      </div>
                    </div>

                    {!a.is_resolved && (
                      <span className="badge badge-normal" style={{ fontSize: '0.72rem' }}>Pending Action</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: REGISTER NEW RESIDENT (ADMISSION) */}
      {/* ============================================================== */}
      {registerModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '720px', maxHeight: '90vh', overflowY: 'auto', padding: '28px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <UserPlus size={20} color="var(--cyan-400)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>Register New Elderly Resident</h3>
              </div>
              <button onClick={() => setRegisterModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {errorMsg && <div style={{ padding: '10px 14px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', fontSize: '0.84rem', marginBottom: '12px' }}>{errorMsg}</div>}
            {successMsg && <div style={{ padding: '10px 14px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', fontSize: '0.84rem', marginBottom: '12px' }}>{successMsg}</div>}

            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Full Legal Name *</label>
                  <input type="text" name="full_name" required value={formData.full_name} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Age *</label>
                  <input type="number" name="age" required min="50" max="120" value={formData.age} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Gender</label>
                  <select name="gender" value={formData.gender} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Room Number *</label>
                  <input type="text" name="room_no" required value={formData.room_no} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Blood Group</label>
                  <select name="blood_group" value={formData.blood_group} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Photo URL</label>
                  <input type="url" name="photo_url" value={formData.photo_url} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Emergency Contact Name *</label>
                  <input type="text" name="emergency_contact_name" required value={formData.emergency_contact_name} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Emergency Phone *</label>
                  <input type="tel" name="emergency_contact_phone" required value={formData.emergency_contact_phone} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Doctor Name</label>
                  <input type="text" name="doctor_name" value={formData.doctor_name} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Doctor Phone</label>
                  <input type="tel" name="doctor_phone" value={formData.doctor_phone} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Medical Conditions</label>
                <input type="text" name="medical_conditions" value={formData.medical_conditions} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setRegisterModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Saving...' : 'Register Resident'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: EDIT RESIDENT */}
      {/* ============================================================== */}
      {editModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '720px', maxHeight: '90vh', overflowY: 'auto', padding: '28px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Edit3 size={20} color="var(--cyan-400)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>Edit Resident Profile</h3>
              </div>
              <button onClick={() => setEditModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>

            {errorMsg && <div style={{ padding: '10px 14px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', fontSize: '0.84rem', marginBottom: '12px' }}>{errorMsg}</div>}
            {successMsg && <div style={{ padding: '10px 14px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#6ee7b7', fontSize: '0.84rem', marginBottom: '12px' }}>{successMsg}</div>}

            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Full Name</label>
                  <input type="text" name="full_name" required value={formData.full_name} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Age</label>
                  <input type="number" name="age" required min="50" max="120" value={formData.age} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Gender</label>
                  <select name="gender" value={formData.gender} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Room Number</label>
                  <input type="text" name="room_no" required value={formData.room_no} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Blood Group</label>
                  <input type="text" name="blood_group" value={formData.blood_group} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Emergency Contact Name</label>
                  <input type="text" name="emergency_contact_name" required value={formData.emergency_contact_name} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Emergency Phone</label>
                  <input type="tel" name="emergency_contact_phone" required value={formData.emergency_contact_phone} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Medical Conditions</label>
                <input type="text" name="medical_conditions" value={formData.medical_conditions} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Care Notes / Protocol</label>
                <textarea rows={2} name="care_notes" value={formData.care_notes} onChange={handleChange} className="form-input" style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setEditModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Updating...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: DISCHARGE RESIDENT */}
      {/* ============================================================== */}
      {dischargeModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '480px', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', color: '#f87171' }}>
              <AlertTriangle size={24} />
              <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Confirm Resident Discharge</h4>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Are you sure you want to discharge <strong>{r?.full_name}</strong> (Room {r?.room_no})? This will archive their wearable node association and close their active stay.
            </p>
            {errorMsg && <div style={{ padding: '8px', color: '#fca5a5', fontSize: '0.82rem' }}>{errorMsg}</div>}
            {successMsg && <div style={{ padding: '8px', color: '#6ee7b7', fontSize: '0.82rem' }}>{successMsg}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
              <button onClick={() => setDischargeModalOpen(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleDischargeConfirm} disabled={submitting} className="btn btn-danger">
                {submitting ? 'Discharging...' : 'Confirm Discharge'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: MARK MEDICATION DOSE */}
      {/* ============================================================== */}
      {doseModalOpen && selectedSchedule && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Pill size={18} color="var(--cyan-400)" />
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Record Dose: {selectedSchedule.medicine_name} ({selectedSchedule.dosage})
                </h4>
              </div>
              <button onClick={() => setDoseModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleRecordDose} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Administration Status</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {['Taken', 'Missed', 'Refused', 'Pending'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDoseForm(p => ({ ...p, status: st }))}
                      style={{
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: doseForm.status === st ? '1px solid var(--cyan-400)' : '1px solid var(--border-subtle)',
                        background: doseForm.status === st ? 'rgba(14, 165, 233, 0.2)' : 'rgba(255,255,255,0.03)',
                        color: doseForm.status === st ? 'var(--cyan-300)' : 'var(--text-secondary)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {doseForm.status !== 'Taken' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Reason for {doseForm.status} *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Resident asleep, nauseous, or declined dose"
                    value={doseForm.reason_missed_or_refused}
                    onChange={(e) => setDoseForm(p => ({ ...p, reason_missed_or_refused: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Caregiver Observation / Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Administered with applesauce"
                  value={doseForm.notes}
                  onChange={(e) => setDoseForm(p => ({ ...p, notes: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setDoseModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Saving...' : 'Record Dose'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 5: UPDATE ACTIVITY ATTENDANCE */}
      {/* ============================================================== */}
      {attendanceModalOpen && selectedActivity && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={18} color="var(--cyan-400)" />
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Attendance: {selectedActivity.activity_name}
                </h4>
              </div>
              <button onClick={() => setAttendanceModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleUpdateAttendance} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Attendance Status</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {['Attended', 'Did Not Attend', 'Cancelled'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setActAttendanceForm(p => ({ ...p, status: st }))}
                      style={{
                        padding: '8px 4px',
                        borderRadius: '6px',
                        border: actAttendanceForm.status === st ? '1px solid var(--cyan-400)' : '1px solid var(--border-subtle)',
                        background: actAttendanceForm.status === st ? 'rgba(14, 165, 233, 0.2)' : 'rgba(255,255,255,0.03)',
                        color: actAttendanceForm.status === st ? 'var(--cyan-300)' : 'var(--text-secondary)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {actAttendanceForm.status === 'Did Not Attend' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Reason for Non-Attendance *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Resting in room, preferred library reading"
                    value={actAttendanceForm.reason_non_attendance}
                    onChange={(e) => setActAttendanceForm(p => ({ ...p, reason_non_attendance: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Caregiver Observations</label>
                <input
                  type="text"
                  placeholder="e.g. Good participation, walked with steady gait"
                  value={actAttendanceForm.caregiver_observations}
                  onChange={(e) => setActAttendanceForm(p => ({ ...p, caregiver_observations: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setAttendanceModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Saving...' : 'Update Attendance'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 6: LOG CAREGIVER DAILY UPDATE */}
      {/* ============================================================== */}
      {careUpdateModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="var(--cyan-400)" />
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Log Caregiver Daily Update for {r?.full_name}
                </h4>
              </div>
              <button onClick={() => setCareUpdateModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handlePostCaregiverUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Update Type</label>
                <select
                  value={careUpdateForm.update_type}
                  onChange={(e) => setCareUpdateForm(p => ({ ...p, update_type: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}
                >
                  <option value="WELLNESS">Wellness Check</option>
                  <option value="MEDICATION">Medication Administration</option>
                  <option value="MEAL">Meal & Hydration</option>
                  <option value="ACTIVITY">Physical Activity</option>
                  <option value="INCIDENT">Incident / Safety Check</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Headline / Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Garden Walk & Hydration Check"
                  value={careUpdateForm.title}
                  onChange={(e) => setCareUpdateForm(p => ({ ...p, title: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Caregiver Observations & Notes *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detail vitals, mobility observations, or mood..."
                  value={careUpdateForm.notes}
                  onChange={(e) => setCareUpdateForm(p => ({ ...p, notes: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setCareUpdateModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Posting...' : 'Save Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}