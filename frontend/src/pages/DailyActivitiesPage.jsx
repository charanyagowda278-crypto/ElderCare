import React, { useState, useEffect } from 'react';
import { 
  Calendar, Clock, CheckCircle2, XCircle, AlertCircle, 
  PlusCircle, Users, Activity, Sparkles, Filter, RefreshCw 
} from 'lucide-react';
import api from '../services/api';

export default function DailyActivitiesPage({ activeResident, currentUser }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Date filter: default to today
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'weekly'

  // Modal / Form state for scheduling new activity
  const [showAddModal, setShowAddModal] = useState(false);
  const [newActivityName, setNewActivityName] = useState('Morning Courtyard Walk');
  const [newCategory, setNewCategory] = useState('Physical Exercise');
  const [newScheduledTime, setNewScheduledTime] = useState('09:00 AM');
  const [newObservations, setNewObservations] = useState('');

  // Attendance recording modal state
  const [editingActivity, setEditingActivity] = useState(null);
  const [attendanceStatus, setAttendanceStatus] = useState('Attended');
  const [reasonNonAttendance, setReasonNonAttendance] = useState('');
  const [caregiverNotes, setCaregiverNotes] = useState('');

  const loadActivities = async () => {
    if (!activeResident?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getResidentActivities(
        activeResident.id, 
        viewMode === 'daily' ? selectedDate : null,
        viewMode === 'weekly' ? 7 : null
      );
      setActivities(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load activity schedules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [activeResident?.id, selectedDate, viewMode]);

  const handleCreateActivity = async (e) => {
    e.preventDefault();
    if (!activeResident?.id) return;
    try {
      await api.createActivity({
        resident_id: activeResident.id,
        activity_name: newActivityName,
        category: newCategory,
        scheduled_time: newScheduledTime,
        activity_date: selectedDate,
        status: 'Scheduled',
        caregiver_observations: newObservations
      });
      setSuccessMsg(`Activity '${newActivityName}' scheduled successfully.`);
      setShowAddModal(false);
      setNewObservations('');
      loadActivities();
    } catch (err) {
      setError(err.message || 'Failed to schedule activity.');
    }
  };

  const handleUpdateAttendance = async (e) => {
    e.preventDefault();
    if (!editingActivity) return;
    try {
      await api.updateActivityAttendance(editingActivity.id, {
        status: attendanceStatus,
        reason_non_attendance: attendanceStatus === 'Did Not Attend' ? reasonNonAttendance : null,
        caregiver_observations: caregiverNotes
      });
      setSuccessMsg(`Attendance updated for '${editingActivity.activity_name}'.`);
      setEditingActivity(null);
      setReasonNonAttendance('');
      setCaregiverNotes('');
      loadActivities();
    } catch (err) {
      setError(err.message || 'Failed to update attendance.');
    }
  };

  const attendedCount = activities.filter(a => a.status === 'Attended').length;
  const missedCount = activities.filter(a => a.status === 'Did Not Attend').length;
  const scheduledCount = activities.filter(a => a.status === 'Scheduled').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '4px solid var(--cyan-400)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Daily Activities & Participation Tracking
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(14, 165, 233, 0.15)',
              color: 'var(--cyan-400)',
              border: '1px solid rgba(14, 165, 233, 0.3)',
            }}>
              ACTIVE CARE MODULE
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Resident: <strong>{activeResident?.full_name}</strong> (Room {activeResident?.room_no}) • Track attendance, non-attendance reasons, and wellness observations.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            onClick={() => setShowAddModal(true)} 
            className="btn btn-primary btn-sm"
          >
            <PlusCircle size={15} />
            <span>Add Activity</span>
          </button>
          <button onClick={loadActivities} className="btn btn-secondary btn-sm" disabled={loading}>
            <RefreshCw size={14} className={loading ? 'pulse' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.4)',
          color: '#fca5a5',
          fontSize: '0.85rem',
        }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          color: '#6ee7b7',
          fontSize: '0.85rem',
        }}>
          {successMsg}
        </div>
      )}

      {/* Date & View Filter Toolbar */}
      <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            Schedule Date:
          </span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="form-input"
            style={{ width: 'auto', padding: '6px 12px', fontSize: '0.85rem' }}
          />
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={() => setViewMode('daily')}
              className="btn btn-sm"
              style={{
                background: viewMode === 'daily' ? 'var(--cyan-500)' : 'rgba(255, 255, 255, 0.05)',
                color: viewMode === 'daily' ? '#fff' : 'var(--text-secondary)',
                fontWeight: viewMode === 'daily' ? 700 : 500
              }}
            >
              Daily View
            </button>
            <button
              onClick={() => setViewMode('weekly')}
              className="btn btn-sm"
              style={{
                background: viewMode === 'weekly' ? 'var(--cyan-500)' : 'rgba(255, 255, 255, 0.05)',
                color: viewMode === 'weekly' ? '#fff' : 'var(--text-secondary)',
                fontWeight: viewMode === 'weekly' ? 700 : 500
              }}
            >
              Past 7 Days
            </button>
          </div>
        </div>

        {/* Quick KPI count */}
        <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Attended: <strong style={{ color: '#34d399' }}>{attendedCount}</strong>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Missed: <strong style={{ color: '#f87171' }}>{missedCount}</strong>
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Scheduled: <strong style={{ color: 'var(--cyan-300)' }}>{scheduledCount}</strong>
          </div>
        </div>
      </div>

      {/* Activity Cards List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '18px' }}>
        {activities.length === 0 ? (
          <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1' }}>
            <Activity size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px auto' }} />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
              No Activities Scheduled for this Period
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
              Click "Add Activity" above to schedule morning walks, chair yoga, reading, music, or cultural programs.
            </p>
          </div>
        ) : (
          activities.map((act) => {
            const isAttended = act.status === 'Attended';
            const isMissed = act.status === 'Did Not Attend';
            const isCancelled = act.status === 'Cancelled';

            return (
              <div 
                key={act.id} 
                className="glass-panel" 
                style={{
                  padding: '20px',
                  borderLeft: `4px solid ${isAttended ? '#10b981' : isMissed ? '#ef4444' : isCancelled ? '#888' : 'var(--cyan-400)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: '4px',
                        background: 'rgba(255, 255, 255, 0.06)',
                        color: 'var(--cyan-300)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em'
                      }}>
                        {act.category}
                      </span>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '6px', margin: 0 }}>
                        {act.activity_name}
                      </h3>
                    </div>

                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: isAttended ? 'rgba(16, 185, 129, 0.15)' : isMissed ? 'rgba(239, 68, 68, 0.15)' : 'rgba(14, 165, 233, 0.15)',
                      color: isAttended ? '#34d399' : isMissed ? '#f87171' : 'var(--cyan-400)',
                      border: `1px solid ${isAttended ? 'rgba(16, 185, 129, 0.3)' : isMissed ? 'rgba(239, 68, 68, 0.3)' : 'rgba(14, 165, 233, 0.3)'}`
                    }}>
                      {act.status.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '14px', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={13} color="var(--cyan-400)" />
                      {act.scheduled_time}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={13} color="var(--text-muted)" />
                      {act.activity_date}
                    </span>
                  </div>

                  {act.reason_non_attendance && (
                    <div style={{
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      fontSize: '0.78rem',
                      color: '#fca5a5',
                      marginBottom: '8px'
                    }}>
                      <strong>Reason Missed:</strong> {act.reason_non_attendance}
                    </div>
                  )}

                  {act.caregiver_observations && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      <strong>Caregiver Note:</strong> {act.caregiver_observations}
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Staff: {act.recorded_by_name || 'Caregiver Staff'}
                  </span>
                  <button
                    onClick={() => {
                      setEditingActivity(act);
                      setAttendanceStatus(act.status === 'Scheduled' ? 'Attended' : act.status);
                      setReasonNonAttendance(act.reason_non_attendance || '');
                      setCaregiverNotes(act.caregiver_observations || '');
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  >
                    Record Attendance
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Add New Activity */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          padding: '20px'
        }}>
          <div className="glass-panel-elevated" style={{ maxWidth: '480px', width: '100%', padding: '28px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '16px' }}>
              Schedule Resident Daily Activity
            </h2>

            <form onSubmit={handleCreateActivity} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Activity Template or Name *
                </label>
                <select 
                  className="form-input"
                  value={newActivityName}
                  onChange={(e) => {
                    setNewActivityName(e.target.value);
                    if (e.target.value.includes('Walk') || e.target.value.includes('Yoga') || e.target.value.includes('Exercise')) {
                      setNewCategory('Physical Exercise');
                    } else if (e.target.value.includes('Trivia') || e.target.value.includes('Reading')) {
                      setNewCategory('Cognitive & Mind');
                    } else {
                      setNewCategory('Social & Cultural');
                    }
                  }}
                >
                  <option value="Morning Courtyard Walk">Morning Courtyard Walk</option>
                  <option value="Gentle Chair Yoga & Stretching">Gentle Chair Yoga & Stretching</option>
                  <option value="Physiotherapy Assisted Stepping">Physiotherapy Assisted Stepping</option>
                  <option value="Memory Games & Trivia Challenge">Memory Games & Trivia Challenge</option>
                  <option value="Reading & Library Hour">Reading & Library Hour</option>
                  <option value="Evening Classical Music & Tea">Evening Classical Music & Tea</option>
                  <option value="Arts, Crafts & Watercolor Painting">Arts, Crafts & Watercolor Painting</option>
                  <option value="Garden & Plant Care Hour">Garden & Plant Care Hour</option>
                  <option value="Board Games & Afternoon Chess">Board Games & Afternoon Chess</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Category
                  </label>
                  <select 
                    className="form-input"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  >
                    <option value="Physical Exercise">Physical Exercise</option>
                    <option value="Cognitive & Mind">Cognitive & Mind</option>
                    <option value="Social & Cultural">Social & Cultural</option>
                    <option value="Recreational">Recreational</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Scheduled Time *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newScheduledTime}
                    onChange={(e) => setNewScheduledTime(e.target.value)}
                    placeholder="e.g. 09:30 AM"
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Caregiver Directives / Observations
                </label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={newObservations}
                  onChange={(e) => setNewObservations(e.target.value)}
                  placeholder="e.g. Ensure walking frame is used; offer water halfway through."
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Schedule Activity
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)} 
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Record Attendance */}
      {editingActivity && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          padding: '20px'
        }}>
          <div className="glass-panel-elevated" style={{ maxWidth: '480px', width: '100%', padding: '28px' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '4px' }}>
              Record Activity Participation
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Activity: <strong>{editingActivity.activity_name}</strong> ({editingActivity.scheduled_time})
            </p>

            <form onSubmit={handleUpdateAttendance} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Attendance Status *
                </label>
                <select
                  className="form-input"
                  value={attendanceStatus}
                  onChange={(e) => setAttendanceStatus(e.target.value)}
                >
                  <option value="Attended">Attended (Active / Full Participation)</option>
                  <option value="Did Not Attend">Did Not Attend (Missed / Declined)</option>
                  <option value="Cancelled">Cancelled by Facility / Inclement Weather</option>
                </select>
              </div>

              {attendanceStatus === 'Did Not Attend' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#f87171', marginBottom: '4px' }}>
                    Reason for Non-Attendance *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={reasonNonAttendance}
                    onChange={(e) => setReasonNonAttendance(e.target.value)}
                    placeholder="e.g. Knee stiffness, resting in room, family phone call..."
                  />
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Caregiver Observations & Engagement Notes
                </label>
                <textarea
                  rows={3}
                  className="form-input"
                  value={caregiverNotes}
                  onChange={(e) => setCaregiverNotes(e.target.value)}
                  placeholder="e.g. Active participation, pleasant mood, engaged with peers, or fatigue noted..."
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Save Participation Record
                </button>
                <button 
                  type="button" 
                  onClick={() => setEditingActivity(null)} 
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}