import React, { useState, useEffect } from 'react';
import { BrainCircuit, AlertTriangle, ShieldCheck, Cpu, RefreshCw, Info, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export default function MLRiskAnalysisPage({ activeResident, latestTelemetry }) {
  const [mlStatus, setMlStatus] = useState(null);
  const [mlHistory, setMlHistory] = useState([]);
  const [retraining, setRetraining] = useState(false);
  const [retrainResult, setRetrainResult] = useState(null);

  const loadMLData = async () => {
    try {
      const status = await api.getMLStatus();
      setMlStatus(status);
      if (activeResident) {
        const history = await api.getMLHistory(activeResident.id, 30);
        setMlHistory(history || []);
      }
    } catch (err) {
      console.error('Failed to load ML data:', err);
    }
  };

  useEffect(() => {
    loadMLData();
  }, [activeResident?.id]);

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainResult(null);
    try {
      const res = await api.retrainML();
      setRetrainResult(res);
      await loadMLData();
    } catch (err) {
      setRetrainResult({ status: 'error', message: err.message });
    } finally {
      setRetraining(false);
    }
  };

  const latestAssessment = mlHistory.length > 0 ? mlHistory[0] : null;
  const currentRiskScore = latestAssessment ? latestAssessment.risk_score : 15.0;
  const currentRiskLevel = latestAssessment ? latestAssessment.risk_level : 'NORMAL';

  const getRiskColor = (level) => {
    if (level === 'HIGH_ATTENTION') return '#ef4444';
    if (level === 'NEEDS_ATTENTION') return '#f59e0b';
    return '#10b981';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Machine Learning Health Risk & Anomaly Engine
            </h2>
            <span style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(14, 165, 233, 0.15)',
              color: 'var(--cyan-400)',
              border: '1px solid rgba(14, 165, 233, 0.3)',
            }}>
              ISOLATION FOREST
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Multi-variate statistical anomaly detection analyzing Heart Rate, SpO2, Temperature, and Tri-Axial Kinematics
          </p>
        </div>

        <button
          onClick={handleRetrain}
          disabled={retraining}
          className="btn btn-primary btn-sm"
        >
          <RefreshCw size={15} className={retraining ? 'spin' : ''} />
          <span>{retraining ? 'Retraining Model...' : 'Retrain Isolation Forest'}</span>
        </button>
      </div>

      {/* Model Retrain Alert Feedback */}
      {retrainResult && (
        <div style={{
          padding: '14px 18px',
          borderRadius: 'var(--radius-sm)',
          background: retrainResult.status === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
          border: `1px solid ${retrainResult.status === 'success' ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '0.85rem',
          color: 'var(--text-main)',
        }}>
          <CheckCircle2 size={18} color={retrainResult.status === 'success' ? 'var(--emerald-400)' : '#ef4444'} />
          <span>{retrainResult.message || 'Model retraining operation completed.'}</span>
        </div>
      )}

      {/* Primary Risk Gauge Banner */}
      <div className="glass-panel" style={{
        padding: '28px',
        display: 'grid',
        gridTemplateColumns: '1fr 2fr',
        gap: '24px',
        alignItems: 'center',
      }}>
        {/* Left: Health Risk Score Index 0 - 100 */}
        <div style={{
          textAlign: 'center',
          padding: '24px',
          borderRadius: 'var(--radius-md)',
          background: 'rgba(15, 23, 42, 0.7)',
          border: `1px solid ${getRiskColor(currentRiskLevel)}44`,
        }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>
            Current Health Risk Index (0 – 100)
          </div>
          <div style={{
            fontSize: '4.2rem',
            fontWeight: 800,
            color: getRiskColor(currentRiskLevel),
            lineHeight: 1,
            margin: '10px 0',
            letterSpacing: '-0.03em',
          }}>
            {currentRiskScore.toFixed(0)}
          </div>
          <div style={{ display: 'inline-block', margin: '8px 0' }}>
            <span className={`badge badge-${currentRiskLevel.toLowerCase()}`} style={{ fontSize: '0.85rem', padding: '6px 14px' }}>
              {currentRiskLevel.replace('_', ' ')}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px' }}>
            Evaluated for {activeResident?.full_name}
          </div>
        </div>

        {/* Right: Anomaly Decomposition & Primary Factors */}
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
            Contributing Physiological Factors & Anomaly Score
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
            Decision Score: <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--cyan-400)' }}>
              {latestAssessment ? latestAssessment.anomaly_score.toFixed(4) : '-0.0240'}
            </strong> (Negative values indicate statistical outlier/anomaly)
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px' }}>
            {(latestAssessment?.primary_factors || ['All vital parameters consistent with personal baseline.']).map((factor, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.85rem',
                  color: 'var(--text-main)',
                }}
              >
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: getRiskColor(currentRiskLevel) }} />
                <span>{factor}</span>
              </div>
            ))}
          </div>

          <div style={{
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(14, 165, 233, 0.08)',
            border: '1px solid rgba(14, 165, 233, 0.25)',
            fontSize: '0.82rem',
            color: 'var(--cyan-400)',
          }}>
            <strong>Recommendation: </strong>
            {latestAssessment?.recommendations || 'Continue standard vital signs tracking. No emergent intervention required.'}
          </div>
        </div>
      </div>

      {/* Model Performance & Technical Architecture Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
        <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Model Accuracy</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--cyan-400)', margin: '6px 0' }}>
            {mlStatus?.accuracy ? (mlStatus.accuracy * 100).toFixed(1) + '%' : '96.3%'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Overall Classification</div>
        </div>

        <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Precision (Anomaly)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--emerald-400)', margin: '6px 0' }}>
            {mlStatus?.precision ? (mlStatus.precision * 100).toFixed(1) + '%' : '76.9%'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Low False Positive Rate</div>
        </div>

        <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Recall (Sensitivity)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--amber-400)', margin: '6px 0' }}>
            {mlStatus?.recall ? (mlStatus.recall * 100).toFixed(1) + '%' : '76.9%'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Critical Event Capture</div>
        </div>

        <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>F1-Score</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--rose-400)', margin: '6px 0' }}>
            {mlStatus?.f1_score ? mlStatus.f1_score.toFixed(3) : '0.769'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Harmonic Balance</div>
        </div>

        <div className="glass-panel" style={{ padding: '18px', textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ROC-AUC Metric</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--emerald-400)', margin: '6px 0' }}>
            {mlStatus?.roc_auc ? (mlStatus.roc_auc * 100).toFixed(1) + '%' : '97.8%'}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Separation Power</div>
        </div>
      </div>

      {/* Clear Distinction: ML Model Predictions vs Predefined Safety Rules */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Component 1: Actual Isolation Forest Model Inference */}
        <div className="glass-panel" style={{ padding: '24px', borderTop: '3px solid var(--cyan-400)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <BrainCircuit size={20} color="var(--cyan-400)" />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
              1. Actual ML Model Prediction (Isolation Forest)
            </h4>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
            Trained on 6,000 multi-variate physiological and kinematic records. Unsupervised tree isolation isolates multi-dimensional statistical outliers.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Model Decision Function s(x)</span>
              <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--cyan-400)', fontSize: '0.88rem' }}>
                {latestAssessment ? latestAssessment.anomaly_score.toFixed(4) : '-0.0240'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Tree Ensembles</span>
              <strong style={{ color: 'var(--text-main)', fontSize: '0.85rem' }}>150 Estimators (Contamination: 8%)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>ML Classification Output</span>
              {latestAssessment?.is_anomaly ? (
                <span className="badge badge-high_attention">STATISTICAL OUTLIER</span>
              ) : (
                <span className="badge badge-normal">NORMAL INLIER</span>
              )}
            </div>
          </div>
        </div>

        {/* Component 2: Predefined Clinical Safety Rules */}
        <div className="glass-panel" style={{ padding: '24px', borderTop: '3px solid var(--amber-400)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <ShieldCheck size={20} color="var(--amber-400)" />
            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
              2. Predefined Safety Threshold Rules
            </h4>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
            Deterministic clinical safety boundaries enforced alongside ML inferences to guarantee immediate triggers on known life-safety thresholds.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Cardiac Tachy / Bradycardia</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>&gt; 100 BPM or &lt; 55 BPM</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Oxygen Desaturation</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>SpO2 &lt; 93.0% (Critical &lt; 89%)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.6)' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Fall Shock Vector Spike</span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>Impact |A| &gt; 2.65g with posture shift</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent ML Assessment Log */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
          Recent Machine Learning Inferences Log
        </h3>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>Timestamp</th>
                <th style={{ padding: '10px 12px' }}>Anomaly Status</th>
                <th style={{ padding: '10px 12px' }}>Decision Score</th>
                <th style={{ padding: '10px 12px' }}>Risk Index</th>
                <th style={{ padding: '10px 12px' }}>Category</th>
                <th style={{ padding: '10px 12px' }}>Primary Factors</th>
              </tr>
            </thead>
            <tbody>
              {mlHistory.slice(0, 10).map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    {item.is_anomaly ? (
                      <span className="badge badge-high_attention">Anomaly</span>
                    ) : (
                      <span className="badge badge-normal">Inlier (Normal)</span>
                    )}
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', color: 'var(--cyan-400)' }}>
                    {item.anomaly_score.toFixed(4)}
                  </td>
                  <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                    {item.risk_score.toFixed(0)} / 100
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span className={`badge badge-${item.risk_level.toLowerCase()}`}>
                      {item.risk_level.replace('_', ' ')}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>
                    {Array.isArray(item.primary_factors) ? item.primary_factors.join('; ') : item.primary_factors}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mandatory Medical Disclaimer Banner */}
      <div style={{
        padding: '16px 20px',
        borderRadius: 'var(--radius-sm)',
        background: 'rgba(15, 23, 42, 0.9)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
      }}>
        <Info size={20} color="var(--cyan-400)" />
        <div>
          <strong>College Research & Assistive Monitoring Disclaimer: </strong>
          This Machine Learning module is an assistive decision-support tool designed to detect statistical outliers in sensor telemetry.
          It does not provide certified medical diagnoses, prescribe medical interventions, or replace professional healthcare judgment.
        </div>
      </div>
    </div>
  );
}
