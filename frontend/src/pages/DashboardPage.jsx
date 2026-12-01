import React, { useState, useEffect } from 'react';
import { 
  Heart, Activity, Thermometer, ShieldAlert, Cpu, 
  UserCheck, AlertTriangle, ArrowRight, Zap, RefreshCw,
  Pill, Calendar, CheckCircle2, Clock, Users, Bell,
  User, ChevronRight, ShieldCheck, FileText, Plus, X
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import VitalsChart from '../components/VitalsChart';
import api from '../services/api';

export default function DashboardPage({
  activeResident,
  latestTelemetry,
  liveStream = [],
  alerts = [],
  deviceStatus = 'CONNECTED',
  onNavigate,
  onOpenSimulator,
  onRefresh,
  residents = [],
  onSelectResident,
  currentUser,
}) {
  const [careSummary, setCareSummary] = useState(null);
  const [wellbeingNotices, setWellbeingNotices] = useState([]);
  const [recentCareUpdates, setRecentCareUpdates] = useState([]);
  const [careModalOpen, setCareModalOpen] = useState(false);
  const [careUpdateForm, setCareUpdateForm] = useState({
    resident_id: activeResident?.id || (residents[0]?.id || 1),
    update_type: 'WELLNESS',
    title: '',
    notes: '',
  });

  const loadCareData = async () => {
    try {
      const summary = await api.getCareWellbeingSummary();
      setCareSummary(summary);
      const notices = await api.getWellbeingNotifications(null, true);
      setWellbeingNotices(notices || []);
      if (activeResident?.id) {
        const hist = await api.getResidentCareHistory(activeResident.id);
        setRecentCareUpdates(hist?.caregiver_updates || []);
      }
    } catch (err) {
      console.warn('Care summary load:', err);
    }
  };

  useEffect(() => {
    loadCareData();
  }, [activeResident?.id]);

  const hr = latestTelemetry?.heart_rate ?? activeResident?.baseline_hr ?? 72;
  const spo2 = latestTelemetry?.spo2 ?? activeResident?.baseline_spo2 ?? 98;
  const temp = latestTelemetry?.temperature ?? activeResident?.baseline_temp ?? 36.6;
  const mag = latestTelemetry?.motion_magnitude ?? 1.0;
  const posture = latestTelemetry?.posture_state ?? 'sitting';
  const fall = latestTelemetry?.fall_detected ?? false;

  // Unresolved alerts
  const pendingAlerts = alerts.filter(a => !a.is_resolved).slice(0, 4);

  // Status computation
  const getHrStatus = () => {
    if (hr > 120 || hr < 50) return 'critical';
    if (hr > 100 || hr < 55) return 'warning';
    return 'normal';
  };

  const getSpo2Status = () => {
    if (spo2 < 90) return 'critical';
    if (spo2 < 94) return 'warning';
    return 'normal';
  };

  const getTempStatus = () => {
    if (temp >= 38.5 || temp <= 35.0) return 'critical';
    if (temp >= 37.8) return 'warning';
    return 'normal';
  };

  const getMotionStatus = () => {
    if (fall) return 'critical';
    if (mag > 2.0) return 'warning';
    return 'normal';
  };

  // Compile Residents Needing Caregiver Attention
  const attentionList = [];

  // 1. Possible fall or abnormal sensor alerts
  alerts.filter(a => !a.is_resolved).forEach(a => {
    const targetRes = residents.find(r => r.id === a.resident_id) || activeResident;
    const alertType = [a.alert_type, a.category, a.title]
      .filter(value => typeof value === 'string')
      .join(' ')
      .toUpperCase();
    const severity = a.severity || (a.category === 'HIGH_ATTENTION' ? 'CRITICAL' : 'ATTENTION');
    attentionList.push({
      id: `alert-${a.id}`,
      resident: targetRes,
      category: alertType.includes('FALL') ? 'POSSIBLE FALL EVENT' : 'ABNORMAL VITALS',
      severity,
      color: severity === 'CRITICAL' ? '#ef4444' : '#f59e0b',
      title: a.title,
      description: a.message,
      time: a.timestamp
    });
  });

  // 2. Wellbeing follow-ups from analysis
  if (careSummary?.residents_needing_followup) {
    careSummary.residents_needing_followup.forEach(item => {
      const targetRes = residents.find(r => r.id === item.resident_id);
      attentionList.push({
        id: `wb-${item.resident_id}`,
        resident: targetRes || { id: item.resident_id, full_name: item.resident_name, room_no: item.room_no },
        category: 'WELLBEING & APPETITE',
        severity: 'ATTENTION',
        color: '#a855f7',
        title: `Special Attention Flagged`,
        description: item.reason,
        time: new Date().toISOString()
      });
    });
  }

  // 3. Reduced activity participation
  if (careSummary?.residents_with_reduced_participation) {
    careSummary.residents_with_reduced_participation.forEach(item => {
      const targetRes = residents.find(r => r.id === item.resident_id);
      attentionList.push({
        id: `act-${item.resident_id}`,
        resident: targetRes || { id: item.resident_id, full_name: item.resident_name, room_no: item.room_no },
        category: 'REDUCED ACTIVITY PARTICIPATION',
        severity: 'ATTENTION',
        color: '#f97316',
        title: `Missed ${item.missed_count} Activities This Week`,
        description: item.note,
        time: new Date().toISOString()
      });
    });
  }

  // 4. Wellbeing notices
  wellbeingNotices.forEach(n => {
    const targetRes = residents.find(r => r.id === n.resident_id);
    attentionList.push({
      id: `notice-${n.id}`,
      resident: targetRes || { id: n.resident_id, full_name: n.resident_name, room_no: '-' },
      category: n.alert_type.replace(/_/g, ' '),
      severity: n.severity,
      color: '#38bdf8',
      title: n.summary,
      description: `${n.details} Suggestion: ${n.suggested_action}`,
      time: n.created_at
    });
  });

  const handlePostCareUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.addCaregiverDailyUpdate({
        resident_id: careUpdateForm.resident_id,
        caregiver_name: currentUser?.full_name || 'Nurse Sarah Jenkins, RN',
        update_type: careUpdateForm.update_type,
        title: careUpdateForm.title,
        notes: careUpdateForm.notes
      });
      alert('Caregiver update recorded successfully!');
      setCareModalOpen(false);
      setCareUpdateForm({
        resident_id: activeResident?.id || (residents[0]?.id || 1),
        update_type: 'WELLNESS',
        title: '',
        notes: '',
      });
      loadCareData();
    } catch (err) {
      alert(err.message || 'Failed to post care update');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Banner with Active Resident Info & Quick Actions */}
      <div className="glass-panel" style={{
        padding: '22px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        background: 'linear-gradient(135deg, rgba(26, 36, 61, 0.8), rgba(15, 23, 42, 0.95))',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <img
            src={activeResident?.photo_url || "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=150"}
            alt={activeResident?.full_name}
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--cyan-500)',
              boxShadow: '0 0 12px rgba(14, 165, 233, 0.3)',
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                {activeResident?.full_name || 'Arthur Pendelton'}
              </h2>
              <span className="badge badge-normal">
                Room {activeResident?.room_no || '204'}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Age: {activeResident?.age || 79} | Blood: {activeResident?.blood_group || 'A+'}
              </span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
              Primary Conditions: <strong style={{ color: 'var(--text-main)' }}>{activeResident?.medical_conditions || 'Hypertension, Arrhythmia risk'}</strong>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => setCareModalOpen(true)}
            className="btn btn-secondary btn-sm"
            style={{ gap: '6px' }}
          >
            <Plus size={14} />
            <span>Log Care Update</span>
          </button>
          <button
            onClick={onRefresh}
            className="btn btn-secondary btn-sm"
            title="Refresh Latest Telemetry"
          >
            <RefreshCw size={14} />
            <span>Sync</span>
          </button>
          <button
            onClick={onOpenSimulator}
            className="btn btn-primary btn-sm"
          >
            <Zap size={14} />
            <span>Simulate Sensor Event</span>
          </button>
        </div>
      </div>

      {/* Critical Fall Banner if Detected */}
      {fall && (
        <div style={{
          padding: '16px 20px',
          borderRadius: 'var(--radius-md)',
          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.25), rgba(185, 28, 28, 0.4))',
          border: '1px solid rgba(239, 68, 68, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          animation: 'pulse-danger 2s infinite ease-in-out',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <AlertTriangle size={28} color="#ef4444" />
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fca5a5' }}>
                POSSIBLE FALL EVENT DETECTED FOR {activeResident?.full_name}
              </div>
              <div style={{ fontSize: '0.84rem', color: '#f8fafc', opacity: 0.9 }}>
                Acceleration impact spike recorded: {mag.toFixed(2)}g with sudden horizontal posture. Please perform bedside check immediately.
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('alerts')}
            className="btn btn-danger btn-sm"
          >
            View Alert Protocol
          </button>
        </div>
      )}

      {/* 4 Primary Metric Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '16px',
      }}>
        <MetricCard
          title="Heart Rate (MAX30102)"
          value={hr}
          unit="BPM"
          icon={Heart}
          status={getHrStatus()}
          subtext={`Baseline: ${activeResident?.baseline_hr || 72} BPM`}
          accentColor="#f43f5e"
        />

        <MetricCard
          title="Oxygen Saturation (SpO2)"
          value={spo2}
          unit="%"
          icon={Activity}
          status={getSpo2Status()}
          subtext={`Baseline: ${activeResident?.baseline_spo2 || 97.5}%`}
          accentColor="#0ea5e9"
        />

        <MetricCard
          title="Body Temperature (DHT11/22)"
          value={temp}
          unit="°C"
          icon={Thermometer}
          status={getTempStatus()}
          subtext={`Baseline: ${activeResident?.baseline_temp || 36.6}°C`}
          accentColor="#10b981"
        />

        <MetricCard
          title="Motion & Posture (MPU6050)"
          value={mag.toFixed(2)}
          unit="g"
          icon={Cpu}
          status={getMotionStatus()}
          subtext={`Posture: ${posture.toUpperCase()}`}
          accentColor="#f59e0b"
        />
      </div>

      {/* Daily Care Operations Summary Cards */}
      <div className="glass-panel" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} color="var(--cyan-400)" />
            <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Daily Care Operations & Medication Overview
            </h3>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => onNavigate && onNavigate('activities')} className="btn btn-secondary btn-sm" style={{ fontSize: '0.74rem' }}>
              Activities Schedule
            </button>
            <button onClick={() => onNavigate && onNavigate('medications')} className="btn btn-secondary btn-sm" style={{ fontSize: '0.74rem' }}>
              Medication Tracker
            </button>
            <button onClick={() => onNavigate && onNavigate('social')} className="btn btn-secondary btn-sm" style={{ fontSize: '0.74rem' }}>
              Social & Wellbeing
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Activities Attended Today</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#34d399', marginTop: '2px' }}>
              {careSummary?.activities_attended_today ?? 0}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#10b981', marginTop: '2px' }}>Active Participation</div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Activities Missed Today</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f87171', marginTop: '2px' }}>
              {careSummary?.activities_missed_today ?? 0}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#fca5a5', marginTop: '2px' }}>Documented Reasons</div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(14, 165, 233, 0.08)', border: '1px solid rgba(14, 165, 233, 0.25)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Medicines Taken Today</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--cyan-400)', marginTop: '2px' }}>
              {careSummary?.medicines_taken_today ?? 0}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--cyan-300)', marginTop: '2px' }}>Doses Administered</div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(234, 179, 8, 0.08)', border: '1px solid rgba(234, 179, 8, 0.25)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Meds Missed / Pending</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#facc15', marginTop: '2px' }}>
              {careSummary?.medicines_missed_or_pending_today ?? 0}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#fef08a', marginTop: '2px' }}>Scheduled for Rounds</div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.25)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Needing Follow-Up</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#d8b4fe', marginTop: '2px' }}>
              {careSummary?.residents_needing_followup?.length ?? 0}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#c084fc', marginTop: '2px' }}>Special Attention Flags</div>
          </div>

          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(249, 115, 22, 0.08)', border: '1px solid rgba(249, 115, 22, 0.25)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Reduced Activity Participation</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fb923c', marginTop: '2px' }}>
              {careSummary?.residents_with_reduced_participation?.length ?? 0}
            </div>
            <div style={{ fontSize: '0.7rem', color: '#fed7aa', marginTop: '2px' }}>Routine Observations</div>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* SECTION 6: RESIDENTS NEEDING CAREGIVER ATTENTION & FOLLOW-UP    */}
      {/* ================================================================ */}
      <div className="glass-panel" style={{ padding: '22px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={18} color="var(--rose-400)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Residents Requiring Caregiver Attention & Follow-Up
            </h3>
          </div>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Showing missed meds, activity declines, abnormal sensors, and wellbeing flags
          </span>
        </div>

        {attentionList.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--emerald-400)', background: 'rgba(16, 185, 129, 0.04)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <CheckCircle2 size={24} style={{ margin: '0 auto 8px auto', display: 'block' }} />
            <strong style={{ fontSize: '0.9rem' }}>All Residents Clear</strong>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
              No critical fall alerts, unhandled missed medications, or flagged wellbeing declines require immediate nursing follow-up.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {attentionList.slice(0, 5).map((item) => (
              <div
                key={item.id}
                style={{
                  padding: '14px 18px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(15, 23, 42, 0.75)',
                  border: '1px solid var(--border-subtle)',
                  borderLeft: `4px solid ${item.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: item.color,
                    fontWeight: 800,
                    fontSize: '0.9rem'
                  }}>
                    {item.resident?.full_name ? item.resident.full_name[0] : 'R'}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)' }}>
                        {item.resident?.full_name || 'Resident'}
                      </strong>
                      <span className="badge badge-normal" style={{ fontSize: '0.7rem' }}>
                        Room {item.resident?.room_no || '-'}
                      </span>
                      <span style={{
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        background: `${item.color}22`,
                        color: item.color
                      }}>
                        {item.category}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                      <strong>{item.title}:</strong> {item.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (onSelectResident && item.resident) {
                      const fullRes = residents.find(r => r.id === item.resident.id) || item.resident;
                      onSelectResident(fullRes);
                    }
                    if (onNavigate) {
                      onNavigate('profile');
                    }
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ gap: '6px', fontSize: '0.78rem', whiteSpace: 'nowrap' }}
                >
                  <span>Open Profile & Follow-Up</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Charts & Side Panels */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '20px',
      }}>
        {/* Left: Continuous Vitals Stream */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Continuous Vitals Stream
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Real-time telemetry updated via ESP32 Wi-Fi packets
              </p>
            </div>
            <button
              onClick={() => onNavigate('live')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.78rem' }}
            >
              Full Stream View <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <VitalsChart
              data={liveStream}
              metricKey="heart_rate"
              label="Heart Rate Waveform"
              unit="BPM"
              lineColor="#f43f5e"
              minVal={50}
              maxVal={140}
              height={140}
            />

            <VitalsChart
              data={liveStream}
              metricKey="spo2"
              label="SpO2 Oxygen Saturation"
              unit="%"
              lineColor="#0ea5e9"
              minVal={85}
              maxVal={100}
              height={130}
            />
          </div>
        </div>

        {/* Right: Quick Alerts & Device Status */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Active Caregiver Alerts */}
          <div className="glass-panel" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={18} color="var(--rose-400)" />
                <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                  Active Alerts
                </h3>
              </div>
              <button
                onClick={() => onNavigate('alerts')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: '0.78rem',
                  color: 'var(--cyan-400)',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                All Notices
              </button>
            </div>

            {pendingAlerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No active or unresolved alerts. All resident vitals stable.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {pendingAlerts.map(alert => (
                  <div
                    key={alert.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: alert.category === 'HIGH_ATTENTION' 
                        ? 'rgba(239, 68, 68, 0.12)' 
                        : 'rgba(245, 158, 11, 0.12)',
                      borderLeft: `4px solid ${alert.category === 'HIGH_ATTENTION' ? '#ef4444' : '#f59e0b'}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {alert.title}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0 }}>
                      {alert.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Hardware & AI Status */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px', margin: 0 }}>
              System Health & Gateway
            </h4>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>ESP32 Node Status</span>
                <span className={`badge ${deviceStatus === 'CONNECTED' ? 'badge-connected' : 'badge-disconnected'}`}>
                  {deviceStatus}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>ML Anomaly Detection</span>
                <span className="badge badge-connected">Isolation Forest Active</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Fall Impact Engine</span>
                <span style={{ fontWeight: 600, color: fall ? '#ef4444' : 'var(--emerald-400)' }}>
                  {fall ? 'FALL TRIGGERED' : 'Standing Guard'}
                </span>
              </div>
            </div>

            <button
              onClick={() => onNavigate('hardware')}
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: '16px', fontSize: '0.78rem' }}
            >
              Open Hardware Diagnostics
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Log Caregiver Daily Update */}
      {careModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(5, 10, 20, 0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '520px', padding: '26px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="var(--cyan-400)" />
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Publish Caregiver Daily Update
                </h4>
              </div>
              <button onClick={() => setCareModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handlePostCareUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Target Resident</label>
                <select
                  value={careUpdateForm.resident_id}
                  onChange={(e) => setCareUpdateForm(p => ({ ...p, resident_id: parseInt(e.target.value) }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}
                >
                  {residents.map(r => (
                    <option key={r.id} value={r.id}>{r.full_name} (Room {r.room_no})</option>
                  ))}
                </select>
              </div>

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
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Completed Morning PT & Hydration"
                  value={careUpdateForm.title}
                  onChange={(e) => setCareUpdateForm(p => ({ ...p, title: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Caregiver Observations *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detailed notes on resident condition and response..."
                  value={careUpdateForm.notes}
                  onChange={(e) => setCareUpdateForm(p => ({ ...p, notes: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setCareModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Save to Care Log</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}