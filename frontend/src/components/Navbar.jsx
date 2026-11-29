import React, { useState } from 'react';
import { 
  Activity, Bell, Cpu, User, LogOut, Zap, 
  ChevronDown, Wifi, ShieldAlert, AlertTriangle, X, Check
} from 'lucide-react';
import api from '../services/api';

export default function Navbar({
  residents = [],
  activeResident,
  onSelectResident,
  deviceStatus = 'DISCONNECTED',
  deviceMode = 'DISCONNECTED',
  lastSeenTime = null,
  latestTelemetry,
  activeAlertsCount = 0,
  currentUser,
  onOpenSimulator,
  onOpenAlerts,
  onLogout,
  onSosTriggered,
}) {
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosSubmitting, setSosSubmitting] = useState(false);
  const [sosSuccess, setSosSuccess] = useState(false);

  const handleConfirmSOS = async () => {
    if (!activeResident?.id) return;
    setSosSubmitting(true);
    try {
      await api.triggerEmergencySOS({
        resident_id: activeResident.id,
        location: `Room ${activeResident.room_no || '204'}`,
        notes: `Urgent bedside assistance requested via Emergency SOS button by ${currentUser?.full_name || 'Staff'}.`,
        trigger_source: 'RESIDENT_SOS_BUTTON'
      });
      setSosSuccess(true);
      if (onSosTriggered) onSosTriggered();
      setTimeout(() => {
        setSosSuccess(false);
        setSosModalOpen(false);
      }, 1500);
    } catch (err) {
      alert(err.message || 'Failed to dispatch SOS alert.');
    } finally {
      setSosSubmitting(false);
    }
  };

  const isConnected = deviceStatus === 'CONNECTED';
  const isSimulation = deviceStatus === 'SIMULATION MODE';
  const isDisconnected = !isConnected && !isSimulation;

  return (
    <header style={{
      height: '70px',
      background: 'rgba(15, 23, 42, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-subtle)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 28px',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* Brand & System Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 0 15px rgba(14, 165, 233, 0.4)',
        }}>
          <Activity size={22} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.01em' }}>
              CareGuard IoT
            </span>
            <span style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: '4px',
              background: 'rgba(14, 165, 233, 0.15)',
              color: 'var(--cyan-400)',
              border: '1px solid rgba(14, 165, 233, 0.3)',
            }}>
              ML HEALTH AI
            </span>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Intelligent Elder Care & Predictive Risk Management
          </span>
        </div>
      </div>

      {/* Center: Resident Selector & Hardware Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Resident Dropdown Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            Resident:
          </span>
          <select
            value={activeResident ? activeResident.id : ''}
            onChange={(e) => {
              const r = residents.find(item => item.id === parseInt(e.target.value));
              if (r && onSelectResident) onSelectResident(r);
            }}
            className="form-input"
            style={{
              padding: '6px 12px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: 'var(--cyan-400)',
              background: '#131c31',
              borderColor: 'var(--border-active)',
              cursor: 'pointer',
              minWidth: '180px',
            }}
          >
            {residents.map((r) => (
              <option key={r.id} value={r.id} style={{ background: '#0f172a', color: '#fff' }}>
                {r.full_name} (Room {r.room_no})
              </option>
            ))}
          </select>
        </div>

        {/* Dynamic ESP32 Hardware Status Badge (PART 2) */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          borderRadius: 'var(--radius-full)',
          background: 'rgba(15, 23, 42, 0.9)',
          border: isConnected 
            ? '1px solid rgba(16, 185, 129, 0.4)' 
            : isSimulation 
            ? '1px solid rgba(245, 158, 11, 0.4)' 
            : '1px solid rgba(239, 68, 68, 0.4)',
        }}>
          <div
            className={`beacon-dot ${isConnected ? 'online' : ''}`}
            style={{
              background: isConnected ? 'var(--emerald-400)' : isSimulation ? 'var(--amber-400)' : 'var(--rose-400)'
            }}
          />
          <span style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.02em', color: 'var(--text-secondary)' }}>
            ESP32: <strong style={{
              color: isConnected ? 'var(--emerald-400)' : isSimulation ? 'var(--amber-400)' : 'var(--rose-400)'
            }}>
              {deviceStatus}
            </strong>
          </span>
          {lastSeenTime && (
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              ({lastSeenTime})
            </span>
          )}
        </div>

        {/* Telemetry Source Badge */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '5px 12px',
          borderRadius: 'var(--radius-full)',
          background: isConnected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
          border: isConnected ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
        }}>
          <Cpu size={13} color={isConnected ? 'var(--emerald-400)' : 'var(--amber-400)'} />
          <span style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            color: isConnected ? 'var(--emerald-400)' : 'var(--amber-400)',
            letterSpacing: '0.04em',
          }}>
            {isConnected ? 'PHYSICAL HARDWARE' : 'SIMULATION MODE'}
          </span>
        </div>
      </div>

      {/* Right: Emergency SOS Button, Simulator Trigger, Notification Bell, User */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Emergency SOS Button (PART 9) */}
        <button
          onClick={() => setSosModalOpen(true)}
          style={{
            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
            border: 'none',
            borderRadius: '8px',
            padding: '6px 14px',
            color: '#fff',
            fontWeight: 800,
            fontSize: '0.78rem',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            boxShadow: '0 0 12px rgba(239, 68, 68, 0.5)',
            letterSpacing: '0.03em',
            animation: 'pulse-danger 2.5s infinite ease-in-out'
          }}
          title="Trigger Emergency SOS Assistance"
        >
          <AlertTriangle size={15} />
          <span>SOS EMERGENCY</span>
        </button>

        {/* Simulator Button */}
        <button
          onClick={onOpenSimulator}
          className="btn btn-primary btn-sm"
          title="Open ESP32 Live Packet Simulator"
          style={{ gap: '6px' }}
        >
          <Zap size={14} />
          <span>IoT Simulator</span>
        </button>

        {/* Alerts Bell */}
        <button
          onClick={onOpenAlerts}
          style={{
            position: 'relative',
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-main)',
            cursor: 'pointer',
          }}
          title="View Alerts"
        >
          <Bell size={17} />
          {activeAlertsCount > 0 && (
            <span style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#ef4444',
              color: '#fff',
              fontSize: '0.65rem',
              fontWeight: 800,
              padding: '2px 5px',
              borderRadius: '10px',
              boxShadow: '0 0 8px rgba(239, 68, 68, 0.6)',
            }}>
              {activeAlertsCount}
            </span>
          )}
        </button>

        {/* User Info */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          paddingLeft: '8px',
          borderLeft: '1px solid var(--border-subtle)',
        }}>
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #3b82f6, #06b6d4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}>
            {currentUser?.full_name ? currentUser.full_name.charAt(0) : 'C'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
              {currentUser?.full_name || 'Caregiver Staff'}
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--cyan-400)', textTransform: 'capitalize' }}>
              {currentUser?.role || 'Staff RN'}
            </span>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                marginLeft: '4px',
              }}
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Emergency SOS Confirmation Modal Dialog */}
      {sosModalOpen && (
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
          zIndex: 2000,
          padding: '20px',
        }}>
          <div className="glass-panel" style={{
            width: '100%',
            maxWidth: '480px',
            padding: '26px',
            borderRadius: 'var(--radius-md)',
            border: '2px solid rgba(239, 68, 68, 0.7)',
            boxShadow: '0 0 40px rgba(239, 68, 68, 0.4)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ef4444'
                }}>
                  <AlertTriangle size={22} />
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fca5a5', margin: 0 }}>
                  CONFIRM EMERGENCY SOS
                </h3>
              </div>
              <button
                onClick={() => setSosModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {sosSuccess ? (
              <div style={{
                padding: '16px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.2)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#6ee7b7',
                textAlign: 'center',
                fontSize: '0.9rem',
                fontWeight: 700
              }}>
                <Check size={28} style={{ margin: '0 auto 8px auto', display: 'block' }} />
                EMERGENCY DISTRESS DISPATCHED!
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Caregivers notified immediately for {activeResident?.full_name}.
                </div>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.5, margin: '0 0 14px 0' }}>
                  Are you sure you want to trigger an Emergency SOS distress call for:
                </p>

                <div style={{
                  padding: '12px 14px',
                  borderRadius: '6px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  marginBottom: '18px'
                }}>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {activeResident?.full_name || 'Resident'}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#fca5a5', marginTop: '2px' }}>
                    Room: {activeResident?.room_no || '204'} • Emergency: {activeResident?.emergency_contact_phone || 'N/A'}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setSosModalOpen(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={sosSubmitting}
                    onClick={handleConfirmSOS}
                    style={{
                      background: '#ef4444',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#fff',
                      fontWeight: 800,
                      padding: '8px 18px',
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    {sosSubmitting ? 'Dispatching...' : 'Yes, Dispatch SOS Now'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}