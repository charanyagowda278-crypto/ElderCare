import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, UserPlus, Link2, Trash2, Users, 
  History, Stethoscope, Heart, Lock, AlertCircle, CheckCircle2, RefreshCw
} from 'lucide-react';
import api from '../services/api';

export default function AdminPortalPage({ currentUser }) {
  const [activeSubTab, setActiveSubTab] = useState('users'); // 'users', 'links', 'audit', 'caregiver_update'
  const [users, setUsers] = useState([]);
  const [residents, setResidents] = useState([]);
  const [accessLinks, setAccessLinks] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states for creating a new user
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newRole, setNewRole] = useState('family');
  const [newPhone, setNewPhone] = useState('');

  // Form states for linking access
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedResidentId, setSelectedResidentId] = useState('');
  const [relationshipType, setRelationshipType] = useState('Family Member');

  // Form states for adding caregiver update
  const [cgResidentId, setCgResidentId] = useState('');
  const [cgType, setCgType] = useState('DAILY_UPDATE');
  const [cgTitle, setCgTitle] = useState('');
  const [cgNotes, setCgNotes] = useState('');

  // Load all admin data
  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [uList, rList, links, logs] = await Promise.all([
        api.getAdminUsers(),
        api.getResidents(),
        api.getAdminAccessLinks(),
        api.getAdminAuditLogs(100),
      ]);
      setUsers(uList || []);
      setResidents(rList || []);
      setAccessLinks(links || []);
      setAuditLogs(logs || []);
      
      if (rList?.length > 0 && !selectedResidentId) {
        setSelectedResidentId(rList[0].id);
        setCgResidentId(rList[0].id);
      }
      if (uList?.length > 0 && !selectedUserId) {
        setSelectedUserId(uList[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load administrative records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle User Creation
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUsername || !newPassword || !newFullName || !newEmail) {
      setError('Please fill in all required fields.');
      return;
    }

    try {
      await api.createAdminUser({
        username: newUsername,
        email: newEmail,
        password: newPassword,
        full_name: newFullName,
        role: newRole,
        phone: newPhone
      });
      setSuccessMsg(`User '${newUsername}' successfully registered as ${newRole}.`);
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewFullName('');
      setNewPhone('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to create user account.');
    }
  };

  // Handle Link Creation
  const handleCreateLink = async (e) => {
    e.preventDefault();
    if (!selectedUserId || !selectedResidentId) {
      setError('Please select both a user and a resident.');
      return;
    }

    try {
      await api.linkResidentAccess({
        user_id: parseInt(selectedUserId),
        resident_id: parseInt(selectedResidentId),
        relationship_type: relationshipType,
        is_approved: true,
        can_view_vitals: true,
        can_view_reports: true
      });
      setSuccessMsg('Access link successfully authorized and activated.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to link user to resident.');
    }
  };

  // Handle Revoke Link
  const handleRevokeLink = async (linkId) => {
    if (!window.confirm('Are you sure you want to revoke this user access link?')) return;
    try {
      await api.revokeResidentAccess(linkId);
      setSuccessMsg('Access link revoked successfully.');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to revoke access link.');
    }
  };

  // Handle Caregiver Daily Update
  const handleAddCaregiverUpdate = async (e) => {
    e.preventDefault();
    if (!cgResidentId || !cgTitle || !cgNotes) {
      setError('Please fill in resident, title, and notes.');
      return;
    }

    try {
      await api.addCaregiverDailyUpdate({
        resident_id: parseInt(cgResidentId),
        caregiver_name: currentUser?.full_name || 'Nurse Sarah Jenkins, RN',
        update_type: cgType,
        title: cgTitle,
        notes: cgNotes
      });
      setSuccessMsg('Caregiver daily update posted successfully.');
      setCgTitle('');
      setCgNotes('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to post caregiver daily update.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Banner */}
      <div className="glass-panel" style={{
        padding: '24px 28px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '4px solid var(--emerald-500)',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              Facility Administrator & Access Control
            </h1>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: 'var(--emerald-400)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              textTransform: 'uppercase',
            }}>
              Master Admin Control
            </span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Manage staff, doctor assignments, family links, and immutable audit logs.
          </p>
        </div>

        <button onClick={loadData} className="btn btn-secondary btn-sm" disabled={loading}>
          <RefreshCw size={14} className={loading ? 'pulse' : ''} />
          <span>Refresh Data</span>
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

      {/* Sub-navigation tabs */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px' }}>
        {[
          { id: 'users', label: 'User Accounts', icon: Users },
          { id: 'links', label: 'Resident Access Links', icon: Link2 },
          { id: 'caregiver_update', label: 'Post Caregiver Update', icon: Heart },
          { id: 'audit', label: 'Security Audit Logs', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveSubTab(tab.id);
                setError('');
                setSuccessMsg('');
              }}
              className="btn"
              style={{
                background: isActive ? 'var(--cyan-500)' : 'rgba(255, 255, 255, 0.05)',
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

      {/* Tab 1: User Accounts */}
      {activeSubTab === 'users' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px' }}>
          {/* Create User Form */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <UserPlus size={20} color="var(--cyan-400)" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Register New User Account
              </h3>
            </div>

            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g. Dr. Robert House or Jane Doe"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="e.g. family_jane"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    className="form-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    className="form-input"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="jane@example.com"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Role Assignment *
                  </label>
                  <select
                    className="form-input"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                  >
                    <option value="family">Family Member (Read-Only)</option>
                    <option value="doctor">Doctor / Physician</option>
                    <option value="caregiver">Caregiver / Nurse</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Contact Phone
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>
                <UserPlus size={16} />
                <span>Create User Profile</span>
              </button>
            </form>
          </div>

          {/* Existing Users List */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
              Existing System Users ({users.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
              {users.map((u) => {
                const roleColors = {
                  admin: '#10b981',
                  doctor: '#a855f7',
                  caregiver: '#06b6d4',
                  family: '#f59e0b',
                };
                return (
                  <div
                    key={u.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {u.full_name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        @{u.username} • {u.email}
                      </div>
                    </div>
                    <span style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: `${roleColors[u.role] || '#888'}22`,
                      color: roleColors[u.role] || '#888',
                      textTransform: 'uppercase',
                    }}>
                      {u.role}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Resident Access Links */}
      {activeSubTab === 'links' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px' }}>
          {/* Link Form */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <Link2 size={20} color="var(--cyan-400)" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Link User to Elderly Resident
              </h3>
            </div>

            <form onSubmit={handleCreateLink} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Target User Account (Family or Doctor) *
                </label>
                <select
                  className="form-input"
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} (@{u.username} - {u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Elderly Resident *
                </label>
                <select
                  className="form-input"
                  value={selectedResidentId}
                  onChange={(e) => setSelectedResidentId(e.target.value)}
                >
                  {residents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.full_name} (Room {r.room_no})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Relationship / Role Type *
                </label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={relationshipType}
                  onChange={(e) => setRelationshipType(e.target.value)}
                  placeholder="e.g. Son, Daughter, Primary Doctor, Consulting Cardiologist"
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>
                <Link2 size={16} />
                <span>Authorize & Activate Access Link</span>
              </button>
            </form>
          </div>

          {/* Active Access Links Table */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
              Active Authorized Access Links ({accessLinks.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '450px', overflowY: 'auto' }}>
              {accessLinks.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No access links configured.</p>
              ) : (
                accessLinks.map((link) => (
                  <div
                    key={link.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)' }}>
                        {link.user_name} ➔ {link.resident_name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Role: {link.relationship_type} • Status: {link.is_approved ? 'Approved' : 'Pending'}
                      </div>
                    </div>
                    <button
                      onClick={() => handleRevokeLink(link.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '5px 8px' }}
                      title="Revoke Access"
                    >
                      <Trash2 size={14} />
                      <span>Revoke</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Caregiver Daily Updates */}
      {activeSubTab === 'caregiver_update' && (
        <div className="glass-panel" style={{ padding: '24px', maxWidth: '700px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Heart size={20} color="var(--cyan-400)" />
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              Post Daily Resident Update (Visible to Family & Staff)
            </h3>
          </div>

          <form onSubmit={handleAddCaregiverUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Select Resident *
              </label>
              <select
                className="form-input"
                value={cgResidentId}
                onChange={(e) => setCgResidentId(e.target.value)}
              >
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.full_name} (Room {r.room_no})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Update Category *
              </label>
              <select
                className="form-input"
                value={cgType}
                onChange={(e) => setCgType(e.target.value)}
              >
                <option value="WELLNESS">Courtyard / General Wellness</option>
                <option value="MEDICATION">Medication Administration</option>
                <option value="MOBILITY">Physical Therapy & Mobility</option>
                <option value="MEAL">Nutrition & Meals</option>
                <option value="SLEEP">Sleep & Night Monitoring</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Update Headline *
              </label>
              <input
                type="text"
                required
                className="form-input"
                value={cgTitle}
                onChange={(e) => setCgTitle(e.target.value)}
                placeholder="e.g. Afternoon Courtyard Stroll & Refreshment"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Detailed Observation Notes *
              </label>
              <textarea
                required
                rows={3}
                className="form-input"
                value={cgNotes}
                onChange={(e) => setCgNotes(e.target.value)}
                placeholder="Arthur walked 20 mins in the garden, vitals steady, ate afternoon snack with appetite..."
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>
              <Heart size={16} />
              <span>Publish Caregiver Update</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 4: Security Audit Logs */}
      {activeSubTab === 'audit' && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
            Immutable Security & Role-Based Access Audit Log
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '550px', overflowY: 'auto' }}>
            {auditLogs.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No audit events logged yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontFamily: 'monospace',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--cyan-400)', fontWeight: 700 }}>[{log.action}]</span>{' '}
                    <span style={{ color: 'var(--text-main)' }}>{log.username} ({log.role})</span>:{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>{log.details}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', whiteSpace: 'nowrap', marginLeft: '12px' }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}