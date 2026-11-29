import React from 'react';
import { 
  LayoutDashboard, HeartPulse, UserCircle, Move, 
  LineChart, BrainCircuit, BellRing, FileText, 
  Cpu, LockKeyhole, Home, Stethoscope, ShieldCheck,
  Calendar, Pill, Smile, AlertTriangle, MessageSquare, ClipboardList
} from 'lucide-react';

export default function Sidebar({ activeTab, onSelectTab, alertsCount = 0, currentUser }) {
  const role = currentUser?.role || 'caregiver';

  // Role-specific navigation items
  let navItems = [];

  if (role === 'family') {
    navItems = [
      { id: 'family', label: 'Family Portal', icon: Home, badge: 'PORTAL' },
      { id: 'appointments', label: 'Doctor Appointments', icon: Stethoscope },
      { id: 'sos', label: 'Emergency SOS', icon: AlertTriangle },
      { id: 'history', label: 'Health Trends', icon: LineChart },
      { id: 'alerts', label: 'Health Notices', icon: BellRing, count: alertsCount },
      { id: 'reports', label: 'Care Reports', icon: FileText },
      { id: 'login', label: 'Switch Account', icon: LockKeyhole },
    ];
  } else if (role === 'doctor') {
    navItems = [
      { id: 'doctor', label: 'Doctor Clinical EHR', icon: Stethoscope, badge: 'CLINICAL' },
      { id: 'appointments', label: 'Scheduled Checkups', icon: Calendar },
      { id: 'live', label: 'Live Biosignals', icon: HeartPulse },
      { id: 'ml', label: 'ML Decision Engine', icon: BrainCircuit, badge: 'AI' },
      { id: 'alerts', label: 'Clinical Review Alerts', icon: BellRing, count: alertsCount },
      { id: 'history', label: 'Health Trends', icon: LineChart },
      { id: 'reports', label: 'Medical Reports', icon: FileText },
      { id: 'login', label: 'Switch Account', icon: LockKeyhole },
    ];
  } else if (role === 'admin') {
    navItems = [
      { id: 'admin', label: 'Admin Access Control', icon: ShieldCheck, badge: 'ADMIN' },
      { id: 'dashboard', label: 'Main Facility View', icon: LayoutDashboard },
      { id: 'sos', label: 'Emergency SOS', icon: AlertTriangle, badge: 'SOS' },
      { id: 'handover', label: 'Shift Handover', icon: ClipboardList },
      { id: 'appointments', label: 'Doctor Appointments', icon: Stethoscope },
      { id: 'activities', label: 'Daily Activities', icon: Calendar },
      { id: 'medications', label: 'Medication Tracker', icon: Pill },
      { id: 'social', label: 'Social & Wellbeing', icon: Smile },
      { id: 'profile', label: 'Resident Directory', icon: UserCircle },
      { id: 'alerts', label: 'Facility Alerts', icon: BellRing, count: alertsCount },
      { id: 'hardware', label: 'ESP32 Device Node', icon: Cpu },
      { id: 'reports', label: 'Facility Reports', icon: FileText },
      { id: 'login', label: 'Switch Account', icon: LockKeyhole },
    ];
  } else {
    // Caregiver default full operations menu
    navItems = [
      { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard },
      { id: 'sos', label: 'Emergency SOS', icon: AlertTriangle, badge: 'SOS' },
      { id: 'handover', label: 'Shift Handover', icon: ClipboardList, badge: 'SHIFT' },
      { id: 'appointments', label: 'Doctor Appointments', icon: Stethoscope },
      { id: 'activities', label: 'Daily Activities', icon: Calendar, badge: 'CARE' },
      { id: 'medications', label: 'Medication Tracker', icon: Pill, badge: 'RX' },
      { id: 'social', label: 'Social & Wellbeing', icon: Smile },
      { id: 'live', label: 'Live Health Stream', icon: HeartPulse },
      { id: 'profile', label: 'Resident Profile', icon: UserCircle },
      { id: 'activity', label: 'Activity & Kinematics', icon: Move },
      { id: 'history', label: 'Health Trends', icon: LineChart },
      { id: 'ml', label: 'ML Risk Analysis', icon: BrainCircuit, badge: 'AI' },
      { id: 'alerts', label: 'Alerts & Notices', icon: BellRing, count: alertsCount },
      { id: 'reports', label: 'Health Reports', icon: FileText },
      { id: 'hardware', label: 'ESP32 & Hardware', icon: Cpu },
      { id: 'admin', label: 'Admin Access', icon: ShieldCheck },
      { id: 'login', label: 'Auth & Roles', icon: LockKeyhole },
    ];
  }

  return (
    <aside style={{
      width: '260px',
      background: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(16px)',
      borderRight: '1px solid var(--border-subtle)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 14px',
      gap: '6px',
      minHeight: 'calc(100vh - 70px)',
    }}>
      <div style={{
        padding: '0 12px 14px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--text-muted)',
        }}>
          Navigation
        </span>
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 800,
          padding: '2px 6px',
          borderRadius: '4px',
          background: 'rgba(255, 255, 255, 0.08)',
          color: 'var(--cyan-300)',
          textTransform: 'uppercase',
        }}>
          {role}
        </span>
      </div>

      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;

        return (
          <button
            key={item.id}
            onClick={() => onSelectTab(item.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              padding: '11px 14px',
              borderRadius: 'var(--radius-sm)',
              border: isActive ? '1px solid var(--border-active)' : '1px solid transparent',
              background: isActive 
                ? 'linear-gradient(90deg, rgba(14, 165, 233, 0.18), rgba(14, 165, 233, 0.04))' 
                : 'transparent',
              color: isActive ? 'var(--cyan-400)' : 'var(--text-secondary)',
              fontSize: '0.875rem',
              fontWeight: isActive ? 700 : 500,
              cursor: 'pointer',
              transition: 'var(--transition-smooth)',
              textAlign: 'left',
            }}
            onMouseEnter={(e) => {
              if (!isActive) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                e.currentTarget.style.color = 'var(--text-main)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isActive) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Icon size={19} color={isActive ? 'var(--cyan-400)' : 'var(--text-muted)'} />
              <span>{item.label}</span>
            </div>

            {item.badge && (
              <span style={{
                fontSize: '0.65rem',
                fontWeight: 800,
                padding: '2px 6px',
                borderRadius: '4px',
                background: 'rgba(56, 189, 248, 0.15)',
                color: 'var(--cyan-400)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
              }}>
                {item.badge}
              </span>
            )}

            {item.count > 0 && (
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: '10px',
                background: '#ef4444',
                color: '#fff',
              }}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}

      <div style={{ marginTop: 'auto', padding: '16px 12px 0 12px', borderTop: '1px solid var(--border-subtle)' }}>
        <div style={{
          padding: '12px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(14, 165, 233, 0.08)',
          border: '1px solid rgba(14, 165, 233, 0.2)',
        }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cyan-400)', marginBottom: '4px' }}>
            System Integrity
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
            Role-scoped authorization verified. Telemetry simulation active.
          </div>
        </div>
      </div>
    </aside>
  );
}