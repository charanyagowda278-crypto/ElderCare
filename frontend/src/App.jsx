import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import SimulatorModal from './components/SimulatorModal';

import DashboardPage from './pages/DashboardPage';
import LiveMonitoringPage from './pages/LiveMonitoringPage';
import ResidentProfilePage from './pages/ResidentProfilePage';
import ActivityMonitoringPage from './pages/ActivityMonitoringPage';
import HistoricalDataPage from './pages/HistoricalDataPage';
import MLRiskAnalysisPage from './pages/MLRiskAnalysisPage';
import AlertsPage from './pages/AlertsPage';
import ReportsPage from './pages/ReportsPage';
import HardwareStatusPage from './pages/HardwareStatusPage';
import LoginPage from './pages/LoginPage';
import FamilyPortalPage from './pages/FamilyPortalPage';
import DoctorPortalPage from './pages/DoctorPortalPage';
import AdminPortalPage from './pages/AdminPortalPage';
import DailyActivitiesPage from './pages/DailyActivitiesPage';
import MedicationManagementPage from './pages/MedicationManagementPage';
import SocialWellbeingPage from './pages/SocialWellbeingPage';
import EmergencySOSPage from './pages/EmergencySOSPage';
import ShiftHandoverPage from './pages/ShiftHandoverPage';
import AppointmentsPage from './pages/AppointmentsPage';

