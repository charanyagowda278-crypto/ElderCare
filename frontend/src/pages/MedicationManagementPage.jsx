import React, { useState, useEffect } from 'react';
import { 
  Pill, Clock, CheckCircle2, AlertTriangle, XCircle, 
  PlusCircle, RefreshCw, AlertCircle, ShieldCheck, Stethoscope, Calendar
} from 'lucide-react';
import api from '../services/api';

export default function MedicationManagementPage({ activeResident, currentUser }) {
  const [schedules, setSchedules] = useState([]);
  const [administrations, setAdministrations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Date filter: default to today
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Modal / Form state for scheduling new prescription
  const [showAddModal, setShowAddModal] = useState(false);
  const [medName, setMedName] = useState('');
  const [dosage, setDosage] = useState('');
  const [scheduledTime, setScheduledTime] = useState('08:00 AM');
  const [frequency, setFrequency] = useState('Once Daily');
  const [instructions, setInstructions] = useState('');
  const [prescribingDoctor, setPrescribingDoctor] = useState('Dr. William Mitchell, MD');

  // Administration action modal state
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [actionStatus, setActionStatus] = useState('Taken');
  const [reasonMissedOrRefused, setReasonMissedOrRefused] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const loadData = async () => {
    if (!activeResident?.id) return;
    setLoading(true);
    setError('');
    try {
      const [schedList, adminList] = await Promise.all([
        api.getMedicationSchedules(activeResident.id),
        api.getMedicationAdministrations(activeResident.id, selectedDate)
      ]);
      setSchedules(schedList || []);
      setAdministrations(adminList || []);
    } catch (err) {
      setError(err.message || 'Failed to load resident medication records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeResident?.id, selectedDate]);

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (!activeResident?.id || !medName || !dosage) return;
    try {
      await api.createMedicationSchedule({
        resident_id: activeResident.id,
        medicine_name: medName,
        dosage: dosage,
        scheduled_time: scheduledTime,
        frequency: frequency,
        instructions: instructions,
        prescribing_doctor: prescribingDoctor,
        is_active: true
      });
      setSuccessMsg(`Prescription '${medName} ${dosage}' added to patient schedule.`);
      setShowAddModal(false);
      setMedName('');
      setDosage('');
      setInstructions('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to add medication schedule.');
    }
  };

  const handleRecordAdministration = async (e) => {
    e.preventDefault();
    if (!selectedSchedule || !activeResident?.id) return;
    try {
      await api.recordMedicationAdministration({
        schedule_id: selectedSchedule.id,
        resident_id: activeResident.id,
        dose_date: selectedDate,
        scheduled_time: selectedSchedule.scheduled_time,
        status: actionStatus,
        reason_missed_or_refused: (actionStatus === 'Missed' || actionStatus === 'Refused') ? reasonMissedOrRefused : null,
        notes: adminNotes
      });
      setSuccessMsg(`Marked ${selectedSchedule.medicine_name} as ${actionStatus}.`);
      setSelectedSchedule(null);
      setReasonMissedOrRefused('');
      setAdminNotes('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to record medication administration.');
    }
  };

  // Helper to map schedule to today's administration status
  const getDoseStatus = (sched) => {
    const admin = administrations.find(a => a.schedule_id === sched.id && a.scheduled_time === sched.scheduled_time);
    return admin || { status: 'Pending' };
  };

  const takenCount = administrations.filter(a => a.status === 'Taken').length;
  const missedCount = administrations.filter(a => a.status === 'Missed' || a.status === 'Refused').length;
  const totalScheduled = schedules.length;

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
        borderLeft: '4px solid #06b6d4',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Medication Administration & Adherence Tracking
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(6, 182, 212, 0.15)',
              color: 'var(--cyan-400)',
              border: '1px solid rgba(6, 182, 212, 0.3)',
            }}>
              MAR PROTOCOL
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Resident: <strong>{activeResident?.full_name}</strong> (Room {activeResident?.room_no}) • Duplicate-prevented clinical medication administration record.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            onClick={() => setShowAddModal(true)} 
            className="btn btn-primary btn-sm"
          >
            <PlusCircle size={15} />
            <span>Add Prescription</span>
          </button>
          <button onClick={loadData} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw size={14} className={loading ? 'pulse' : ''} />
            <span>Refresh</span>
          </button>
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

      {/* Date Filter & Metrics */}
      <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Medication Date:
          </span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="form-input"
            style={{ width: 'auto', padding: '6px 12px', fontSize: '0.85rem' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Administered / Taken: <strong style={{ color: '#34d399' }}>{takenCount}</strong>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Missed or Refused: <strong style={{ color: '#f87171' }}>{missedCount}</strong>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Total Daily Regimen: <strong style={{ color: 'var(--cyan-300)' }}>{totalScheduled}</strong>
          </div>
        </div>
      </div>

      {/* Medication Regimen Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '18px' }}>
        {schedules.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1' }}>
            <Pill size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
              No Active Medication Regimen Configured
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
              Click "Add Prescription" above to set up daily medicine schedules, dosage, and physician directives.
            </p>
          </div>
        ) : (
          schedules.map((sched) => {
            const admin = getDoseStatus(sched);
            const isTaken = admin.status === 'Taken';
            const isMissed = admin.status === 'Missed' || admin.status === 'Refused';
            const isPending = admin.status === 'Pending' || !admin.status;

            return (
              <div 
                key={sched.id} 
                className="glass-panel"
                style={{
                  padding: '22px',
                  borderLeft: `4px solid ${isTaken ? '#10b981' : isMissed ? '#ef4444' : '#f59e0b'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                        {sched.medicine_name} <span style={{ color: 'var(--cyan-400)', fontSize: '0.95rem' }}>{sched.dosage}</span>
                      </h3>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '3px' }}>
                        Frequency: {sched.frequency} • Prescribed by: {sched.prescribing_doctor || 'Dr. Mitchell'}
                      </div>
                    </div>

                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: isTaken ? 'rgba(16, 185, 129, 0.15)' : isMissed ? 'rgba(239, 68, 68, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                      color: isTaken ? '#34d399' : isMissed ? '#f87171' : '#facc15',
                      border: `1px solid ${isTaken ? 'rgba(16, 185, 129, 0.3)' : isMissed ? 'rgba(239, 68, 68, 0.3)' : 'rgba(234, 179, 8, 0.3)'}`
                    }}>
                      {admin.status.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '14px', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} color="var(--cyan-400)" />
                      Scheduled: <strong>{sched.scheduled_time}</strong>
                    </span>
                  </div>

                  {sched.instructions && (
                    <div style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.4,
                      marginBottom: '8px'
                    }}>
                      <strong>Directives:</strong> {sched.instructions}
                    </div>
                  )}

                  {admin.reason_missed_or_refused && (
                    <div style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      fontSize: '0.78rem',
                      color: '#fca5a5',
                      marginBottom: '8px'
                    }}>
                      <strong>Reason {admin.status}:</strong> {admin.reason_missed_or_refused}
                    </div>
                  )}

                  {admin.notes && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Note: {admin.notes}
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {isTaken && admin.actual_time ? `Administered at ${new Date(admin.actual_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : `Dose Date: ${selectedDate}`}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedSchedule(sched);
                      setActionStatus(admin.status === 'Pending' ? 'Taken' : admin.status);
                      setReasonMissedOrRefused(admin.reason_missed_or_refused || '');
                      setAdminNotes(admin.notes || '');
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  >
                    Update Dose Status
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Schedule New Medication */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          padding: '20px'
        }}>
          <div className="glass-panel-elevated" style={{ maxWidth: '480px', width: '100%', padding: '28px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '16px' }}>
              Add Prescribed Medication Schedule
            </h2>

            <form onSubmit={handleCreateSchedule} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Medicine Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    placeholder="e.g. Lisinopril, Metformin"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Dosage *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="10 mg"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Scheduled Time *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    placeholder="08:00 AM"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Frequency *
                  </label>
                  <select
                    className="form-input"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                  >
                    <option value="Once Daily">Once Daily (Morning)</option>
                    <option value="Twice Daily">Twice Daily (Morning & Evening)</option>
                    <option value="Three Times Daily">Three Times Daily (With Meals)</option>
                    <option value="Bedtime">Bedtime</option>
                    <option value="Weekly">Weekly</option>
                    <option value="As Needed (PRN)">As Needed (PRN)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Physician Administration Directives
                </label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Take with a full glass of water after meals; monitor blood pressure."
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Prescribing Doctor
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={prescribingDoctor}
                  onChange={(e) => setPrescribingDoctor(e.target.value)}
                  placeholder="Dr. William Mitchell, MD"
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Save Prescription Schedule
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)} 
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record Dose Administration */}
      {selectedSchedule && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          padding: '20px'
        }}>
          <div className="glass-panel-elevated" style={{ maxWidth: '480px', width: '100%', padding: '28px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
              Record Medication Administration (MAR)
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Medicine: <strong>{selectedSchedule.medicine_name} {selectedSchedule.dosage}</strong> ({selectedSchedule.scheduled_time})
            </p>

            <form onSubmit={handleRecordAdministration} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Dose Administration Status *
                </label>
                <select
                  className="form-input"
                  value={actionStatus}
                  onChange={(e) => setActionStatus(e.target.value)}
                >
                  <option value="Taken">Taken (Administered Successfully)</option>
                  <option value="Missed">Missed (Resident Unavailable / Asleep)</option>
                  <option value="Refused">Refused (Resident Declined Dose)</option>
                  <option value="Pending">Pending (Not yet administered)</option>
                </select>
              </div>

              {(actionStatus === 'Missed' || actionStatus === 'Refused') && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#f87171', marginBottom: '4px' }}>
                    Clinical Reason for Missed / Refused Dose *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={reasonMissedOrRefused}
                    onChange={(e) => setReasonMissedOrRefused(e.target.value)}
                    placeholder="e.g. Nausea reported, resident requested delay, sleeping..."
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Caregiver Notes / Observation
                </label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="e.g. Taken smoothly with breakfast juice; BP checked."
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Confirm & Sign MAR
                </button>
                <button 
                  type="button" 
                  onClick={() => setSelectedSchedule(null)} 
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}