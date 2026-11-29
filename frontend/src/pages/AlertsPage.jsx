import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, Clock, Filter, Check, X } from 'lucide-react';
import api from '../services/api';

export default function AlertsPage({
  alerts = [],
  activeResident,
  onRefreshAlerts,
}) {
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [resolvingAlert, setResolvingAlert] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const filteredAlerts = alerts.filter(a => {
    if (filterCategory !== 'ALL' && a.category !== filterCategory) return false;
    return true;
  });

  const handleAcknowledge = async (alertId) => {
    try {
      await api.acknowledgeAlert(alertId, 'Caregiver Staff');
      if (onRefreshAlerts) onRefreshAlerts();
    } catch (err) {
      alert(`Failed to acknowledge alert: ${err.message}`);
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolvingAlert) return;
    setLoading(true);
    try {
      await api.resolveAlert(resolvingAlert.id, resolutionNotes || 'Bedside check completed. Resident verified safe.');
      setResolvingAlert(null);
      setResolutionNotes('');
      if (onRefreshAlerts) onRefreshAlerts();
    } catch (err) {
      alert(`Failed to resolve alert: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryBadge = (category) => {
    switch (category) {
      case 'HIGH_ATTENTION':
        return <span className="badge badge-high_attention">HIGH ATTENTION</span>;
      case 'NEEDS_ATTENTION':
        return <span className="badge badge-needs_attention">NEEDS ATTENTION</span>;
      default:
        return <span className="badge badge-normal">NORMAL</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header & Filter Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
            Alerts & Emergency Care Notifications
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Event triggers categorized into Normal, Needs Attention, and High Attention
          </p>
        </div>

        {/* Category Filters */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {['ALL', 'HIGH_ATTENTION', 'NEEDS_ATTENTION', 'NORMAL'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`btn btn-sm ${filterCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '0.78rem' }}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {filteredAlerts.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No alerts found matching the selected filter.
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            let metrics = null;
            try {
              if (alert.metric_values) {
                metrics = typeof alert.metric_values === 'string' ? JSON.parse(alert.metric_values) : alert.metric_values;
              }
            } catch (e) {
              metrics = null;
            }

            return (
              <div
                key={alert.id}
                className="glass-panel"
                style={{
                  padding: '22px 24px',
                  borderLeft: `5px solid ${alert.category === 'HIGH_ATTENTION' ? '#ef4444' : (alert.category === 'NEEDS_ATTENTION' ? '#f59e0b' : '#10b981')}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                <div style={{ flex: 1, minWidth: '300px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                    {getCategoryBadge(alert.category)}
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      {alert.title}
                    </h3>
                  </div>

                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '12px' }}>
                    {alert.message}
                  </p>

                  {/* Telemetry Snapshot Pill Strip */}
                  {metrics && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                      {metrics.heart_rate && (
                        <div style={{ padding: '4px 8px', borderRadius: '4px', background: 'rgba(244, 63, 94, 0.1)', color: '#fca5a5', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                          HR: {metrics.heart_rate} BPM
                        </div>
                      )}
                      {metrics.spo2 && (
                        <div style={{ padding: '4px 8px', borderRadius: '4px', background: 'rgba(14, 165, 233, 0.1)', color: '#7dd3fc', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                          SpO2: {metrics.spo2}%
                        </div>
                      )}
                      {metrics.motion_magnitude && (
                        <div style={{ padding: '4px 8px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.1)', color: '#fde047', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
                          Motion: {metrics.motion_magnitude}g
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={14} />
                      {new Date(alert.timestamp).toLocaleString()}
                    </div>
                    <div>Resident: <strong style={{ color: 'var(--text-secondary)' }}>{alert.resident_name}</strong></div>
                    {alert.device_id && <div>Device: <code style={{ color: 'var(--cyan-400)' }}>{alert.device_id}</code></div>}
                  </div>

                  {alert.resolution_notes && (
                    <div style={{
                      marginTop: '12px',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(16, 185, 129, 0.08)',
                      border: '1px solid rgba(16, 185, 129, 0.2)',
                      fontSize: '0.78rem',
                      color: 'var(--emerald-400)',
                    }}>
                      <strong>Resolution Log:</strong> {alert.resolution_notes}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '150px' }}>
                  {alert.is_resolved ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--emerald-400)', fontSize: '0.85rem', fontWeight: 600 }}>
                      <CheckCircle2 size={16} />
                      <span>Resolved</span>
                    </div>
                  ) : (
                    <>
                      {!alert.is_acknowledged && (
                        <button
                          onClick={() => handleAcknowledge(alert.id)}
                          className="btn btn-secondary btn-sm"
                          style={{ width: '100%' }}
                        >
                          <Check size={14} />
                          <span>Acknowledge</span>
                        </button>
                      )}
                      <button
                        onClick={() => setResolvingAlert(alert)}
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                      >
                        Resolve & Close
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Resolve Modal */}
      {resolvingAlert && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px',
        }}>
          <form
            onSubmit={handleResolve}
            className="glass-panel-elevated"
            style={{ maxWidth: '480px', width: '100%', padding: '24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Resolve Alert Protocol
              </h3>
              <button
                type="button"
                onClick={() => setResolvingAlert(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Document caregiver observations and bedside check findings for <strong>{resolvingAlert.title}</strong>:
            </p>

            <textarea
              rows={4}
              required
              className="form-input"
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="e.g. Bedside arrival within 2 minutes. Resident was assisting themselves to chair; vitals rechecked and stable."
              style={{ marginBottom: '18px', resize: 'vertical' }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setResolvingAlert(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-sm"
              >
                {loading ? 'Submitting...' : 'Mark Alert Resolved'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