import api from './services/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState({
    full_name: 'Nurse Sarah Jenkins, RN',
    role: 'caregiver',
    username: 'caregiver',
  });
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [residents, setResidents] = useState([]);
  const [activeResident, setActiveResident] = useState(null);
  const [latestTelemetry, setLatestTelemetry] = useState(null);
  const [liveStream, setLiveStream] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState('DISCONNECTED');
  const [deviceMode, setDeviceMode] = useState('DISCONNECTED');
  const [lastSeenTime, setLastSeenTime] = useState(null);
  
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  // Determine initial portal based on role
  const getInitialTabForRole = (role) => {
    switch (role) {
      case 'family':
        return 'family';
      case 'doctor':
        return 'doctor';
      case 'admin':
        return 'admin';
      default:
        return 'dashboard';
    }
  };

  // 1. Initial Load: Residents & Current User
  useEffect(() => {
    const initializeData = async () => {
      try {
        const user = await api.getCurrentUser().catch(() => null);
        if (user) {
          setCurrentUser(user);
          setActiveTab(getInitialTabForRole(user.role));
        }

        const resList = await api.getResidents().catch(() => []);
        setResidents(resList || []);
        if (resList && resList.length > 0) {
          setActiveResident(resList[0]);
        }
      } catch (err) {
        console.warn('Initial data load warning:', err);
      }
    };
    initializeData();
  }, []);

  // 2. Continuous Polling: Telemetry & Alerts every 3 seconds
  const fetchTelemetry = async () => {
    if (!activeResident) return;
    try {
      // Latest reading
      const latest = await api.getResidentLatest(activeResident.id);
      setLatestTelemetry(latest);

      // Stream array for live chart
      const stream = await api.getResidentStream(activeResident.id, 25);
      setLiveStream(stream || []);

      // Device Status
      const devices = await api.getDevices();
      const dev = devices.find(d => d.resident_id === activeResident.id);
      if (dev) {
        setDeviceStatus(dev.status || 'DISCONNECTED');
        setDeviceMode(dev.mode || dev.status || 'DISCONNECTED');
        setLastSeenTime(dev.last_seen || null);
      } else {
        setDeviceStatus('DISCONNECTED');
        setDeviceMode('DISCONNECTED');
        setLastSeenTime(null);
      }

      // Alerts
      const alertData = await api.getAlerts();
      setAlerts(alertData || []);
    } catch (err) {
      // Backend may be starting or offline
    }
  };

  useEffect(() => {
    fetchTelemetry();
    const timer = setInterval(fetchTelemetry, 3000);
    return () => clearInterval(timer);
  }, [activeResident?.id]);

  const handleTelemetrySent = (resp) => {
    fetchTelemetry();
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setActiveTab(getInitialTabForRole(user.role));
  };

  const activeAlertsCount = alerts.filter(a => !a.is_resolved).length;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <Navbar
        residents={residents}
        activeResident={activeResident}
        onSelectResident={(res) => setActiveResident(res)}
        deviceStatus={deviceStatus}
        deviceMode={deviceMode}
        lastSeenTime={lastSeenTime}
        latestTelemetry={latestTelemetry}
        activeAlertsCount={activeAlertsCount}
        currentUser={currentUser}
        onOpenSimulator={() => setSimulatorOpen(true)}
        onOpenAlerts={() => setActiveTab('alerts')}
        onLogout={() => {
          api.logout();
          setCurrentUser(null);
          setActiveTab('login');
        }}
        onSosTriggered={fetchTelemetry}
      />

      <div style={{ display: 'flex', flex: 1 }}>
        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab)}
          alertsCount={activeAlertsCount}
          currentUser={currentUser}
        />

        {/* Main Content Area */}
        <main style={{
          flex: 1,
          padding: '28px',
          maxWidth: '1600px',
          margin: '0 auto',
          width: '100%',
        }}>
          {activeTab === 'family' && (
            <FamilyPortalPage
              currentUser={currentUser}
            />
          )}

          {activeTab === 'doctor' && (
            <DoctorPortalPage
              currentUser={currentUser}
            />
          )}

          {activeTab === 'admin' && (
            <AdminPortalPage
              currentUser={currentUser}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage
              activeResident={activeResident}
              latestTelemetry={latestTelemetry}
              liveStream={liveStream}
              alerts={alerts}
              deviceStatus={deviceStatus}
              onNavigate={(tab) => setActiveTab(tab)}
              onOpenSimulator={() => setSimulatorOpen(true)}
              onRefresh={fetchTelemetry}
              residents={residents}
              onSelectResident={(res) => setActiveResident(res)}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'sos' && (
            <EmergencySOSPage
              activeResident={activeResident}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'handover' && (
            <ShiftHandoverPage
              currentUser={currentUser}
              activeResident={activeResident}
            />
          )}

          {activeTab === 'appointments' && (
            <AppointmentsPage
              activeResident={activeResident}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'activities' && (
            <DailyActivitiesPage
              activeResident={activeResident}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'medications' && (
            <MedicationManagementPage
              activeResident={activeResident}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'social' && (
            <SocialWellbeingPage
              activeResident={activeResident}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'live' && (
            <LiveMonitoringPage
              activeResident={activeResident}
              latestTelemetry={latestTelemetry}
              liveStream={liveStream}
              deviceStatus={deviceStatus}
              onOpenSimulator={() => setSimulatorOpen(true)}
            />
          )}

          {activeTab === 'profile' && (
            <ResidentProfilePage
              residents={residents}
              activeResident={activeResident}
              onSelectResident={(res) => setActiveResident(res)}
              onResidentCreated={(newRes) => {
                setResidents(prev => [...prev, newRes]);
                setActiveResident(newRes);
                fetchTelemetry();
              }}
              onResidentUpdated={(updated) => {
                setResidents(prev => prev.map(item => item.id === updated.id ? updated : item));
                setActiveResident(updated);
                fetchTelemetry();
              }}
              onResidentDischarged={(dischargedId) => {
                setResidents(prev => {
                  const filtered = prev.filter(item => item.id !== dischargedId);
                  if (filtered.length > 0) setActiveResident(filtered[0]);
                  return filtered;
                });
                fetchTelemetry();
              }}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityMonitoringPage
              activeResident={activeResident}
              latestTelemetry={latestTelemetry}
              liveStream={liveStream}
              onOpenSimulator={() => setSimulatorOpen(true)}
            />
          )}

          {activeTab === 'history' && (
            <HistoricalDataPage
              activeResident={activeResident}
            />
          )}

          {activeTab === 'ml' && (
            <MLRiskAnalysisPage
              activeResident={activeResident}
              latestTelemetry={latestTelemetry}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsPage
              alerts={alerts}
              activeResident={activeResident}
              onRefreshAlerts={fetchTelemetry}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsPage
              activeResident={activeResident}
            />
          )}

          {activeTab === 'hardware' && (
            <HardwareStatusPage
              onOpenSimulator={() => setSimulatorOpen(true)}
            />
          )}

          {activeTab === 'login' && (
            <LoginPage
              onLoginSuccess={handleLoginSuccess}
            />
          )}
        </main>
      </div>

      {/* Sensor Simulator Modal */}
      <SimulatorModal
        isOpen={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        activeResident={activeResident}
        onTelemetrySent={handleTelemetrySent}
      />
    </div>
  );
}