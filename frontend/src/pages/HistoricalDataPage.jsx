import React, { useState, useEffect } from 'react';
import { Download, Calendar, Filter, RefreshCw, AlertTriangle, Cpu, Activity, Heart, Thermometer, ShieldCheck } from 'lucide-react';
import VitalsChart from '../components/VitalsChart';
import api from '../services/api';

export default function HistoricalDataPage({ activeResident }) {
  const [days, setDays] = useState(7);
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchHistory = async () => {
    if (!activeResident) return;
    setLoading(true);
    try {
      const data = await api.getResidentHistory(activeResident.id, days, 300);
      setHistoryData(data || []);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [activeResident?.id, days]);

  // Export CSV Helper
  const exportCSV = () => {
    if (!historyData || historyData.length === 0) return;
    const headers = ['Timestamp', 'Heart_Rate_BPM', 'SpO2_Pct', 'Temperature_C', 'Motion_Magnitude_g', 'Posture', 'Fall_Detected', 'Is_Simulated'];
    const rows = historyData.map(d => [
      d.timestamp,
      d.heart_rate,
      d.spo2,
      d.temperature,
      d.motion_magnitude,
      d.posture_state,
      d.fall_detected ? 1 : 0,
      d.is_simulated ? 1 : 0
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `eldercare_${activeResident?.full_name?.toLowerCase().replace(/\s+/g, '_')}_history_${days}d.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compute Summary Statistics
  const computeStats = (key) => {
    if (!historyData.length) return { avg: '--', min: '--', max: '--' };
    const vals = historyData.map(d => d[key]).filter(v => v !== undefined && v !== null);
    if (!vals.length) return { avg: '--', min: '--', max: '--' };
    const avg = (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
    const min = Math.min(...vals).toFixed(1);
    const max = Math.max(...vals).toFixed(1);
    return { avg, min, max };
  };

  const hrStats = computeStats('heart_rate');
  const spo2Stats = computeStats('spo2');
  const tempStats = computeStats('temperature');
  const fallCount = historyData.filter(d => d.fall_detected).length;
  
  // Real vs Simulated breakdown
  const simulatedCount = historyData.filter(d => d.is_simulated).length;
  const physicalCount = historyData.length - simulatedCount;

  // Outlier / Unusual Event Counters
  const hrOutliers = historyData.filter(d => d.heart_rate > 105 || d.heart_rate < 50).length;
  const spo2Outliers = historyData.filter(d => d.spo2 < 93.0).length;
  const tempOutliers = historyData.filter(d => d.temperature > 37.8 || d.temperature < 35.5).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Health Trend Analysis & Longitudinal Analytics
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
            Historical biosignal waveforms, outlier tracking, and telemetry breakdown for <strong>{activeResident?.full_name}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Days Filter: 24h, 7d, 14d, 30d (Daily, Weekly, Monthly) */}
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { val: 1, label: 'Daily (24h)' },
              { val: 7, label: 'Weekly (7d)' },
              { val: 14, label: '14 Days' },
              { val: 30, label: 'Monthly (30d)' },
            ].map(d => (
              <button
                key={d.val}
                onClick={() => setDays(d.val)}
                className={`btn btn-sm ${days === d.val ? 'btn-primary' : 'btn-secondary'}`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Sync Button */}
          <button onClick={fetchHistory} className="btn btn-secondary btn-sm" title="Refresh Telemetry">
            <RefreshCw size={15} className={loading ? "spin" : ""} />
          </button>

          {/* Export CSV */}
          <button onClick={exportCSV} className="btn btn-secondary btn-sm" title="Export CSV Data">
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Telemetry Source Verification Bar (PART 10 Requirement) */}
      <div className="glass-panel" style={{
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        background: 'rgba(15, 23, 42, 0.7)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Cpu size={18} color="var(--cyan-400)" />
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Data Source Verification ({days}-Day Scope):
          </span>
          <span style={{ fontSize: '0.82rem', color: 'var(--emerald-400)', fontWeight: 600 }}>
            Physical Hardware Packets: {physicalCount}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>|</span>
          <span style={{ fontSize: '0.82rem', color: 'var(--amber-400)', fontWeight: 600 }}>
            Simulated Telemetry Packets: {simulatedCount}
          </span>
        </div>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          Total Stored Points: {historyData.length}
        </span>
      </div>

      {/* Summary KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Heart Rate (Avg / Range)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f43f5e' }}>
            {hrStats.avg} <span style={{ fontSize: '0.85rem' }}>BPM</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Min: {hrStats.min} • Max: {hrStats.max} BPM</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>SpO2 Mean Saturation</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0ea5e9' }}>
            {spo2Stats.avg}%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Lowest Recorded: {spo2Stats.min}%</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Average Body Temp</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#10b981' }}>
            {tempStats.avg}°C
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Range: {tempStats.min} – {tempStats.max}°C</div>
        </div>

        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Fall / Impact Incidents</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 800, color: fallCount > 0 ? '#ef4444' : 'var(--emerald-400)' }}>
            {fallCount}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Over past {days} day(s)</div>
        </div>
      </div>

      {/* Outlier & Unusual Trend Warnings */}
      {(hrOutliers > 0 || spo2Outliers > 0 || tempOutliers > 0 || fallCount > 0) && (
        <div className="glass-panel" style={{ padding: '16px 20px', borderLeft: '4px solid #f59e0b', background: 'rgba(245, 158, 11, 0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <AlertTriangle size={18} color="#f59e0b" />
            <strong style={{ fontSize: '0.9rem', color: '#fbbf24' }}>Longitudinal Outlier & Threshold Highlights ({days} Days)</strong>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {hrOutliers > 0 && <span>Pulse Outliers (&gt;105 or &lt;50 BPM): <strong style={{ color: '#f87171' }}>{hrOutliers} readings</strong></span>}
            {spo2Outliers > 0 && <span>Low SpO2 Episodes (&lt;93%): <strong style={{ color: '#38bdf8' }}>{spo2Outliers} readings</strong></span>}
            {tempOutliers > 0 && <span>Febrile / Subnormal Temp (&gt;37.8°C): <strong style={{ color: '#fbbf24' }}>{tempOutliers} readings</strong></span>}
            {fallCount > 0 && <span>High Impact Posture Shocks: <strong style={{ color: '#ef4444' }}>{fallCount} events</strong></span>}
          </div>
        </div>
      )}

      {/* Historical Longitudinal Charts */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
          Heart Rate Longitudinal Progression (MAX30102)
        </h3>
        <VitalsChart
          data={historyData}
          metricKey="heart_rate"
          label="Heart Rate (BPM over Time)"
          unit="BPM"
          lineColor="#f43f5e"
          minVal={45}
          maxVal={140}
          height={180}
        />
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
          Oxygen Saturation (SpO2) Stability
        </h3>
        <VitalsChart
          data={historyData}
          metricKey="spo2"
          label="Oxygen Saturation (% over Time)"
          unit="%"
          lineColor="#0ea5e9"
          minVal={85}
          maxVal={100}
          height={160}
        />
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
          Motion Vector Activity Intensity & Accelerometer (MPU6050)
        </h3>
        <VitalsChart
          data={historyData}
          metricKey="motion_magnitude"
          label="Acceleration Magnitude |A| (g)"
          unit="g"
          lineColor="#f59e0b"
          minVal={0.5}
          maxVal={3.5}
          height={160}
        />
      </div>
    </div>
  );
}
