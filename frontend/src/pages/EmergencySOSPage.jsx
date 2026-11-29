import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, ShieldAlert, CheckCircle2, Clock, Phone, 
  MapPin, Check, RefreshCw, XCircle, User, Bell, ChevronRight
} from 'lucide-react';
import api from '../services/api';

export default function EmergencySOSPage({ activeResident, currentUser }) {
  const [sosList, setSosList] = useState([]);
  const [filter, setFilter] = useState('ALL'); // ALL, Pending, Acknowledged, Resolved
  const [loading, setLoading] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [selectedSos, setSelectedSos] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSOS = async () => {
    setLoading(true);
    try {
      const data = await api.getSOSAlerts(filter === 'ALL' ? null : filter);
      setSosList(data || []);
    } catch (err) {
      console.warn('Could not load SOS alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSOS();
    const interval = setInterval(loadSOS, 3000); // 3-second rapid polling for emergency safety
    return () => clearInterval(interval);
  }, [filter]);

  const handleAcknowledge = async (sosId) => {
    try {
      await api.acknowledgeSOS(sosId);
      loadSOS();
    } catch (err) {
      alert(err.message || 'Failed to acknowledge SOS');
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSos) return;
    setSubmitting(true);
    try {
      await api.resolveSOS(selectedSos.id, resolutionNotes);
      setResolveModalOpen(false);
      setResolutionNotes('');
      loadSOS();
    } catch (err) {
      alert(err.message || 'Failed to resolve emergency alert');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingCount = sosList.filter(s => s.status === 'Pending').length;
  const acknowledgedCount = sosList.filter(s => s.status === 'Acknowledged').length;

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
        background: pendingCount > 0 
          ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.25), rgba(15, 23, 42, 0.95))' 
          : 'linear-gradient(135deg, rgba(26, 36, 61, 0.8), rgba(15, 23, 42, 0.95))',
        border: pendingCount > 0 ? '1px solid rgba(239, 68, 68, 0.6)' : '1px solid var(--border-subtle)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: pendingCount > 0 ? '#ef4444' : 'rgba(239, 68, 68, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: pendingCount > 0 ? '0 0 25px rgba(239, 68, 68, 0.6)' : 'none',
            animation: pendingCount > 0 ? 'pulse-danger 2s infinite ease-in-out' : 'none'
          }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                Emergency SOS & Bedside Distress Dispatch
              </h2>
              {pendingCount > 0 && (
                <span style={{
                  background: '#ef4444',
                  color: '#fff',
                  padding: '3px 8px',
                  borderRadius: '12px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  letterSpacing: '0.04em'
                }}>
                  {pendingCount} PENDING DISTRESS
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
              Real-time emergency distress alerts from wearable bands, room pull cords, and resident bedside buttons.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={loadSOS}
            className="btn btn-secondary btn-sm"
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px' }}>
        {['ALL', 'Pending', 'Acknowledged', 'Resolved'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            style={{
              padding: '8px 16px',
              borderRadius: 'var(--radius-sm)',
              border: filter === tab ? '1px solid var(--cyan-400)' : '1px solid var(--border-subtle)',
              background: filter === tab ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255, 255, 255, 0.03)',
              color: filter === tab ? 'var(--cyan-300)' : 'var(--text-secondary)',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* SOS Distress Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {sosList.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <CheckCircle2 size={36} color="var(--emerald-400)" style={{ margin: '0 auto 12px auto', display: 'block' }} />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              No Emergency Distresses in this Filter
            </h4>
            <p style={{ fontSize: '0.82rem', marginTop: '4px' }}>
              All resident rooms secure and emergency response teams standing by.
            </p>
          </div>
        ) : (
          sosList.map((sos) => {
            const isPending = sos.status === 'Pending';
            const isAck = sos.status === 'Acknowledged';
            const isResolved = sos.status === 'Resolved';

            return (
              <div
                key={sos.id}
                className="glass-panel"
                style={{
                  padding: '20px 24px',
                  borderLeft: isPending ? '5px solid #ef4444' : isAck ? '5px solid #f59e0b' : '5px solid #10b981',
                  background: isPending ? 'rgba(239, 68, 68, 0.08)' : 'rgba(15, 23, 42, 0.85)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      background: isPending ? 'rgba(239, 68, 68, 0.2)' : isAck ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isPending ? '#ef4444' : isAck ? '#f59e0b' : '#10b981'
                    }}>
                      <AlertTriangle size={20} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                          {sos.resident_name || 'Resident'}
                        </h3>
                        <span className="badge badge-normal" style={{ fontSize: '0.72rem' }}>
                          Room {sos.room_no || '204'}
                        </span>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: isPending ? 'rgba(239, 68, 68, 0.2)' : isAck ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                          color: isPending ? '#f87171' : isAck ? '#fbbf24' : '#34d399'
                        }}>
                          {sos.status.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Source: <strong>{sos.trigger_source}</strong> • Location: <strong>{sos.location}</strong> • Triggered: {new Date(sos.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {isPending && (
                      <button
                        onClick={() => handleAcknowledge(sos.id)}
                        className="btn btn-primary btn-sm"
                        style={{ background: '#f59e0b', borderColor: '#f59e0b', gap: '6px' }}
                      >
                        <Clock size={14} />
                        <span>Acknowledge Response</span>
                      </button>
                    )}

                    {(isPending || isAck) && (
                      <button
                        onClick={() => {
                          setSelectedSos(sos);
                          setResolutionNotes('');
                          setResolveModalOpen(true);
                        }}
                        className="btn btn-secondary btn-sm"
                        style={{ gap: '6px', color: 'var(--emerald-400)', borderColor: 'rgba(16, 185, 129, 0.4)' }}
                      >
                        <CheckCircle2 size={14} />
                        <span>Resolve Incident</span>
                      </button>
                    )}
                  </div>
                </div>

                {sos.notes && (
                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-subtle)', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    <strong>Distress Notes:</strong> {sos.notes}
                  </div>
                )}

                {(sos.acknowledged_by || sos.resolved_by) && (
                  <div style={{ display: 'flex', gap: '16px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {sos.acknowledged_by && (
                      <span>Acknowledged by: <strong style={{ color: 'var(--amber-400)' }}>{sos.acknowledged_by}</strong> ({new Date(sos.acknowledged_at).toLocaleTimeString()})</span>
                    )}
                    {sos.resolved_by && (
                      <span>Resolved by: <strong style={{ color: 'var(--emerald-400)' }}>{sos.resolved_by}</strong> ({new Date(sos.resolved_at).toLocaleTimeString()})</span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Resolve Incident Modal */}
      {resolveModalOpen && selectedSos && (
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
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '8px' }}>
              Resolve Emergency Distress Incident
            </h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Confirm resident safety, vital signs assessment, and bedside care provided.
            </p>

            <form onSubmit={handleResolveSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Caregiver Clinical Resolution Notes *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Bedside assessment completed. Resident vitals normal (HR 74, SpO2 98%). Assisted back to bed."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', padding: '10px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setResolveModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                >
                  {submitting ? 'Resolving...' : 'Confirm Incident Resolved'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
