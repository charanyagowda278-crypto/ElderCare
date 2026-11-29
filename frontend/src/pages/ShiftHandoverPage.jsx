import React, { useState, useEffect } from 'react';
import { 
  FileText, CheckCircle2, Clock, Calendar, User, 
  Plus, X, Check, ShieldCheck, AlertCircle, RefreshCw, ChevronDown
} from 'lucide-react';
import api from '../services/api';

export default function ShiftHandoverPage({ activeResident, currentUser }) {
  const [handovers, setHandovers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ackModalOpen, setAckModalOpen] = useState(false);
  const [selectedHandover, setSelectedHandover] = useState(null);
  const [ackNotes, setAckNotes] = useState('');

  const [formData, setFormData] = useState({
    shift_date: new Date().toISOString().split('T')[0],
    shift_type: 'Morning (07:00 - 15:00)',
    resident_id: activeResident?.id || 1,
    pending_medications: '',
    missed_activities: '',
    health_observations: '',
    emergency_incidents: 'None reported during shift.',
    pending_tasks: '',
    general_notes: ''
  });

  const loadHandovers = async () => {
    setLoading(true);
    try {
      const data = await api.getShiftHandovers();
      setHandovers(data || []);
    } catch (err) {
      console.warn('Could not load handovers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHandovers();
  }, []);

  const handleSubmitHandover = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.submitShiftHandover({
        ...formData,
        resident_id: activeResident?.id || 1
      });
      setModalOpen(false);
      setFormData({
        shift_date: new Date().toISOString().split('T')[0],
        shift_type: 'Morning (07:00 - 15:00)',
        resident_id: activeResident?.id || 1,
        pending_medications: '',
        missed_activities: '',
        health_observations: '',
        emergency_incidents: 'None reported during shift.',
        pending_tasks: '',
        general_notes: ''
      });
      loadHandovers();
    } catch (err) {
      alert(err.message || 'Failed to submit shift handover');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcknowledge = async (e) => {
    e.preventDefault();
    if (!selectedHandover) return;
    setSubmitting(true);
    try {
      await api.acknowledgeShiftHandover(selectedHandover.id, ackNotes);
      setAckModalOpen(false);
      setAckNotes('');
      loadHandovers();
    } catch (err) {
      alert(err.message || 'Failed to acknowledge handover');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Banner */}
      <div className="glass-panel" style={{
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        background: 'linear-gradient(135deg, rgba(26, 36, 61, 0.8), rgba(15, 23, 42, 0.95))',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(14, 165, 233, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--cyan-400)',
          }}>
            <FileText size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Caregiver Shift Handover & Clinical Continuity
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
              Record outgoing shift reports, pending medications, missed activities, and incoming shift acknowledgements.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setModalOpen(true)}
            className="btn btn-primary btn-sm"
            style={{ gap: '6px' }}
          >
            <Plus size={15} />
            <span>Submit Shift Handover</span>
          </button>
          <button
            onClick={loadHandovers}
            className="btn btn-secondary btn-sm"
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Handover Timeline */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {handovers.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <FileText size={36} color="var(--cyan-400)" style={{ margin: '0 auto 12px auto', display: 'block' }} />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              No Shift Handover Logs Recorded Yet
            </h4>
            <p style={{ fontSize: '0.82rem', marginTop: '4px' }}>
              Click 'Submit Shift Handover' to document the outgoing nursing shift.
            </p>
          </div>
        ) : (
          handovers.map((h) => {
            const isAcknowledged = h.status === 'Acknowledged';

            return (
              <div
                key={h.id}
                className="glass-panel"
                style={{
                  padding: '22px 26px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  borderLeft: isAcknowledged ? '4px solid #10b981' : '4px solid #f59e0b'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {h.shift_type} • {h.shift_date}
                      </span>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        background: isAcknowledged ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                        color: isAcknowledged ? '#34d399' : '#fbbf24'
                      }}>
                        {h.status.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Outgoing Caregiver: <strong style={{ color: 'var(--cyan-300)' }}>{h.outgoing_caregiver_name}</strong> | Resident: <strong>{h.resident_name || 'Facility-Wide'}</strong>
                    </div>
                  </div>

                  {!isAcknowledged && (
                    <button
                      onClick={() => {
                        setSelectedHandover(h);
                        setAckNotes('');
                        setAckModalOpen(true);
                      }}
                      className="btn btn-primary btn-sm"
                      style={{ background: '#10b981', borderColor: '#10b981', gap: '6px' }}
                    >
                      <CheckCircle2 size={14} />
                      <span>Acknowledge Handover</span>
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>Pending Medications</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', marginTop: '3px' }}>
                      {h.pending_medications || 'All doses administered on schedule.'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>Missed Activities / Participation</div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-main)', marginTop: '3px' }}>
                      {h.missed_activities || 'None missed. All scheduled activities attended.'}
                    </div>
                  </div>

                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 700 }}>Emergency Incidents</div>
                    <div style={{ fontSize: '0.84rem', color: h.emergency_incidents && !h.emergency_incidents.includes('None') ? '#f87171' : 'var(--text-main)', marginTop: '3px' }}>
                      {h.emergency_incidents || 'None reported.'}
                    </div>
                  </div>
                </div>

                {h.health_observations && (
                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <strong>Clinical Observations:</strong> {h.health_observations}
                  </div>
                )}

                {h.pending_tasks && (
                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', fontSize: '0.82rem', color: 'var(--amber-300)' }}>
                    <strong>Tasks for Incoming Shift:</strong> {h.pending_tasks}
                  </div>
                )}

                {isAcknowledged && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--emerald-400)', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                    Formally acknowledged by <strong>{h.incoming_caregiver_name}</strong> on {new Date(h.acknowledged_at).toLocaleString()}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Submit Handover Modal */}
      {modalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(5, 10, 20, 0.85)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px',
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto', padding: '28px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={20} color="var(--cyan-400)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Submit Shift Handover Report
                </h3>
              </div>
              <button onClick={() => setModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitHandover} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Shift Date</label>
                  <input
                    type="date"
                    required
                    value={formData.shift_date}
                    onChange={(e) => setFormData(p => ({ ...p, shift_date: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Shift Timing</label>
                  <select
                    value={formData.shift_type}
                    onChange={(e) => setFormData(p => ({ ...p, shift_type: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem', background: '#131c31' }}
                  >
                    <option value="Morning (07:00 - 15:00)">Morning (07:00 - 15:00)</option>
                    <option value="Evening (15:00 - 23:00)">Evening (15:00 - 23:00)</option>
                    <option value="Night (23:00 - 07:00)">Night (23:00 - 07:00)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Pending Medications</label>
                <input
                  type="text"
                  placeholder="e.g. Lisinopril 10mg scheduled for 8:00 PM evening rounds"
                  value={formData.pending_medications}
                  onChange={(e) => setFormData(p => ({ ...p, pending_medications: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Missed Activities & Reasons</label>
                <input
                  type="text"
                  placeholder="e.g. Afternoon walk postponed due to rain"
                  value={formData.missed_activities}
                  onChange={(e) => setFormData(p => ({ ...p, missed_activities: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Health Observations & Mobility</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Arthur steady on feet, vitals normal throughout day. Good hydration intake."
                  value={formData.health_observations}
                  onChange={(e) => setFormData(p => ({ ...p, health_observations: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Emergency Incidents or Zero-Incident Report</label>
                <input
                  type="text"
                  placeholder="e.g. None reported during shift."
                  value={formData.emergency_incidents}
                  onChange={(e) => setFormData(p => ({ ...p, emergency_incidents: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Pending Tasks for Incoming Shift</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Recheck temperature at 9 PM and assist with evening chamomile tea."
                  value={formData.pending_tasks}
                  onChange={(e) => setFormData(p => ({ ...p, pending_tasks: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Submitting...' : 'Submit Handover'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Acknowledge Handover Modal */}
      {ackModalOpen && selectedHandover && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(5, 10, 20, 0.85)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px',
        }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '480px', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
              Acknowledge Shift Handover
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
              Confirm that you have reviewed the outgoing report for {selectedHandover.shift_type} ({selectedHandover.shift_date}) and assume clinical duty.
            </p>

            <form onSubmit={handleAcknowledge} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Incoming Nurse Acknowledgement Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Received bedside handover. Vitals verified."
                  value={ackNotes}
                  onChange={(e) => setAckNotes(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" onClick={() => setAckModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ background: '#10b981', borderColor: '#10b981' }}>
                  {submitting ? 'Confirming...' : 'Acknowledge & Sign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
