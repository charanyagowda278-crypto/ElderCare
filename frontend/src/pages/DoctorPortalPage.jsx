import React, { useState, useEffect } from 'react';
import { 
  Stethoscope, BrainCircuit, Heart, Activity, Thermometer, 
  ShieldAlert, CheckCircle2, FileText, Pill, PlusCircle, AlertCircle, RefreshCw, Send, Lock
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import VitalsChart from '../components/VitalsChart';
import api from '../services/api';

export default function DoctorPortalPage({ currentUser }) {
  const [assignedResidents, setAssignedResidents] = useState([]);
  const [selectedResident, setSelectedResident] = useState(null);
  const [clinicalSummary, setClinicalSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states for adding consultation note
  const [diagnosisNotes, setDiagnosisNotes] = useState('');
  const [careRecommendations, setCareRecommendations] = useState('');
  const [medicationUpdates, setMedicationUpdates] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  // Form states for reviewing an alert
  const [reviewingAlertId, setReviewingAlertId] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // 1. Fetch Assigned Residents
  const loadDoctorResidents = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDoctorResidents();
      setAssignedResidents(res || []);
      if (res && res.length > 0) {
        setSelectedResident(res[0]);
      } else {
        setSelectedResident(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load doctor assigned patient caseload.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctorResidents();
  }, [currentUser]);

  // 2. Fetch Clinical Summary for Selected Resident
  const loadClinicalSummary = async (residentId) => {
    if (!residentId) return;
    try {
      const summary = await api.getDoctorClinicalSummary(residentId);
      setClinicalSummary(summary);
    } catch (err) {
      console.error('Error fetching clinical summary:', err);
      setError(err.message || 'Error retrieving patient clinical summary.');
    }
  };

  useEffect(() => {
    if (selectedResident?.id) {
      loadClinicalSummary(selectedResident.id);
      const interval = setInterval(() => {
        loadClinicalSummary(selectedResident.id);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedResident?.id]);

  // Handle Note Submission
  const handleAddConsultationNote = async (e) => {
    e.preventDefault();
    if (!selectedResident || !diagnosisNotes.trim() || !careRecommendations.trim()) {
      setError('Please provide diagnosis findings and care recommendations.');
      return;
    }

    setSubmittingNote(true);
    setError('');
    setSuccessMsg('');

    try {
      await api.addDoctorNote(selectedResident.id, {
        diagnosis_notes: diagnosisNotes,
        care_recommendations: careRecommendations,
        medication_updates: medicationUpdates,
        follow_up_date: followUpDate || 'In 2 weeks'
      });

      setSuccessMsg('Consultation note and care orders saved to patient chart.');
      setDiagnosisNotes('');
      setCareRecommendations('');
      setMedicationUpdates('');
      setFollowUpDate('');
      loadClinicalSummary(selectedResident.id);
    } catch (err) {
      setError(err.message || 'Failed to submit consultation note.');
    } finally {
      setSubmittingNote(false);
    }
  };

  // Handle Clinical Alert Review
  const handleClinicalReview = async (alertId) => {
    if (!alertId || !reviewNotes.trim()) {
      setError('Please enter clinical evaluation notes for this alert.');
      return;
    }

    setSubmittingReview(true);
    try {
      await api.reviewAlertClinically(alertId, {
        clinical_notes: reviewNotes,
        action_taken: 'Evaluated by Physician; treatment adjusted'
      });
      setSuccessMsg('Alert successfully reviewed and signed off by physician.');
      setReviewingAlertId(null);
      setReviewNotes('');
      loadClinicalSummary(selectedResident.id);
    } catch (err) {
      setError(err.message || 'Failed to submit clinical review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const patient = clinicalSummary?.patient;
  const latestTelemetry = clinicalSummary?.latest_telemetry;
  const mlAssessment = clinicalSummary?.ml_risk_assessment;
  const recentAlerts = clinicalSummary?.recent_alerts || [];
  const consultationHistory = clinicalSummary?.consultation_history || [];
  const recentTelemetryStream = clinicalSummary?.recent_telemetry_stream || [];
  const medicationHistory = clinicalSummary?.medication_history || [];
  const medicationSchedules = clinicalSummary?.medication_schedules || [];
  const activityHistory = clinicalSummary?.activity_history || [];
  const socialHistory = clinicalSummary?.social_history || [];
  const wellbeingHistory = clinicalSummary?.wellbeing_history || [];
  const wellbeingNotices = clinicalSummary?.wellbeing_notices || [];

  const hr = latestTelemetry?.heart_rate ?? patient?.baseline_hr ?? 72;
  const spo2 = latestTelemetry?.spo2 ?? patient?.baseline_spo2 ?? 98;
  const temp = latestTelemetry?.temperature ?? patient?.baseline_temp ?? 36.6;
  const posture = latestTelemetry?.posture_state ?? 'sitting';
  const fall = latestTelemetry?.fall_detected ?? false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Doctor Header Banner */}
      <div className="glass-panel" style={{
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '4px solid #a855f7',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Physician & Geriatrician Clinical Portal
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(168, 85, 247, 0.15)',
              color: '#d8b4fe',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              textTransform: 'uppercase',
            }}>
              Clinical Authorization Tier
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Attending Physician: <strong>{currentUser?.full_name || 'Dr. William Mitchell, MD'}</strong>. Full EHR, ML Diagnostic Predictions & Treatment Management.
          </p>
        </div>

        {/* Telemetry Status Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '20px',
            background: 'rgba(56, 189, 248, 0.12)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            fontSize: '0.75rem',
            color: 'var(--cyan-400)',
            fontWeight: 700,
          }}>
            <RefreshCw size={14} className="pulse" />
            <span>SIMULATED SENSOR DATA</span>
          </div>
        </div>
      </div>

      {error && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          color: '#fca5a5',
          fontSize: '0.85rem',
        }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          color: '#6ee7b7',
          fontSize: '0.85rem',
        }}>
          {successMsg}
        </div>
      )}

      {/* Assigned Patient Caseload Bar */}
      {assignedResidents.length > 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Assigned Patient Caseload:
          </span>
          {assignedResidents.map((res) => {
            const isSelected = selectedResident?.id === res.id;
            return (
              <button
                key={res.id}
                onClick={() => setSelectedResident(res)}
                className="glass-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 18px',
                  borderRadius: 'var(--radius-md)',
                  border: isSelected ? '2px solid #a855f7' : '1px solid var(--border-subtle)',
                  background: isSelected ? 'rgba(168, 85, 247, 0.15)' : 'rgba(30, 41, 59, 0.5)',
                  cursor: 'pointer',
                  transition: 'var(--transition-smooth)',
                }}
              >
                <img
                  src={res.photo_url || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100'}
                  alt={res.full_name}
                  style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {res.full_name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Room {res.room_no} • {res.blood_group || 'O+'} • {res.medical_conditions?.split(',')[0]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center' }}>
          <Stethoscope size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px auto' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
            No Assigned Elderly Patients
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '500px', margin: '8px auto 0 auto' }}>
            No resident caseload has been assigned to your doctor account yet. An administrator can assign residents to your clinical profile.
          </p>
        </div>
      )}

      {selectedResident && (
        <>
          {/* Patient Overview & Diagnosed Conditions */}
          <div className="glass-panel" style={{ padding: '20px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Patient: {selectedResident.full_name} ({selectedResident.age} y/o {selectedResident.gender})
                </h2>
                <div style={{ display: 'flex', gap: '16px', marginTop: '6px', fontSize: '0.85rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                  <span><strong>Room:</strong> {selectedResident.room_no}</span>
                  <span><strong>Blood Group:</strong> {selectedResident.blood_group}</span>
                  <span><strong>Emergency Contact:</strong> {selectedResident.emergency_contact_name} ({selectedResident.emergency_contact_phone})</span>
                </div>
              </div>
              <div style={{
                padding: '8px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                maxWidth: '450px',
              }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f87171', textTransform: 'uppercase' }}>
                  Diagnosed Chronic Conditions:
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-main)', marginTop: '2px' }}>
                  {selectedResident.medical_conditions || 'None documented'}
                </div>
              </div>
            </div>
          </div>

          {/* Vitals Telemetry */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
            <MetricCard
              title="Heart Rate (MAX30102)"
              value={`${Math.round(hr)} bpm`}
              subtitle={`Patient Baseline: ${selectedResident.baseline_hr} bpm`}
              status={hr > 105 || hr < 55 ? 'warning' : 'normal'}
              icon={Heart}
              iconColor="#ef4444"
            />
            <MetricCard
              title="Oxygen Saturation (SpO2)"
              value={`${spo2.toFixed(1)}%`}
              subtitle={`Patient Baseline: ${selectedResident.baseline_spo2}%`}
              status={spo2 < 93 ? 'critical' : spo2 < 95 ? 'warning' : 'normal'}
              icon={Activity}
              iconColor="#06b6d4"
            />
            <MetricCard
              title="Skin / Core Temperature"
              value={`${temp.toFixed(1)}°C`}
              subtitle={`Patient Baseline: ${selectedResident.baseline_temp}°C`}
              status={temp > 37.8 || temp < 35.8 ? 'warning' : 'normal'}
              icon={Thermometer}
              iconColor="#f59e0b"
            />
            <MetricCard
              title="Postural Kinematics"
              value={posture.toUpperCase()}
              subtitle={fall ? 'CRITICAL: FALL DETECTED' : 'Safe Posture'}
              status={fall ? 'critical' : 'normal'}
              icon={ShieldAlert}
              iconColor={fall ? '#ef4444' : '#10b981'}
            />
          </div>

          {/* ML Predictive Health Risk & Kinematics Anomaly Panel */}
          <div className="glass-panel" style={{
            padding: '22px',
            borderLeft: `4px solid ${mlAssessment?.is_anomaly ? '#ef4444' : '#10b981'}`,
            background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7), rgba(15, 23, 42, 0.9))',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <BrainCircuit size={24} color={mlAssessment?.is_anomaly ? '#ef4444' : '#34d399'} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Machine Learning Isolation Forest Clinical Decision Engine
                </h3>
              </div>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: '6px',
                background: mlAssessment?.is_anomaly ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: mlAssessment?.is_anomaly ? '#f87171' : '#34d399',
                border: `1px solid ${mlAssessment?.is_anomaly ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
              }}>
                {mlAssessment?.is_anomaly ? 'ANOMALY DETECTED (HIGH RISK)' : 'STABLE MULTIVARIATE BASELINE'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Overall Risk Score:
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: mlAssessment?.is_anomaly ? '#f87171' : '#34d399' }}>
                  {mlAssessment?.risk_score !== undefined ? `${(mlAssessment.risk_score * 100).toFixed(1)} / 100` : 'Calculating...'}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Derived from multidimensional vectors: HR deviation, SpO2 hypoxia index, thermal gradient, acceleration jerk variance.
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Clinical Risk Interpretation:
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.4 }}>
                  {mlAssessment?.risk_reasons || 'Patient telemetry exhibits stable physiological vectors aligned with age-matched cohort baseline.'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Recommended Clinical Action:
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--cyan-300)', marginTop: '4px', lineHeight: 1.4 }}>
                  {mlAssessment?.recommended_action || 'Maintain current observational schedule. Next telemetry review at scheduled rounds.'}
                </div>
              </div>
            </div>
          </div>

          {/* Vitals Telemetry Live Trend */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Real-Time Biosignal Stream (MAX30102 & MPU6050)
            </h3>
            <VitalsChart
              data={recentTelemetryStream.map(t => ({
                timestamp: t.timestamp,
                heart_rate: t.heart_rate,
                spo2: t.spo2,
                temperature: t.temperature,
              }))}
              height={220}
            />
          </div>

          {/* 2-Column Section: Doctor Note Entry Form & Pending Alert Clinical Review */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '20px' }}>
            {/* Form: Add Consultation Note & Care Recommendations */}
            <div className="glass-panel" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Stethoscope size={20} color="#a855f7" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Enter Consultation Note & Care Orders
                </h3>
              </div>

              <form onSubmit={handleAddConsultationNote} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Clinical Diagnosis & Observations *
                  </label>
                  <textarea
                    required
                    rows={3}
                    className="form-input"
                    value={diagnosisNotes}
                    onChange={(e) => setDiagnosisNotes(e.target.value)}
                    placeholder="e.g. Blood pressure within target. Mild evening sinus tachycardia observed..."
                    style={{ width: '100%', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Care Recommendations & Staff Directives *
                  </label>
                  <textarea
                    required
                    rows={2}
                    className="form-input"
                    value={careRecommendations}
                    onChange={(e) => setCareRecommendations(e.target.value)}
                    placeholder="e.g. Maintain low-sodium meal plan. Bed assist rails engaged 22:00-06:00..."
                    style={{ width: '100%', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Medication Adjustments
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={medicationUpdates}
                      onChange={(e) => setMedicationUpdates(e.target.value)}
                      placeholder="e.g. Lisinopril 10mg daily"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Follow-up Schedule
                    </label>
                    <input
                      type="text"
                      className="form-input"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      placeholder="e.g. In 2 weeks / Next Monday"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingNote}
                  className="btn btn-primary"
                  style={{ marginTop: '8px', background: '#a855f7', borderColor: '#9333ea' }}
                >
                  <Send size={16} />
                  <span>{submittingNote ? 'Recording Note...' : 'Save Consultation Note & Notify Family'}</span>
                </button>
              </form>
            </div>

            {/* Pending Clinical Alerts to Review */}
            <div className="glass-panel" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <AlertCircle size={20} color="#f59e0b" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Patient Alerts Requiring Clinical Review
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {recentAlerts.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No alerts pending review for this resident.
                  </p>
                ) : (
                  recentAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      style={{
                        padding: '14px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f87171' }}>
                          {alert.title}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {new Date(alert.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                        {alert.message}
                      </div>

                      {reviewingAlertId === alert.id ? (
                        <div style={{ marginTop: '8px' }}>
                          <textarea
                            rows={2}
                            className="form-input"
                            value={reviewNotes}
                            onChange={(e) => setReviewNotes(e.target.value)}
                            placeholder="Enter clinical assessment & resolution orders..."
                            style={{ width: '100%', marginBottom: '8px' }}
                          />
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => handleClinicalReview(alert.id)}
                              disabled={submittingReview}
                              className="btn btn-primary btn-sm"
                              style={{ background: '#10b981', borderColor: '#059669' }}
                            >
                              <CheckCircle2 size={14} />
                              <span>{submittingReview ? 'Signing...' : 'Sign Off & Resolve Alert'}</span>
                            </button>
                            <button
                              onClick={() => {
                                setReviewingAlertId(null);
                                setReviewNotes('');
                              }}
                              className="btn btn-secondary btn-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                          <span style={{ fontSize: '0.72rem', color: alert.is_resolved ? '#34d399' : '#f59e0b' }}>
                            Status: {alert.is_resolved ? 'Clinically Resolved' : 'Requires Review'}
                          </span>
                          {!alert.is_resolved && (
                            <button
                              onClick={() => {
                                setReviewingAlertId(alert.id);
                                setReviewNotes('Reviewed and verified. Patient vitals stabilized under supervision.');
                              }}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                            >
                              Review & Sign Off
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Past Consultation History */}
          <div className="glass-panel" style={{ padding: '22px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Historical Physician Consultation Log
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {consultationHistory.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  No historical consultation records found.
                </p>
              ) : (
                consultationHistory.map((note) => (
                  <div
                    key={note.id}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#d8b4fe' }}>
                        {note.doctor_name}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(note.visit_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                      <strong>Assessment:</strong> {note.diagnosis_notes}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <strong>Orders:</strong> {note.care_recommendations}
                    </div>
                    {note.medication_updates && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--cyan-300)' }}>
                        <strong>Rx Updates:</strong> {note.medication_updates}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Comprehensive Clinical Care, Medication & Social Wellbeing History */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            {/* 1. Medication History & Adherence */}
            <div className="glass-panel" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Pill size={18} color="#06b6d4" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Medication History & Administration Logs
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '350px', overflowY: 'auto' }}>
                {medicationHistory.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No administration history recorded.</p>
                ) : (
                  medicationHistory.map((m) => (
                    <div key={m.id} style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {m.medicine_name} {m.dosage}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: m.status === 'Taken' ? 'rgba(16, 185, 129, 0.15)' : m.status === 'Pending' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: m.status === 'Taken' ? '#34d399' : m.status === 'Pending' ? '#facc15' : '#f87171'
                        }}>
                          {m.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {m.dose_date} at {m.scheduled_time} • Staff: {m.caregiver_name || 'Nurse'}
                      </div>
                      {m.reason_missed_or_refused && (
                        <div style={{ fontSize: '0.74rem', color: '#fca5a5' }}>
                          Reason: {m.reason_missed_or_refused}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 2. Activity Participation History */}
            <div className="glass-panel" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Activity size={18} color="var(--cyan-400)" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Activity & Mobility Attendance
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '350px', overflowY: 'auto' }}>
                {activityHistory.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No activities logged.</p>
                ) : (
                  activityHistory.map((a) => (
                    <div key={a.id} style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {a.activity_name}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: a.status === 'Attended' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: a.status === 'Attended' ? '#34d399' : '#f87171'
                        }}>
                          {a.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {a.activity_date} at {a.scheduled_time} ({a.category})
                      </div>
                      {a.reason_non_attendance && (
                        <div style={{ fontSize: '0.74rem', color: '#fca5a5' }}>
                          Reason Missed: {a.reason_non_attendance}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Social Interaction, Mood & Wellbeing Notices */}
            <div className="glass-panel" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Heart size={18} color="#ec4899" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Social Trends & Care Observations
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '350px', overflowY: 'auto' }}>
                {wellbeingNotices.length > 0 && (
                  <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f87171' }}>
                      Notice: {wellbeingNotices[0].summary}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {wellbeingNotices[0].suggested_action}
                    </div>
                  </div>
                )}

                {wellbeingHistory.slice(0, 3).map((w) => (
                  <div key={w.id} style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.78rem'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-main)', fontWeight: 600 }}>
                      <span>{w.record_date}</span>
                      <span>Mood: {w.mood} • Appetite: {w.appetite}</span>
                    </div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {w.general_wellbeing} {w.additional_notes ? `(${w.additional_notes})` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}