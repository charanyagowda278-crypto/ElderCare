import React, { useState, useEffect } from 'react';
import { 
  Calendar, Clock, User, Stethoscope, MessageSquare, 
  Send, Plus, CheckCircle2, AlertCircle, RefreshCw, X
} from 'lucide-react';
import api from '../services/api';

export default function AppointmentsPage({ activeResident, currentUser }) {
  const [activeTab, setActiveTab] = useState('appointments'); // appointments, messages
  const [appointments, setAppointments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apptModalOpen, setApptModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // New appointment form state
  const [apptForm, setApptForm] = useState({
    doctor_name: activeResident?.doctor_name || 'Dr. William Mitchell, MD',
    doctor_specialty: 'Geriatric Medicine',
    appointment_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0], // 3 days from now
    appointment_time: '10:30 AM',
    reason_for_visit: 'Quarterly geriatric health evaluation and cardiac review',
    consultation_details: 'Routine examination of blood pressure and joint mobility.',
    doctor_recommendations: 'Maintain current medication regimen and supervised courtyard walks.'
  });

  // Message form state
  const [msgSubject, setMsgSubject] = useState('');
  const [msgContent, setMsgContent] = useState('');

  const loadData = async () => {
    if (!activeResident?.id) return;
    setLoading(true);
    try {
      const appts = await api.getDoctorAppointments(activeResident.id);
      setAppointments(appts || []);
      const msgs = await api.getResidentMessages(activeResident.id);
      setMessages(msgs || []);
    } catch (err) {
      console.warn('Could not load appointments or messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeResident?.id]);

  const handleScheduleAppt = async (e) => {
    e.preventDefault();
    if (!activeResident?.id) return;
    setSubmitting(true);
    try {
      await api.scheduleDoctorAppointment({
        resident_id: activeResident.id,
        ...apptForm
      });
      setApptModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to schedule doctor appointment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeResident?.id || !msgSubject.trim() || !msgContent.trim()) return;
    setSubmitting(true);
    try {
      await api.sendFamilyMessage({
        resident_id: activeResident.id,
        subject: msgSubject,
        message: msgContent
      });
      setMsgSubject('');
      setMsgContent('');
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to send message');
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
            background: 'rgba(16, 185, 129, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--emerald-400)',
          }}>
            <Stethoscope size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Doctor Appointments & Family Communication
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
              Manage clinical checkups for {activeResident?.full_name} and maintain secure messaging between families and caregivers.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setApptModalOpen(true)}
            className="btn btn-primary btn-sm"
            style={{ gap: '6px' }}
          >
            <Plus size={15} />
            <span>Schedule Checkup</span>
          </button>
          <button
            onClick={loadData}
            className="btn btn-secondary btn-sm"
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs: Appointments vs Messages */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={() => setActiveTab('appointments')}
          style={{
            padding: '8px 18px',
            borderRadius: 'var(--radius-sm)',
            border: activeTab === 'appointments' ? '1px solid var(--cyan-400)' : '1px solid var(--border-subtle)',
            background: activeTab === 'appointments' ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255, 255, 255, 0.03)',
            color: activeTab === 'appointments' ? 'var(--cyan-300)' : 'var(--text-secondary)',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Calendar size={16} />
          <span>Doctor Appointments ({appointments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('messages')}
          style={{
            padding: '8px 18px',
            borderRadius: 'var(--radius-sm)',
            border: activeTab === 'messages' ? '1px solid var(--cyan-400)' : '1px solid var(--border-subtle)',
            background: activeTab === 'messages' ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255, 255, 255, 0.03)',
            color: activeTab === 'messages' ? 'var(--cyan-300)' : 'var(--text-secondary)',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <MessageSquare size={16} />
          <span>Family - Caregiver Messages ({messages.length})</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* SUB-TAB 1: DOCTOR APPOINTMENTS                                 */}
      {/* ============================================================== */}
      {activeTab === 'appointments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {appointments.length === 0 ? (
            <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <Calendar size={36} color="var(--emerald-400)" style={{ margin: '0 auto 12px auto', display: 'block' }} />
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                No Upcoming Appointments Scheduled
              </h4>
              <p style={{ fontSize: '0.82rem', marginTop: '4px' }}>
                Click 'Schedule Checkup' to book a consultation with the attending physician.
              </p>
            </div>
          ) : (
            appointments.map((appt) => {
              const isScheduled = appt.status === 'Scheduled';
              const isCompleted = appt.status === 'Completed';

              return (
                <div
                  key={appt.id}
                  className="glass-panel"
                  style={{
                    padding: '20px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    borderLeft: isScheduled ? '4px solid var(--emerald-400)' : '4px solid var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                          {appt.doctor_name}
                        </span>
                        <span className="badge badge-normal" style={{ fontSize: '0.72rem' }}>
                          {appt.doctor_specialty}
                        </span>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: isScheduled ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                          color: isScheduled ? '#34d399' : 'var(--text-muted)'
                        }}>
                          {appt.status.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--cyan-400)', marginTop: '2px' }}>
                        Date: <strong>{appt.appointment_date}</strong> at <strong>{appt.appointment_time}</strong> • Resident: {appt.resident_name || activeResident?.full_name}
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', fontSize: '0.84rem', color: 'var(--text-main)' }}>
                    <strong>Reason for Consultation:</strong> {appt.reason_for_visit}
                  </div>

                  {appt.consultation_details && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <strong>Clinical Notes:</strong> {appt.consultation_details}
                    </div>
                  )}

                  {appt.doctor_recommendations && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--emerald-400)' }}>
                      <strong>Doctor Recommendations:</strong> {appt.doctor_recommendations}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 2: FAMILY - CAREGIVER MESSAGES                         */}
      {/* ============================================================== */}
      {activeTab === 'messages' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px' }}>
          {/* Messages Thread */}
          <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              Communication Thread for {activeResident?.full_name}
            </h4>

            {messages.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No messages exchanged yet. Send a note using the form.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
                {messages.map((m) => {
                  const isFamily = m.sender_role === 'family';

                  return (
                    <div
                      key={m.id}
                      style={{
                        padding: '12px 16px',
                        borderRadius: 'var(--radius-sm)',
                        background: isFamily ? 'rgba(14, 165, 233, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                        border: isFamily ? '1px solid rgba(14, 165, 233, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <span style={{ fontWeight: 700, color: isFamily ? 'var(--cyan-300)' : 'var(--emerald-400)' }}>
                          {m.sender_name} ({m.sender_role.toUpperCase()})
                        </span>
                        <span>{new Date(m.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                      </div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '4px' }}>
                        {m.subject}
                      </div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '4px 0 0 0', lineHeight: 1.5 }}>
                        {m.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Send Message Form */}
          <div className="glass-panel" style={{ padding: '20px' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Send a Note or Inquiry
            </h4>

            <form onSubmit={handleSendMessage} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Subject *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Afternoon visit update or hydration check"
                  value={msgSubject}
                  onChange={(e) => setMsgSubject(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Message Details *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type your message here..."
                  value={msgContent}
                  onChange={(e) => setMsgContent(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.84rem' }}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary"
                style={{ gap: '6px', justifyContent: 'center' }}
              >
                <Send size={14} />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Checkup Modal */}
      {apptModalOpen && (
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
          <div className="glass-panel" style={{ width: '100%', maxWidth: '540px', padding: '26px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-active)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Stethoscope size={20} color="var(--emerald-400)" />
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
                  Schedule Doctor Appointment
                </h3>
              </div>
              <button onClick={() => setApptModalOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleScheduleAppt} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Doctor Name</label>
                  <input
                    type="text"
                    required
                    value={apptForm.doctor_name}
                    onChange={(e) => setApptForm(p => ({ ...p, doctor_name: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Specialty</label>
                  <input
                    type="text"
                    value={apptForm.doctor_specialty}
                    onChange={(e) => setApptForm(p => ({ ...p, doctor_specialty: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Appointment Date</label>
                  <input
                    type="date"
                    required
                    value={apptForm.appointment_date}
                    onChange={(e) => setApptForm(p => ({ ...p, appointment_date: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Time</label>
                  <input
                    type="text"
                    value={apptForm.appointment_time}
                    onChange={(e) => setApptForm(p => ({ ...p, appointment_time: e.target.value }))}
                    className="form-input"
                    style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Reason for Visit *</label>
                <input
                  type="text"
                  required
                  value={apptForm.reason_for_visit}
                  onChange={(e) => setApptForm(p => ({ ...p, reason_for_visit: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Doctor Recommendations / Clinical Directives</label>
                <textarea
                  rows={2}
                  value={apptForm.doctor_recommendations}
                  onChange={(e) => setApptForm(p => ({ ...p, doctor_recommendations: e.target.value }))}
                  className="form-input"
                  style={{ width: '100%', padding: '8px 10px', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setApptModalOpen(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">{submitting ? 'Saving...' : 'Book Appointment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
