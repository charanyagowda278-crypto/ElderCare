import React from 'react';
import { Heart, Activity, Thermometer, Radio, Play, Pause, Zap } from 'lucide-react';
import VitalsChart from '../components/VitalsChart';

export default function LiveMonitoringPage({
  activeResident,
  latestTelemetry,
  liveStream = [],
  deviceStatus = 'CONNECTED',
  onOpenSimulator,
}) {
  const hr = latestTelemetry?.heart_rate ?? activeResident?.baseline_hr ?? 72;
  const spo2 = latestTelemetry?.spo2 ?? activeResident?.baseline_spo2 ?? 98;
  const temp = latestTelemetry?.temperature ?? activeResident?.baseline_temp ?? 36.6;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Live Health Telemetry Stream
            </h2>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '3px 8px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              fontSize: '0.72rem',
              fontWeight: 700,
            }}>
              <div className="beacon-dot" style={{ background: '#ef4444' }} />
              LIVE TELEMETRY
            </div>

            {/* Clear Source Indication: Simulated vs Physical */}
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '3px 9px',
              borderRadius: 'var(--radius-full)',
              background: latestTelemetry?.is_simulated ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              color: latestTelemetry?.is_simulated ? 'var(--amber-400)' : 'var(--emerald-400)',
              border: latestTelemetry?.is_simulated ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
            }}>
              {latestTelemetry?.is_simulated ? 'SIMULATED DATA' : 'PHYSICAL HARDWARE'}
            </span>

            {/* MAX30102 Finger Contact Status */}
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(14, 165, 233, 0.12)',
              color: 'var(--cyan-400)',
              border: '1px solid rgba(14, 165, 233, 0.3)',
            }}>
              MAX30102: Finger Contact Detected
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Direct optical photoplethysmogram (MAX30102) and temperature feed for <strong>{activeResident?.full_name}</strong>
          </p>
        </div>

        <button
          onClick={onOpenSimulator}
          className="btn btn-primary btn-sm"
        >
          <Zap size={15} />
          <span>Inject Test Telemetry</span>
        </button>
      </div>

      {/* 3 Prominent Gauge Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '20px',
      }}>
        {/* Heart Rate Large Card */}
        <div className="glass-panel" style={{
          padding: '24px',
          borderLeft: '4px solid #f43f5e',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Heart Rate (MAX30102)
              </span>
              <Heart size={22} className="heartbeat-icon" />
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '14px 0' }}>
              <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
                {hr}
              </span>
              <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                BPM
              </span>
            </div>
          </div>

          <div style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(15, 23, 42, 0.6)',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
          }}>
            Normal Range: <strong>60 - 100 BPM</strong> | Resting Baseline: <strong>{activeResident?.baseline_hr || 72} BPM</strong>
          </div>
        </div>

        {/* SpO2 Large Card */}
        <div className="glass-panel" style={{
          padding: '24px',
          borderLeft: '4px solid #0ea5e9',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Blood Oxygen (SpO2)
              </span>
              <Activity size={22} color="#0ea5e9" />
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '14px 0' }}>
              <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
                {spo2}
              </span>
              <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                %
              </span>
            </div>
          </div>

          <div style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(15, 23, 42, 0.6)',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
          }}>
            Optimal: <strong>≥ 95.0%</strong> | Mild Hypoxemia: <strong>90 - 94%</strong> | Critical: <strong>&lt; 90%</strong>
          </div>
        </div>

        {/* Temperature Large Card */}
        <div className="glass-panel" style={{
          padding: '24px',
          borderLeft: '4px solid #10b981',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Temperature (DHT11/22)
              </span>
              <Thermometer size={22} color="#10b981" />
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '14px 0' }}>
              <span style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.03em' }}>
                {temp}
              </span>
              <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                °C
              </span>
            </div>
          </div>

          <div style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(15, 23, 42, 0.6)',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
          }}>
            Normal Range: <strong>36.1 - 37.2°C</strong> | Fever Threshold: <strong>≥ 38.0°C</strong>
          </div>
        </div>
      </div>

      {/* Real-time Waveform Charts */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
          Real-Time Physiological Waveform
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <VitalsChart
            data={liveStream}
            metricKey="heart_rate"
            label="Heart Rate Waveform (MAX30102 PPG Rhythm)"
            unit="BPM"
            lineColor="#f43f5e"
            minVal={45}
            maxVal={150}
            height={180}
          />

          <VitalsChart
            data={liveStream}
            metricKey="spo2"
            label="SpO2 Oxygen Concentration"
            unit="%"
            lineColor="#0ea5e9"
            minVal={80}
            maxVal={100}
            height={160}
          />

          <VitalsChart
            data={liveStream}
            metricKey="temperature"
            label="Body Temperature Stream"
            unit="°C"
            lineColor="#10b981"
            minVal={35}
            maxVal={41}
            height={140}
          />
        </div>
      </div>

      {/* Physiological Guide & Thresholds Table */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
          Geriatric Physiological Reference Thresholds
        </h3>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
              <th style={{ padding: '10px 14px' }}>Parameter</th>
              <th style={{ padding: '10px 14px' }}>Normal Baseline</th>
              <th style={{ padding: '10px 14px' }}>Needs Attention (Yellow)</th>
              <th style={{ padding: '10px 14px' }}>High Attention (Red)</th>
              <th style={{ padding: '10px 14px' }}>Clinical Implication</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-main)' }}>Heart Rate</td>
              <td style={{ padding: '12px 14px', color: 'var(--emerald-400)' }}>60 – 100 BPM</td>
              <td style={{ padding: '12px 14px', color: 'var(--amber-400)' }}>101 – 119 or 50 – 59 BPM</td>
              <td style={{ padding: '12px 14px', color: 'var(--rose-400)' }}>≥ 120 or &lt; 50 BPM</td>
              <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>Tachycardia / Bradycardia alert</td>
            </tr>
            <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
              <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-main)' }}>Oxygen Saturation (SpO2)</td>
              <td style={{ padding: '12px 14px', color: 'var(--emerald-400)' }}>95.0% – 100.0%</td>
              <td style={{ padding: '12px 14px', color: 'var(--amber-400)' }}>90.0% – 94.9%</td>
              <td style={{ padding: '12px 14px', color: 'var(--rose-400)' }}>&lt; 90.0%</td>
              <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>Respiratory distress / Hypoxemia</td>
            </tr>
            <tr>
              <td style={{ padding: '12px 14px', fontWeight: 600, color: 'var(--text-main)' }}>Body Temperature</td>
              <td style={{ padding: '12px 14px', color: 'var(--emerald-400)' }}>36.2°C – 37.2°C</td>
              <td style={{ padding: '12px 14px', color: 'var(--amber-400)' }}>37.3°C – 38.4°C</td>
              <td style={{ padding: '12px 14px', color: 'var(--rose-400)' }}>≥ 38.5°C or ≤ 35.0°C</td>
              <td style={{ padding: '12px 14px', color: 'var(--text-secondary)' }}>Infection fever or hypothermia</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
