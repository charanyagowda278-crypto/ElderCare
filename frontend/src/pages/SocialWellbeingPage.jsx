import React, { useState, useEffect } from 'react';
import { 
  Heart, Users, Smile, Frown, Meh, AlertCircle, 
  MessageSquare, Coffee, Bell, CheckCircle2, PlusCircle, RefreshCw, Info, Utensils
} from 'lucide-react';
import api from '../services/api';

export default function SocialWellbeingPage({ activeResident, currentUser }) {
  const [socialLogs, setSocialLogs] = useState([]);
  const [wellbeingRecords, setWellbeingRecords] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Active sub-tab
  const [subTab, setSubTab] = useState('social'); // 'social' | 'mood' | 'notices'

  // Social Interaction Form State
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [groupActivities, setGroupActivities] = useState(true);
  const [talkedWithPeers, setTalkedWithPeers] = useState(true);
  const [familyInteraction, setFamilyInteraction] = useState(false);
  const [spentTimeAlone, setSpentTimeAlone] = useState(false);
  const [requestedCompanionship, setRequestedCompanionship] = useState(false);
  const [preferredIndividual, setPreferredIndividual] = useState(false);
  const [residentPreferences, setResidentPreferences] = useState('');
  const [caregiverSocialNotes, setCaregiverSocialNotes] = useState('');

  // Daily Wellbeing / Mood Form State
  const [mood, setMood] = useState('Normal');
  const [appetite, setAppetite] = useState('Good');
  const [generalWellbeing, setGeneralWellbeing] = useState('Comfortable and stable');
  const [specialAttention, setSpecialAttention] = useState(false);
  const [attentionReason, setAttentionReason] = useState('');
  const [wellbeingNotes, setWellbeingNotes] = useState('');
  const [approvedForFamily, setApprovedForFamily] = useState(true);

  const loadData = async () => {
    if (!activeResident?.id) return;
    setLoading(true);
    setError('');
    try {
      const [socList, wbList, noticeList] = await Promise.all([
        api.getSocialInteractions(activeResident.id, 14),
        api.getDailyWellbeing(activeResident.id, 14),
        api.getWellbeingNotifications(activeResident.id)
      ]);
      setSocialLogs(socList || []);
      setWellbeingRecords(wbList || []);
      setNotifications(noticeList || []);
    } catch (err) {
      setError(err.message || 'Failed to load social wellbeing records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeResident?.id]);

  const handleSaveSocial = async (e) => {
    e.preventDefault();
    if (!activeResident?.id) return;
    try {
      await api.recordSocialInteraction({
        resident_id: activeResident.id,
        log_date: logDate,
        participated_group_activities: groupActivities,
        talked_with_peers: talkedWithPeers,
        family_or_visitor_interaction: familyInteraction,
        spent_time_alone: spentTimeAlone,
        requested_companionship: requestedCompanionship,
        preferred_individual_activities: preferredIndividual,
        resident_preferences: residentPreferences,
        caregiver_observations: caregiverSocialNotes
      });
      setSuccessMsg('Social interaction & preference record saved.');
      setCaregiverSocialNotes('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to record social interaction.');
    }
  };

  const handleSaveWellbeing = async (e) => {
    e.preventDefault();
    if (!activeResident?.id) return;
    try {
      await api.recordDailyWellbeing({
        resident_id: activeResident.id,
        record_date: logDate,
        mood: mood,
        appetite: appetite,
        general_wellbeing: generalWellbeing,
        special_attention_required: specialAttention,
        attention_reason: specialAttention ? attentionReason : null,
        additional_notes: wellbeingNotes,
        approved_for_family: approvedForFamily
      });
      setSuccessMsg('Daily wellbeing & mood assessment saved.');
      setAttentionReason('');
      setWellbeingNotes('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to record daily wellbeing.');
    }
  };

  const handleReviewNotice = async (noticeId) => {
    try {
      await api.reviewWellbeingNotification(noticeId);
      setSuccessMsg('Notice marked as reviewed by caregiver.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to review notification.');
    }
  };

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
        borderLeft: '4px solid #ec4899',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Social Wellbeing & Daily Mood Management
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(236, 72, 153, 0.15)',
              color: '#f472b6',
              border: '1px solid rgba(236, 72, 153, 0.3)',
            }}>
              HOLISTIC ELDER CARE
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Resident: <strong>{activeResident?.full_name}</strong> (Room {activeResident?.room_no}) • Respecting personal solitude preferences alongside social engagement.
          </p>
        </div>

        <button onClick={loadData} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw size={14} className={loading ? 'pulse' : ''} />
          <span>Refresh</span>
        </button>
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

      {/* Sub Tab Switcher */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px' }}>
        {[
          { id: 'social', label: 'Social Engagement & Preferences', icon: Users },
          { id: 'mood', label: 'Daily Mood & Appetite Record', icon: Smile },
          { id: 'notices', label: `Wellbeing Notices (${notifications.length})`, icon: Bell },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { setSubTab(tab.id); setError(''); setSuccessMsg(''); }}
              className="btn"
              style={{
                background: isActive ? '#ec4899' : 'rgba(255, 255, 255, 0.05)',
                color: isActive ? '#fff' : 'var(--text-secondary)',
                fontWeight: isActive ? 700 : 500,
                fontSize: '0.85rem',
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Social Engagement & Preferences */}
      {subTab === 'social' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '22px' }}>
          {/* Form */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Record Daily Social Interaction
            </h3>

            <div style={{
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(14, 165, 233, 0.08)',
              border: '1px solid rgba(14, 165, 233, 0.2)',
              fontSize: '0.78rem',
              color: 'var(--cyan-300)',
              marginBottom: '16px',
              display: 'flex',
              gap: '8px',
              alignItems: 'center'
            }}>
              <Info size={16} style={{ flexShrink: 0 }} />
              <span>Spending time alone can be a healthy individual preference. Always document the resident's expressed preference alongside behavior.</span>
            </div>

            <form onSubmit={handleSaveSocial} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Date of Observation
                </label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="form-input"
                />
              </div>

              {/* Checkboxes for social indicators */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--text-main)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={groupActivities}
                    onChange={(e) => setGroupActivities(e.target.checked)}
                  />
                  <span>Participated in group activities / dining</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--text-main)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={talkedWithPeers}
                    onChange={(e) => setTalkedWithPeers(e.target.checked)}
                  />
                  <span>Talked and conversed with peer residents</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--text-main)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={familyInteraction}
                    onChange={(e) => setFamilyInteraction(e.target.checked)}
                  />
                  <span>Interacted with family or visitors (in-person / phone / video)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--text-main)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={spentTimeAlone}
                    onChange={(e) => setSpentTimeAlone(e.target.checked)}
                  />
                  <span>Spent time alone in room / courtyard</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--text-main)', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={preferredIndividual}
                    onChange={(e) => setPreferredIndividual(e.target.checked)}
                  />
                  <span>Preferred individual quiet activities (reading, music, puzzle)</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#f59e0b', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={requestedCompanionship}
                    onChange={(e) => setRequestedCompanionship(e.target.checked)}
                  />
                  <strong>Resident explicitly requested companionship or someone to chat with</strong>
                </label>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Resident's Expressed Preferences & Routine
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={residentPreferences}
                  onChange={(e) => setResidentPreferences(e.target.value)}
                  placeholder="e.g. Enjoys 30 mins quiet garden reading after lunch; likes chess with Robert."
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Caregiver Observations
                </label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={caregiverSocialNotes}
                  onChange={(e) => setCaregiverSocialNotes(e.target.value)}
                  placeholder="e.g. In good spirits; enjoyed phone call with grandson; relaxed posture."
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ background: '#ec4899', borderColor: '#db2777' }}>
                Save Social Wellbeing Record
              </button>
            </form>
          </div>

          {/* History */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Past Social Interaction History
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '550px', overflowY: 'auto' }}>
              {socialLogs.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No social records logged yet.</p>
              ) : (
                socialLogs.map((log) => (
                  <div key={log.id} style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        Date: {log.log_date}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Logged by {log.recorded_by_name || 'Staff'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', margin: '4px 0' }}>
                      {log.participated_group_activities && (
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>
                          Group Activities
                        </span>
                      )}
                      {log.talked_with_peers && (
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(14, 165, 233, 0.15)', color: 'var(--cyan-300)' }}>
                          Talked with Peers
                        </span>
                      )}
                      {log.family_or_visitor_interaction && (
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(168, 85, 247, 0.15)', color: '#d8b4fe' }}>
                          Family Contact
                        </span>
                      )}
                      {log.spent_time_alone && (
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(255, 255, 255, 0.08)', color: 'var(--text-secondary)' }}>
                          Solitary Time
                        </span>
                      )}
                      {log.requested_companionship && (
                        <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: '4px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
                          Companionship Requested
                        </span>
                      )}
                    </div>

                    {log.resident_preferences && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--cyan-300)' }}>
                        <strong>Resident Preference:</strong> {log.resident_preferences}
                      </div>
                    )}

                    {log.caregiver_observations && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        <strong>Observation:</strong> {log.caregiver_observations}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Daily Mood & Appetite Record */}
      {subTab === 'mood' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '22px' }}>
          {/* Mood Form */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Log Daily Mood & Holistic Wellbeing
            </h3>

            <form onSubmit={handleSaveWellbeing} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Assessment Date
                </label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="form-input"
                />
              </div>

              {/* Mood Selector Buttons */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Observed Resident Mood *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {[
                    { label: 'Happy', color: '#10b981' },
                    { label: 'Normal', color: '#06b6d4' },
                    { label: 'Sad', color: '#f59e0b' },
                    { label: 'Anxious', color: '#ef4444' }
                  ].map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setMood(m.label)}
                      className="btn btn-sm"
                      style={{
                        background: mood === m.label ? m.color : 'rgba(255, 255, 255, 0.05)',
                        color: mood === m.label ? '#fff' : 'var(--text-secondary)',
                        fontWeight: mood === m.label ? 700 : 500,
                        border: `1px solid ${mood === m.label ? m.color : 'var(--border-subtle)'}`
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Appetite Selector Buttons */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Nutritional Appetite *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {['Good', 'Average', 'Poor'].map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAppetite(a)}
                      className="btn btn-sm"
                      style={{
                        background: appetite === a ? (a === 'Good' ? '#10b981' : a === 'Average' ? '#f59e0b' : '#ef4444') : 'rgba(255, 255, 255, 0.05)',
                        color: appetite === a ? '#fff' : 'var(--text-secondary)',
                        fontWeight: appetite === a ? 700 : 500
                      }}
                    >
                      {a} Appetite
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  General Wellbeing Assessment
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={generalWellbeing}
                  onChange={(e) => setGeneralWellbeing(e.target.value)}
                  placeholder="e.g. Comfortable and stable, active conversation"
                />
              </div>

              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: 'var(--radius-sm)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#f87171', cursor: 'pointer', marginBottom: '8px' }}>
                  <input
                    type="checkbox"
                    checked={specialAttention}
                    onChange={(e) => setSpecialAttention(e.target.checked)}
                  />
                  <strong>Special Caregiver Attention Required Today</strong>
                </label>

                {specialAttention && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', color: '#f87171', marginBottom: '4px' }}>
                      Specific Follow-Up Focus
                    </label>
                    <input
                      type="text"
                      required={specialAttention}
                      className="form-input"
                      value={attentionReason}
                      onChange={(e) => setAttentionReason(e.target.value)}
                      placeholder="e.g. Extra hydration check, monitor resting posture"
                    />
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Additional Notes
                </label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={wellbeingNotes}
                  onChange={(e) => setWellbeingNotes(e.target.value)}
                  placeholder="e.g. Slept 8 hours soundly. Enjoyed afternoon dessert."
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={approvedForFamily}
                  onChange={(e) => setApprovedForFamily(e.target.checked)}
                />
                <span>Approve this daily wellbeing update for Family Member view</span>
              </label>

              <button type="submit" className="btn btn-primary" style={{ background: '#ec4899', borderColor: '#db2777' }}>
                Save Daily Wellbeing Record
              </button>
            </form>
          </div>

          {/* History */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
              Past Mood & Appetite Records
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '550px', overflowY: 'auto' }}>
              {wellbeingRecords.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No wellbeing records logged yet.</p>
              ) : (
                wellbeingRecords.map((wb) => {
                  const moodColor = {
                    Happy: '#10b981',
                    Normal: '#06b6d4',
                    Sad: '#f59e0b',
                    Anxious: '#ef4444'
                  }[wb.mood] || '#888';

                  return (
                    <div key={wb.id} style={{
                      padding: '14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                          {wb.record_date}
                        </span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: `${moodColor}22`, color: moodColor }}>
                            Mood: {wb.mood}
                          </span>
                          <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.06)', color: 'var(--cyan-300)' }}>
                            Appetite: {wb.appetite}
                          </span>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        Status: <strong>{wb.general_wellbeing}</strong>
                      </div>

                      {wb.special_attention_required && (
                        <div style={{ fontSize: '0.78rem', color: '#f87171', background: 'rgba(239,68,68,0.1)', padding: '6px 10px', borderRadius: '4px' }}>
                          <strong>Attention Flag:</strong> {wb.attention_reason}
                        </div>
                      )}

                      {wb.additional_notes && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                          {wb.additional_notes}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Transparent Rule-Based Wellbeing Notices */}
      {subTab === 'notices' && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Rule-Based Wellbeing Observations & Follow-Up Suggestions
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Generated from activity attendance patterns and resident requests.
              </p>
            </div>

            <div style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              maxWidth: '480px',
              fontStyle: 'italic',
              background: 'rgba(255, 255, 255, 0.03)',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)'
            }}>
              Disclaimer: Routine observations based on activity logs. Not intended as medical diagnosis of depression or loneliness.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {notifications.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '20px', textAlign: 'center' }}>
                No active wellbeing follow-up notices for this resident. Routines are steady.
              </p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-sm)',
                  background: n.severity === 'ATTENTION' ? 'rgba(239, 68, 68, 0.06)' : 'rgba(14, 165, 233, 0.06)',
                  border: `1px solid ${n.severity === 'ATTENTION' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(14, 165, 233, 0.25)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '16px'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: n.severity === 'ATTENTION' ? '#f87171' : 'var(--cyan-400)' }}>
                        {n.summary}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {new Date(n.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                      {n.details}
                    </div>

                    <div style={{ fontSize: '0.82rem', color: 'var(--cyan-300)' }}>
                      <strong>Suggested Action:</strong> {n.suggested_action}
                    </div>

                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                      {n.is_reviewed ? `Reviewed by: ${n.reviewed_by}` : 'Status: Pending Caregiver Review'}
                    </div>
                  </div>

                  {!n.is_reviewed && (
                    <button
                      onClick={() => handleReviewNotice(n.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.75rem', padding: '5px 10px', whiteSpace: 'nowrap' }}
                    >
                      <CheckCircle2 size={13} />
                      <span>Mark Reviewed</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}