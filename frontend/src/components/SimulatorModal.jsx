import React, { useState } from 'react';
import { Play, AlertTriangle, Activity, Heart, Thermometer, Wind, X, Zap } from 'lucide-react';
import api from '../services/api';

export default function SimulatorModal({ isOpen, onClose, activeResident, onTelemetrySent }) {
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [autoStreaming, setAutoStreaming] = useState(false);
  const timerRef = React.useRef(null);

  if (!isOpen) return null;

  const residentId = activeResident ? activeResident.id : 1;
  const deviceId = `ESP32_ELDER_${String(residentId).padStart(2, '0')}`;

  const sendScenario = async (scenarioName, customData = {}) => {
    setLoading(true);
    setStatusMessage(`Broadcasting ${scenarioName} payload to POST /api/sensor-data...`);

    const defaultPayload = {
      device_id: deviceId,
      resident_id: residentId,
      heart_rate: 73.5,
      spo2: 98.0,
      temperature: 36.6,
      accel_x: 0.05,
      accel_y: 0.85,
      accel_z: 0.50,
      gyro_x: 0.0,
      gyro_y: 0.0,
      gyro_z: 0.0,
      motion_magnitude: 1.0,
      posture_state: 'sitting',
      fall_detected: false,
      wifi_rssi: -58,
      battery_pct: 92,
      ip_address: '192.168.1.142',
      is_simulated: true,
      ...customData,
    };

    try {
      const resp = await api.postSensorData(defaultPayload);
      setStatusMessage(`Received from Server: Risk Level = ${resp.risk_level} (Score: ${resp.risk_score})`);
      if (onTelemetrySent) onTelemetrySent(resp);
    } catch (err) {
      setStatusMessage(`Error: ${err.message}. Is backend running on port 8000?`);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAutoStream = () => {
    if (autoStreaming) {
      clearInterval(timerRef.current);
      setAutoStreaming(false);
      setStatusMessage('Continuous stream paused.');
    } else {
      setAutoStreaming(true);
      setStatusMessage('Continuous stream active (Packet every 2.5s)...');
      timerRef.current = setInterval(() => {
        const randHr = Math.round((70 + Math.random() * 8) * 10) / 10;
        const randSpo2 = Math.round((97 + Math.random() * 2) * 10) / 10;
        const randTemp = Math.round((36.5 + Math.random() * 0.4) * 100) / 100;
        sendScenario('Continuous Stream', {
          heart_rate: randHr,
          spo2: randSpo2,
          temperature: randTemp,
        });
      }, 2500);
    }
  };

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.7)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px',
    }}>
      <div className="glass-panel-elevated" style={{
        maxWidth: '560px',
        width: '100%',
        padding: '28px',
        position: 'relative',
        border: '1px solid var(--border-active)',
      }}>
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
          }}
        >
          <X size={22} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, var(--cyan-500), var(--blue-600))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
          }}>
            <Zap size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
              ESP32 IoT Sensor Simulator
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Simulates live Wi-Fi HTTP POST payloads for <strong>{activeResident?.full_name || 'Resident #1'}</strong>
            </p>
          </div>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '14px 0 20px 0', lineHeight: 1.5 }}>
          Test the entire pipeline in real-time. Triggering any event below sends an HTTP JSON packet to{' '}
          <code style={{ background: '#0f172a', padding: '2px 6px', borderRadius: '4px', color: 'var(--cyan-400)' }}>
            POST /api/sensor-data
          </code>, updating charts, ML anomaly scores, and emergency alerts instantly!
        </p>

        {/* Preset Buttons Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px' }}>
          {/* Normal */}
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => sendScenario('Normal Rhythm', {
              heart_rate: 72.0,
              spo2: 98.2,
              temperature: 36.6,
              motion_magnitude: 1.02,
              posture_state: 'sitting',
              fall_detected: false,
            })}
            style={{ justifyContent: 'flex-start', padding: '12px' }}
          >
            <Activity size={18} color="var(--emerald-400)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Normal Rhythm</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>72 BPM | 98% SpO2</div>
            </div>
          </button>

          {/* Fall Event */}
          <button
            className="btn btn-danger"
            disabled={loading}
            onClick={() => sendScenario('FALL IMPACT EVENT', {
              heart_rate: 114.0,
              spo2: 95.0,
              temperature: 36.6,
              accel_x: 2.3,
              accel_y: 2.5,
              accel_z: 0.4,
              gyro_x: 45.0,
              gyro_y: 60.0,
              motion_magnitude: 3.42,
              posture_state: 'sudden_impact',
              fall_detected: true,
            })}
            style={{ justifyContent: 'flex-start', padding: '12px' }}
          >
            <AlertTriangle size={18} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Trigger Fall Shock</div>
              <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>3.42g Impact Spike</div>
            </div>
          </button>

          {/* Tachycardia */}
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => sendScenario('Severe Tachycardia', {
              heart_rate: 134.0,
              spo2: 94.5,
              temperature: 36.8,
              motion_magnitude: 1.1,
              posture_state: 'sitting',
            })}
            style={{ justifyContent: 'flex-start', padding: '12px' }}
          >
            <Heart size={18} color="var(--rose-400)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Tachycardia Episode</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>134 BPM (Elevated)</div>
            </div>
          </button>

          {/* Hypoxemia */}
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => sendScenario('Critical Hypoxemia', {
              heart_rate: 102.0,
              spo2: 86.5,
              temperature: 36.5,
              motion_magnitude: 0.95,
              posture_state: 'lying',
            })}
            style={{ justifyContent: 'flex-start', padding: '12px' }}
          >
            <Wind size={18} color="var(--cyan-400)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>SpO2 Desaturation</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>86.5% (Oxygen Drop)</div>
            </div>
          </button>

          {/* High Fever */}
          <button
            className="btn btn-secondary"
            disabled={loading}
            onClick={() => sendScenario('High Fever Spike', {
              heart_rate: 106.0,
              spo2: 96.0,
              temperature: 39.4,
              motion_magnitude: 0.98,
              posture_state: 'lying',
            })}
            style={{ justifyContent: 'flex-start', padding: '12px' }}
          >
            <Thermometer size={18} color="var(--amber-400)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Fever / Pyrexia</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>39.4°C (High Temp)</div>
            </div>
          </button>

          {/* Continuous Toggle */}
          <button
            className={`btn ${autoStreaming ? 'btn-primary' : 'btn-secondary'}`}
            onClick={handleToggleAutoStream}
            style={{ justifyContent: 'flex-start', padding: '12px' }}
          >
            <Play size={18} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                {autoStreaming ? 'Stop Auto-Stream' : 'Auto-Stream (2.5s)'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {autoStreaming ? 'Streaming active' : 'Continuous test'}
              </div>
            </div>
          </button>
        </div>

        {/* Live Status Feedback */}
        {statusMessage && (
          <div style={{
            padding: '10px 14px',
            background: 'rgba(15, 23, 42, 0.9)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-main)',
            wordBreak: 'break-all',
          }}>
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
