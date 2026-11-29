import React from 'react';
import { Move, AlertTriangle, Compass, CheckCircle2, Zap } from 'lucide-react';
import VitalsChart from '../components/VitalsChart';

export default function ActivityMonitoringPage({
  activeResident,
  latestTelemetry,
  liveStream = [],
  onOpenSimulator,
}) {
  const ax = latestTelemetry?.accel_x ?? 0.05;
  const ay = latestTelemetry?.accel_y ?? 0.85;
  const az = latestTelemetry?.accel_z ?? 0.50;
  
  const gx = latestTelemetry?.gyro_x ?? 0.0;
  const gy = latestTelemetry?.gyro_y ?? 0.0;
  const gz = latestTelemetry?.gyro_z ?? 0.0;
  
  const mag = latestTelemetry?.motion_magnitude ?? 1.0;
  const posture = latestTelemetry?.posture_state ?? 'sitting';
  const fall = latestTelemetry?.fall_detected ?? false;

  const getPostureBadge = () => {
    switch (posture) {
      case 'sudden_impact':
        return <span className="badge badge-high_attention">Sudden Impact Detected</span>;
      case 'lying':
        return <span className="badge badge-needs_attention">Lying in Bed / Floor</span>;
      case 'walking':
        return <span className="badge badge-normal">Active Walking</span>;
      default:
        return <span className="badge badge-normal">Sitting / Resting</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
            Activity & Movement Kinematics (MPU6050)
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Tri-axial accelerometer, angular gyroscope, and real-time fall impact detection for <strong>{activeResident?.full_name}</strong>
          </p>
        </div>

        <button
          onClick={onOpenSimulator}
          className="btn btn-primary btn-sm"
        >
          <Zap size={15} />
          <span>Simulate Fall Event</span>
        </button>
      </div>

      {/* Fall Emergency Banner */}
      {fall && (
        <div style={{
          padding: '18px 24px',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(239, 68, 68, 0.25)',
          border: '1px solid rgba(239, 68, 68, 0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          animation: 'pulse-danger 2s infinite ease-in-out',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <AlertTriangle size={32} color="#ef4444" />
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fca5a5' }}>
                CRITICAL: SUDDEN FALL IMPACT DETECTED
              </div>
              <div style={{ fontSize: '0.85rem', color: '#f8fafc', opacity: 0.9 }}>
                Acceleration vector surged to <strong>{mag.toFixed(2)}g</strong> (Threshold: 2.65g) with posture change. Immediate caregiver assistance required.
              </div>
            </div>
          </div>
          <span className="badge badge-high_attention" style={{ fontSize: '0.85rem', padding: '6px 14px' }}>
            HIGH ATTENTION
          </span>
        </div>
      )}

      {/* Top 3 Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
        {/* Motion Magnitude */}
        <div className="glass-panel" style={{ padding: '24px', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Total Motion Vector Magnitude |A|
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', margin: '12px 0' }}>
            <span style={{ fontSize: '2.8rem', fontWeight: 800, color: 'var(--text-main)' }}>
              {mag.toFixed(2)}
            </span>
            <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>g</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Resting baseline: ~1.00g (Earth gravity) | Impact threshold: &gt; 2.65g
          </div>
        </div>

        {/* Posture State */}
        <div className="glass-panel" style={{ padding: '24px', borderLeft: '4px solid #0ea5e9' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Current Posture Classification
          </div>
          <div style={{ margin: '14px 0' }}>
            {getPostureBadge()}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Orientation derived from vertical static gravity alignment on Z-axis
          </div>
        </div>

        {/* Fall Safety Status */}
        <div className="glass-panel" style={{ padding: '24px', borderLeft: `4px solid ${fall ? '#ef4444' : '#10b981'}` }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Fall Detection Engine Status
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '14px 0' }}>
            {fall ? (
              <AlertTriangle size={24} color="#ef4444" />
            ) : (
              <CheckCircle2 size={24} color="#10b981" />
            )}
            <span style={{ fontSize: '1.2rem', fontWeight: 700, color: fall ? '#ef4444' : '#10b981' }}>
              {fall ? 'FALL INCIDENT ACTIVE' : 'NO FALL DETECTED'}
            </span>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Real-time heuristic & ML edge filter monitoring MPU6050
          </div>
        </div>
      </div>

      {/* Accelerometer & Gyroscope 3-Axis Readout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Accelerometer */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
            Tri-Axial Linear Acceleration (g-force)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--rose-400)', fontWeight: 600 }}>X-Axis (Lateral Tilt)</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{ax > 0 ? `+${ax.toFixed(3)}` : ax.toFixed(3)} g</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(Math.abs(ax) * 50, 100)}%`, height: '100%', background: 'var(--rose-400)' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--emerald-400)', fontWeight: 600 }}>Y-Axis (Longitudinal / Forward)</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{ay > 0 ? `+${ay.toFixed(3)}` : ay.toFixed(3)} g</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(Math.abs(ay) * 50, 100)}%`, height: '100%', background: 'var(--emerald-400)' }} />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                <span style={{ color: 'var(--cyan-400)', fontWeight: 600 }}>Z-Axis (Vertical Gravity Alignment)</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{az > 0 ? `+${az.toFixed(3)}` : az.toFixed(3)} g</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(Math.abs(az) * 50, 100)}%`, height: '100%', background: 'var(--cyan-400)' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Gyroscope */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
            Angular Velocity Gyroscope (°/s)
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginTop: '10px' }}>
            <div style={{
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(15, 23, 42, 0.7)',
              textAlign: 'center',
              border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Roll (Gyro X)</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-main)', margin: '8px 0' }}>
                {gx.toFixed(1)}°
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>deg/sec</div>
            </div>

            <div style={{
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(15, 23, 42, 0.7)',
              textAlign: 'center',
              border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Pitch (Gyro Y)</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-main)', margin: '8px 0' }}>
                {gy.toFixed(1)}°
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>deg/sec</div>
            </div>

            <div style={{
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(15, 23, 42, 0.7)',
              textAlign: 'center',
              border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Yaw (Gyro Z)</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-main)', margin: '8px 0' }}>
                {gz.toFixed(1)}°
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>deg/sec</div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Motion Magnitude Waveform Chart */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
          Real-Time Motion Magnitude Intensity Timeline
        </h3>

        <VitalsChart
          data={liveStream}
          metricKey="motion_magnitude"
          label="Acceleration Magnitude Vector |A|"
          unit="g"
          lineColor="#f59e0b"
          minVal={0.5}
          maxVal={4.0}
          height={180}
        />
      </div>
    </div>
  );
}
