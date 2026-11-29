import React, { useState, useEffect } from 'react';
import { 
  Heart, Activity, Thermometer, ShieldCheck, AlertTriangle, 
  Calendar, Pill, Stethoscope, User, RefreshCw, FileText, Bell, Clock, Lock
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import VitalsChart from '../components/VitalsChart';
import api from '../services/api';

export default function FamilyPortalPage({ currentUser }) {
  const [linkedResidents, setLinkedResidents] = useState([]);
  const [selectedResident, setSelectedResident] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [historyData, setHistoryData] = useState([]);
  const [historyDays, setHistoryDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 1. Fetch Residents explicitly linked to this family member
  const loadLinkedResidents = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getFamilyResidents();
      setLinkedResidents(res || []);
      if (res && res.length > 0) {
        setSelectedResident(res[0]);
      } else {
        setSelectedResident(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load authorized family resident links.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLinkedResidents();
  }, [currentUser]);

  // 2. Fetch Dashboard & History for Selected Resident
  const loadResidentData = async (residentId) => {
    if (!residentId) return;
    try {
      const [dash, hist] = await Promise.all([
        api.getFamilyDashboard(residentId),
        api.getFamilyHistory(residentId, historyDays),
      ]);
      setDashboardData(dash);
      setHistoryData(hist?.readings || []);
    } catch (err) {
      console.error('Error fetching family dashboard:', err);
      setError(err.message || 'Error retrieving resident health data.');
    }
  };

  useEffect(() => {
    if (selectedResident?.id) {
      loadResidentData(selectedResident.id);
      const interval = setInterval(() => {
        loadResidentData(selectedResident.id);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedResident?.id, historyDays]);

  const latestTelemetry = dashboardData?.latest_telemetry;
  const recentAlerts = dashboardData?.recent_alerts || [];
  const doctorNotes = dashboardData?.doctor_notes || [];
  const caregiverUpdates = dashboardData?.caregiver_updates || [];
  const reports = dashboardData?.reports || [];
  const activities = dashboardData?.activities || [];
  const medications = dashboardData?.medications || [];
  const socialInteractions = dashboardData?.social_interactions || [];
  const dailyWellbeing = dashboardData?.daily_wellbeing || [];

  const hr = latestTelemetry?.heart_rate ?? selectedResident?.baseline_hr ?? 72;
  const spo2 = latestTelemetry?.spo2 ?? selectedResident?.baseline_spo2 ?? 98;
  const temp = latestTelemetry?.temperature ?? selectedResident?.baseline_temp ?? 36.6;
  const posture = latestTelemetry?.posture_state ?? 'sitting';
  const fall = latestTelemetry?.fall_detected ?? false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '4px solid var(--cyan-400)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Family Member Health Portal
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(14, 165, 233, 0.15)',
              color: 'var(--cyan-400)',
              border: '1px solid rgba(14, 165, 233, 0.3)',
              textTransform: 'uppercase',
            }}>
              Authorized Family Access
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Welcome, <strong>{currentUser?.full_name || 'Family Member'}</strong>. Real-time updates and clinical summary for your loved ones.
          </p>
        </div>

        {/* Read-Only & Simulation Notice */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '6px 12px',
            borderRadius: '20px',
            background: 'rgba(234, 179, 8, 0.15)',
            border: '1px solid rgba(234, 179, 8, 0.3)',
            fontSize: '0.75rem',
            color: '#facc15',
            fontWeight: 700,
          }}>
            <Lock size={14} />
            <span>Read-Only Portal (Records Protected)</span>
          </div>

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
          padding: '14px 18px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          color: '#fca5a5',
          fontSize: '0.88rem',
        }}>
          {error}
        </div>
      )}

      {/* Linked Resident Selector */}
      {linkedResidents.length > 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Viewing Loved One:
          </span>
          {linkedResidents.map((res) => {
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
                  border: isSelected ? '2px solid var(--cyan-400)' : '1px solid var(--border-subtle)',
                  background: isSelected ? 'rgba(14, 165, 233, 0.15)' : 'rgba(30, 41, 59, 0.5)',
                  cursor: 'pointer',
                  transition: 'var(--transition-smooth)',
                }}
              >
                <img
                  src={res.photo_url || 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100'}
                  alt={res.full_name}
                  style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {res.full_name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Room {res.room_no} • Age {res.age}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center' }}>
          <User size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px auto' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
            No Elderly Residents Linked to this Account
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '500px', margin: '8px auto 0 auto' }}>
            Your account is verified as a Family Member, but an Administrator has not yet linked you to a resident profile. Please contact facility administration to link your family profile.
          </p>
        </div>
      )}

      {selectedResident && (
        <>
          {/* Vitals Telemetry Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
            <MetricCard
              title="Heart Rate (MAX30102)"
              value={`${Math.round(hr)} bpm`}
              subtitle={`Normal baseline: ${selectedResident.baseline_hr} bpm`}
              status={hr > 105 || hr < 55 ? 'warning' : 'normal'}
              icon={Heart}
              iconColor="#ef4444"
            />
            <MetricCard
              title="Blood Oxygen (SpO2)"
              value={`${spo2.toFixed(1)}%`}
              subtitle={`Baseline: ${selectedResident.baseline_spo2}%`}
              status={spo2 < 93 ? 'critical' : spo2 < 95 ? 'warning' : 'normal'}
              icon={Activity}
              iconColor="#06b6d4"
            />
            <MetricCard
              title="Body Temperature"
              value={`${temp.toFixed(1)}°C`}
              subtitle={`Baseline: ${selectedResident.baseline_temp}°C`}
              status={temp > 37.8 || temp < 35.8 ? 'warning' : 'normal'}
              icon={Thermometer}
              iconColor="#f59e0b"
            />
            <MetricCard
              title="Activity & Kinematics"
              value={posture.toUpperCase()}
              subtitle={fall ? 'FALL ALERT DETECTED' : 'Safe Postural State'}
              status={fall ? 'critical' : 'normal'}
              icon={ShieldCheck}
              iconColor={fall ? '#ef4444' : '#10b981'}
            />
          </div>

          {/* Historical Telemetry Trend Chart */}
          <div className="glass-panel" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Continuous Health Telemetry History
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Multi-day recorded sensor trends from MAX30102 & Temperature probe
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {[1, 3, 7].map((days) => (
                  <button
                    key={days}
                    onClick={() => setHistoryDays(days)}
                    className="btn btn-secondary btn-sm"
                    style={{
                      background: historyDays === days ? 'var(--cyan-500)' : undefined,
                      color: historyDays === days ? '#fff' : undefined,
                      fontWeight: historyDays === days ? 700 : 500,
                    }}
                  >
                    {days === 1 ? 'Last 24 Hours' : `${days} Days`}
                  </button>
                ))}
              </div>
            </div>

            <VitalsChart 
              data={historyData.map(r => ({
                timestamp: r.timestamp,
                heart_rate: r.heart_rate,
                spo2: r.spo2,
                temperature: r.temperature,
              }))}
              height={260}
            />
          </div>

          {/* 3-Column Section: Caregiver Updates, Doctor Notes, and Important Alerts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            {/* 1. Caregiver Daily Updates */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Clock size={20} color="var(--cyan-400)" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Caregiver Daily Routine & Updates
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {caregiverUpdates.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No daily notes logged today yet.
                  </p>
                ) : (
                  caregiverUpdates.slice(0, 4).map((up) => (
                    <div
                      key={up.id}
                      style={{
                        padding: '12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          color: '#34d399',
                        }}>
                          {up.update_type}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {new Date(up.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
                        {up.title}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        {up.notes}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                        Logged by: {up.caregiver_name}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 2. Doctor Notes & Medication Updates */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Stethoscope size={20} color="#a855f7" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Doctor Consultations & Meds
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {doctorNotes.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No doctor consultation records logged.
                  </p>
                ) : (
                  doctorNotes.slice(0, 3).map((dn) => (
                    <div
                      key={dn.id}
                      style={{
                        padding: '12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(168, 85, 247, 0.05)',
                        border: '1px solid rgba(168, 85, 247, 0.2)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#d8b4fe' }}>
                          {dn.doctor_name}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {new Date(dn.visit_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-main)', marginBottom: '6px' }}>
                        <strong>Findings:</strong> {dn.diagnosis_notes}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                        <strong>Recommendations:</strong> {dn.care_recommendations}
                      </div>
                      {dn.medication_updates && (
                        <div style={{
                          padding: '6px 8px',
                          borderRadius: '4px',
                          background: 'rgba(56, 189, 248, 0.1)',
                          border: '1px solid rgba(56, 189, 248, 0.2)',
                          fontSize: '0.75rem',
                          color: 'var(--cyan-300)',
                        }}>
                          <Pill size={12} style={{ display: 'inline', marginRight: '4px' }} />
                          {dn.medication_updates}
                        </div>
                      )}
                      {dn.follow_up_date && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                          Follow-up: {dn.follow_up_date}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Important Health Alerts & Notices */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Bell size={20} color="#f59e0b" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Recent Notifications & Alerts
                </h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {recentAlerts.length === 0 ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No recent alerts. Telemetry is within normal baseline.
                  </p>
                ) : (
                  recentAlerts.slice(0, 4).map((a) => {
                    const isCrit = a.category === 'CRITICAL_FALL' || a.category === 'VITAL_ANOMALY';
                    return (
                      <div
                        key={a.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          background: isCrit ? 'rgba(239, 68, 68, 0.1)' : 'rgba(234, 179, 8, 0.08)',
                          border: `1px solid ${isCrit ? 'rgba(239, 68, 68, 0.3)' : 'rgba(234, 179, 8, 0.25)'}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: isCrit ? '#f87171' : '#facc15',
                          }}>
                            {a.title}
                          </span>
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                            {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {a.message}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: a.is_resolved ? '#34d399' : '#f87171', marginTop: '4px' }}>
                          Status: {a.is_resolved ? 'Resolved by Medical Staff' : 'Caregiver In Progress'}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* New Comprehensive Care & Wellbeing Section for Family */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            {/* 1. Daily Activity Participation */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Calendar size={18} color="var(--cyan-400)" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Daily Activity Participation
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activities.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No activities logged for this period.</p>
                ) : (
                  activities.slice(0, 4).map((act) => (
                    <div key={act.id} style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {act.activity_name}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: act.status === 'Attended' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: act.status === 'Attended' ? '#34d399' : '#f87171'
                        }}>
                          {act.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {act.activity_date} at {act.scheduled_time} • {act.category}
                      </div>
                      {act.reason_non_attendance && (
                        <div style={{ fontSize: '0.74rem', color: '#fca5a5' }}>
                          Reason: {act.reason_non_attendance}
                        </div>
                      )}
                      {act.caregiver_observations && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          Note: {act.caregiver_observations}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 2. Medication Administration Updates */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Pill size={18} color="#06b6d4" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Medication Administration Updates
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {medications.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No medication logs available.</p>
                ) : (
                  medications.slice(0, 4).map((med) => (
                    <div key={med.id} style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {med.medicine_name} {med.dosage}
                        </span>
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          background: med.status === 'Taken' ? 'rgba(16, 185, 129, 0.15)' : med.status === 'Pending' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: med.status === 'Taken' ? '#34d399' : med.status === 'Pending' ? '#facc15' : '#f87171'
                        }}>
                          {med.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Scheduled: {med.scheduled_time} on {med.dose_date}
                      </div>
                      {med.reason_missed_or_refused && (
                        <div style={{ fontSize: '0.74rem', color: '#fca5a5' }}>
                          Reason: {med.reason_missed_or_refused}
                        </div>
                      )}
                      {med.notes && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                          Nurse Note: {med.notes}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Social & Wellbeing Updates */}
            <div className="glass-panel" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Heart size={18} color="#ec4899" />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Social Wellbeing & Daily Mood
                </h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {dailyWellbeing.length === 0 && socialInteractions.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No wellbeing records logged yet.</p>
                ) : (
                  <>
                    {dailyWellbeing.slice(0, 2).map((wb) => (
                      <div key={wb.id} style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(236, 72, 153, 0.05)',
                        border: '1px solid rgba(236, 72, 153, 0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f472b6' }}>
                            Daily Mood: {wb.mood} • Appetite: {wb.appetite}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {wb.record_date}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                          Status: {wb.general_wellbeing}
                        </div>
                        {wb.additional_notes && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {wb.additional_notes}
                          </div>
                        )}
                      </div>
                    ))}

                    {socialInteractions.slice(0, 2).map((soc) => (
                      <div key={soc.id} style={{
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(14, 165, 233, 0.05)',
                        border: '1px solid rgba(14, 165, 233, 0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--cyan-300)' }}>
                          Social Preferences & Solitary Time
                        </div>
                        {soc.resident_preferences && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                            {soc.resident_preferences}
                          </div>
                        )}
                        {soc.caregiver_observations && (
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            Staff Note: {soc.caregiver_observations}
                          </div>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}