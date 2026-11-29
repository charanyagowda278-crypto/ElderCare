import React, { useState } from 'react';
import { LockKeyhole, Activity, ShieldCheck, User, KeyRound, UserPlus, Heart, Stethoscope } from 'lucide-react';
import api from '../services/api';

export default function LoginPage({ onLoginSuccess }) {
  const [tab, setTab] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('caregiver');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // Registration state
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regResidentName, setRegResidentName] = useState('Arthur Pendelton');
  const [regRelationship, setRegRelationship] = useState('Son');

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await api.login(username, password);
      if (onLoginSuccess) {
        onLoginSuccess(data.user);
      }
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setRegSuccess('');

    try {
      const resp = await api.registerFamily({
        username: regUsername,
        email: regEmail,
        password: regPassword,
        full_name: regFullName,
        phone: regPhone,
        requested_resident_name: regResidentName,
        relationship_to_resident: regRelationship
      });

      setRegSuccess('Registration successful! You may now sign in using your credentials.');
      setUsername(regUsername);
      setPassword(regPassword);
      setTab('login');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (u, p) => {
    setUsername(u);
    setPassword(p);
    setLoading(true);
    setError('');
    setTimeout(() => {
      api.login(u, p).then(data => {
        setLoading(false);
        if (onLoginSuccess) onLoginSuccess(data.user);
      }).catch(err => {
        setLoading(false);
        setError(err.message || 'Failed to authenticate');
      });
    }, 100);
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 'calc(100vh - 120px)',
      padding: '20px',
    }}>
      <div className="glass-panel-elevated" style={{
        maxWidth: '480px',
        width: '100%',
        padding: '36px',
        border: '1px solid var(--border-active)',
      }}>
        {/* Brand Icon */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, var(--cyan-500), var(--emerald-500))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            margin: '0 auto 12px auto',
            boxShadow: '0 0 20px rgba(14, 165, 233, 0.4)',
          }}>
            <Activity size={28} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)' }}>
            CareGuard Portal Access
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Multi-Tier Role-Based Healthcare & Family Gateway
          </p>
        </div>

        {/* Tab switch: Sign In vs Family Registration */}
        <div style={{
          display: 'flex',
          background: 'rgba(15, 23, 42, 0.6)',
          borderRadius: 'var(--radius-sm)',
          padding: '4px',
          marginBottom: '20px',
          border: '1px solid var(--border-subtle)',
        }}>
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            style={{
              flex: 1,
              padding: '8px',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: tab === 'login' ? 'var(--cyan-500)' : 'transparent',
              color: tab === 'login' ? '#fff' : 'var(--text-secondary)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(''); }}
            style={{
              flex: 1,
              padding: '8px',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              background: tab === 'register' ? 'var(--cyan-500)' : 'transparent',
              color: tab === 'register' ? '#fff' : 'var(--text-secondary)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)',
            }}
          >
            Family Self-Register
          </button>
        </div>

        {error && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            color: '#fca5a5',
            fontSize: '0.85rem',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        {regSuccess && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#6ee7b7',
            fontSize: '0.85rem',
            marginBottom: '16px',
          }}>
            {regSuccess}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Username
              </label>
              <input
                type="text"
                required
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="caregiver / doctor / family_james / admin"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Password
              </label>
              <input
                type="password"
                required
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '6px' }}
            >
              <LockKeyhole size={16} />
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Full Name *
              </label>
              <input
                type="text"
                required
                className="form-input"
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                placeholder="e.g. James Pendelton"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Username *
                </label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="family_james"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Password *
                </label>
                <input
                  type="password"
                  required
                  className="form-input"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Email Address *
              </label>
              <input
                type="email"
                required
                className="form-input"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="james@example.com"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Elderly Resident *
                </label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={regResidentName}
                  onChange={(e) => setRegResidentName(e.target.value)}
                  placeholder="Arthur Pendelton"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Relationship *
                </label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={regRelationship}
                  onChange={(e) => setRegRelationship(e.target.value)}
                  placeholder="Son / Daughter"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '6px' }}
            >
              <UserPlus size={16} />
              <span>{loading ? 'Creating Account...' : 'Complete Registration'}</span>
            </button>
          </form>
        )}

        {/* 1-Click Role Accounts */}
        <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-subtle)', paddingTop: '18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Quick 1-Click Role Logins:
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            <button
              type="button"
              onClick={() => quickLogin('caregiver', 'password123')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.74rem', padding: '7px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            >
              <Heart size={13} color="#06b6d4" />
              <span>Caregiver (Sarah)</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('doctor', 'password123')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.74rem', padding: '7px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            >
              <Stethoscope size={13} color="#a855f7" />
              <span>Doctor (Mitchell)</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('family_james', 'password123')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.74rem', padding: '7px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            >
              <User size={13} color="#f59e0b" />
              <span>Family (James P.)</span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin('admin', 'admin123')}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.74rem', padding: '7px 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
            >
              <ShieldCheck size={13} color="#10b981" />
              <span>Facility Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}