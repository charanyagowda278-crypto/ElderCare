import React, { useState, useEffect } from 'react';
import { FileText, Printer, Plus, Calendar, CheckCircle2, AlertTriangle } from 'lucide-react';
import api from '../services/api';

export default function ReportsPage({ activeResident }) {
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [reportType, setReportType] = useState('DAILY');
  const [doctorNotes, setDoctorNotes] = useState('');

  const loadReports = async () => {
    try {
      const data = await api.getReports(activeResident?.id);
      setReports(data || []);
      if (data && data.length > 0 && !selectedReport) {
        setSelectedReport(data[0]);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
    }
  };

  useEffect(() => {
    loadReports();
  }, [activeResident?.id]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!activeResident) return;
    setGenerating(true);
    try {
      const newRep = await api.generateReport({
        resident_id: activeResident.id,
        report_type: reportType,
        doctor_notes: doctorNotes,
      });
      setDoctorNotes('');
      await loadReports();
      setSelectedReport(newRep);
    } catch (err) {
      alert(`Report generation failed: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
            Clinical Telemetry & Health Status Reports
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Automated health surveillance summaries for attending physicians and caregivers
          </p>
        </div>

        {selectedReport && (
          <button
            onClick={handlePrint}
            className="btn btn-secondary btn-sm"
          >
            <Printer size={15} />
            <span>Print / Save as PDF</span>
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        {/* Left Column: Generate Form & List of Reports */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Generator Card */}
          <form onSubmit={handleGenerate} className="glass-panel" style={{ padding: '22px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Generate New Telemetry Report
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Report Interval
                </label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                  className="form-input"
                >
                  <option value="DAILY">Daily Summary (24h Window)</option>
                  <option value="WEEKLY">Weekly Surveillance (7-Day Trend)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  Caregiver / Physician Clinical Note (Optional)
                </label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="e.g. Blood pressure stabilized. Resident sleeping soundly."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <button
                type="submit"
                disabled={generating}
                className="btn btn-primary btn-sm"
                style={{ width: '100%', marginTop: '6px' }}
              >
                <Plus size={15} />
                <span>{generating ? 'Compiling Telemetry...' : 'Generate Clinical Report'}</span>
              </button>
            </div>
          </form>

          {/* Past Reports List */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
              Generated Document History
            </h4>

            {reports.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>
                No reports generated yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {reports.map((rep) => {
                  const isSelected = selectedReport?.id === rep.id;
                  return (
                    <button
                      key={rep.id}
                      onClick={() => setSelectedReport(rep)}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-sm)',
                        background: isSelected ? 'rgba(14, 165, 233, 0.15)' : 'rgba(15, 23, 42, 0.5)',
                        border: isSelected ? '1px solid var(--border-active)' : '1px solid var(--border-subtle)',
                        color: 'var(--text-main)',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isSelected ? 'var(--cyan-400)' : 'var(--text-main)' }}>
                        {rep.report_title}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {new Date(rep.generated_at).toLocaleDateString()} • Status: {rep.overall_status}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Selected Report Document Printable View */}
        <div>
          {selectedReport ? (
            <div className="glass-panel" style={{
              padding: '36px',
              background: '#0d1527',
              border: '1px solid var(--border-active)',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
            }}>
              {/* Report Header */}
              <div style={{ borderBottom: '2px solid var(--border-subtle)', paddingBottom: '20px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--cyan-400)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      CareGuard Healthcare Telemetry Surveillance
                    </span>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '4px' }}>
                      {selectedReport.report_title}
                    </h2>
                  </div>
                  <span className={`badge badge-${selectedReport.overall_status.toLowerCase()}`}>
                    {selectedReport.overall_status.replace('_', ' ')}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '20px', fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '10px' }}>
                  <div>Resident: <strong style={{ color: 'var(--text-main)' }}>{selectedReport.resident_name}</strong></div>
                  <div>Generated: <strong style={{ color: 'var(--text-main)' }}>{new Date(selectedReport.generated_at).toLocaleString()}</strong></div>
                  <div>Type: <strong style={{ color: 'var(--text-main)' }}>{selectedReport.report_type}</strong></div>
                </div>
              </div>

              {/* Vitals KPI Aggregate Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
                <div style={{ padding: '16px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Heart Rate Statistics</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f43f5e', margin: '4px 0' }}>
                    {selectedReport.avg_heart_rate} <span style={{ fontSize: '0.8rem' }}>BPM Avg</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Range: {selectedReport.min_heart_rate} – {selectedReport.max_heart_rate} BPM
                  </div>
                </div>

                <div style={{ padding: '16px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SpO2 Oxygen Saturation</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0ea5e9', margin: '4px 0' }}>
                    {selectedReport.avg_spo2}% <span style={{ fontSize: '0.8rem' }}>Mean</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Lowest Reading: {selectedReport.min_spo2}%
                  </div>
                </div>

                <div style={{ padding: '16px', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Safety & Anomaly Log</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: selectedReport.fall_events_count > 0 ? '#ef4444' : 'var(--emerald-400)', margin: '4px 0' }}>
                    {selectedReport.fall_events_count} <span style={{ fontSize: '0.8rem' }}>Falls</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {selectedReport.total_anomalies} ML Anomalies Logged
                  </div>
                </div>
              </div>

              {/* Summary Text */}
              <div style={{ marginBottom: '22px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
                  Automated Clinical Telemetry Synthesis
                </h4>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, background: 'rgba(15, 23, 42, 0.5)', padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                  {selectedReport.summary_text}
                </p>
              </div>

              {/* Physician Notes */}
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
                  Physician Orders & Action Directives
                </h4>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.6, background: 'rgba(15, 23, 42, 0.5)', padding: '16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                  {selectedReport.doctor_notes || 'No specific modifications to elder care routine indicated.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              Select a report from the left to view the clinical document.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
