import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Shield, Users, History, Sparkles, LogOut, Navigation, LogIn, User } from 'lucide-react';
import { api } from './services/api';
import { useGeolocation } from './hooks/useGeolocation';

import Dashboard from './components/Dashboard';
import TrustedContactsView from './components/TrustedContactsView';
import SafetyHistoryView from './components/SafetyHistoryView';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import EmergencyViewer from './components/EmergencyViewer';
import DemoSuiteModal from './components/DemoSuiteModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [currentTab, setCurrentTab] = useState('dashboard'); // 'dashboard' | 'contacts' | 'history' | 'landing'
  const [emergencyToken, setEmergencyToken] = useState(null);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const {
    location,
    isSimulatingMovement,
    toggleSimulatedMovement
  } = useGeolocation();

  const lastLocationSyncRef = useRef(0);

  // Parse Hash & Routes
  const parseRoute = () => {
    const hash = window.location.hash || '';
    const path = window.location.pathname || '';

    // Check emergency token route
    if (hash.startsWith('#/emergency/') || hash.startsWith('#emergency/')) {
      const token = hash.replace(/^#\/?emergency\//, '');
      setEmergencyToken(token);
      return;
    }
    if (path.startsWith('/emergency/')) {
      const token = path.replace(/^\/emergency\//, '');
      setEmergencyToken(token);
      return;
    }

    setEmergencyToken(null);
    if (hash === '#contacts') setCurrentTab('contacts');
    else if (hash === '#history') setCurrentTab('history');
    else if (hash === '#landing') setCurrentTab('landing');
    else setCurrentTab('dashboard');
  };

  useEffect(() => {
    parseRoute();
    window.addEventListener('hashchange', parseRoute);
    return () => window.removeEventListener('hashchange', parseRoute);
  }, []);

  // Fetch Current User & Session
  const refreshUserAndSession = useCallback(async () => {
    const token = localStorage.getItem('safeguard_token');
    if (!token) {
      setUser(null);
      setActiveSession(null);
      setLoadingInitial(false);
      return;
    }

    try {
      const userData = await api.getMe();
      setUser(userData.user);

      // Fetch active session
      const sessionData = await api.getActiveSession();
      setActiveSession(sessionData.session);

      // Fetch contacts
      const contactsData = await api.getContacts();
      setContacts(contactsData.contacts || []);
    } catch (err) {
      console.warn('Auth token expired or invalid:', err.message);
      localStorage.removeItem('safeguard_token');
      setUser(null);
      setActiveSession(null);
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    refreshUserAndSession();
  }, [refreshUserAndSession]);

  // Periodic polling for real-time safety state machine updates
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      try {
        const sessionData = await api.getActiveSession();
        setActiveSession(sessionData.session);
      } catch (err) { }
    }, 4000);

    return () => clearInterval(interval);
  }, [user]);

  // Throttled Geolocation Sync to Backend (every 20 seconds or on significant move)
  useEffect(() => {
    if (!activeSession || (activeSession.status !== 'ACTIVE' && activeSession.status !== 'CHECK_IN_REQUIRED')) return;

    const now = Date.now();
    if (now - lastLocationSyncRef.current > 18000) {
      lastLocationSyncRef.current = now;
      api.sendLocation(activeSession.id, {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy
      }).catch(() => { });
    }
  }, [activeSession, location]);

  // Actions
  const handleStartSession = async (sessionData) => {
    const res = await api.startSession(sessionData);
    setActiveSession(res.session);
    setCurrentTab('dashboard');
    window.location.hash = '#dashboard';
  };

  const handleConfirmCheckIn = async (sessionId) => {
    const res = await api.confirmCheckIn(sessionId);
    setActiveSession(res.session);
  };

  const handleTriggerSos = async (sessionId) => {
    try {
      let res;
      if (sessionId) {
        res = await api.triggerManualSos(sessionId, {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy
        });
      } else {
        res = await api.quickSos({
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy
        });
      }
      await refreshUserAndSession();
    } catch (e) {
      alert(e.message || 'Failed to trigger SOS');
    }
  };

  const handleResolveEmergency = async (sessionId, notes) => {
    const res = await api.resolveEmergency(sessionId, notes);
    setActiveSession(res.session);
  };

  const handleCancelSession = async (sessionId) => {
    if (!window.confirm('Are you sure you want to end this safety journey?')) return;
    await api.cancelSession(sessionId);
    setActiveSession(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('safeguard_token');
    setUser(null);
    setActiveSession(null);
    setCurrentTab('landing');
    window.location.hash = '#landing';
  };

  // If viewing emergency token route as trusted contact
  if (emergencyToken) {
    return (
      <div className="app-container">
        <header className="navbar">
          <div className="navbar-inner">
            <a href="#dashboard" className="brand">
              <div className="brand-icon" style={{ background: 'var(--danger-red)' }}>
                <Shield size={20} />
              </div>
              <span>Rakshak Emergency Portal</span>
            </a>
            <a href="#dashboard" className="btn btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }}>
              Back to Home
            </a>
          </div>
        </header>
        <main className="main-content">
          <EmergencyViewer token={emergencyToken} />
        </main>
      </div>
    );
  }

  const isEmergency = activeSession?.status === 'SOS_TRIGGERED';
  const isCheckInDue = activeSession?.status === 'CHECK_IN_REQUIRED';

  return (
    <div className="app-container">
      {/* Navigation Header */}
      <header className="navbar">
        <div className="navbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <a
              href={user ? '#dashboard' : '#landing'}
              className="brand"
              onClick={() => { if (user) setCurrentTab('dashboard'); else setCurrentTab('landing'); }}
            >
              <div className="brand-icon">
                <Shield size={20} />
              </div>
              <span>Rakshak</span>
            </a>

            {user && activeSession && (
              <div>
                {isEmergency ? (
                  <span className="status-pill danger" style={{ fontSize: '11px', padding: '4px 10px' }}>
                    🔴 SOS ACTIVE
                  </span>
                ) : isCheckInDue ? (
                  <span className="status-pill warning" style={{ fontSize: '11px', padding: '4px 10px' }}>
                    🟡 CHECK-IN DUE
                  </span>
                ) : (
                  <span className="status-pill safe" style={{ fontSize: '11px', padding: '4px 10px' }}>
                    🟢 SAFE
                  </span>
                )}
              </div>
            )}
          </div>

          <nav className="nav-links">
            {user ? (
              <>
                <a
                  href="#dashboard"
                  className={`nav-link ${currentTab === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setCurrentTab('dashboard')}
                >
                  <Navigation size={16} /> Dashboard
                </a>
                <a
                  href="#contacts"
                  className={`nav-link ${currentTab === 'contacts' ? 'active' : ''}`}
                  onClick={() => setCurrentTab('contacts')}
                >
                  <Users size={16} /> Contacts ({contacts.length})
                </a>
                <a
                  href="#history"
                  className={`nav-link ${currentTab === 'history' ? 'active' : ''}`}
                  onClick={() => setCurrentTab('history')}
                >
                  <History size={16} /> History
                </a>
                <button
                  onClick={handleLogout}
                  className="nav-link"
                  title={`Logged in as ${user.full_name}`}
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="btn btn-primary"
                  style={{ padding: '8px 16px', fontSize: '14px' }}
                >
                  <LogIn size={15} /> Sign In
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main View Area */}
      <main className="main-content">
        {!user ? (
          <LandingPage
            onGetStarted={() => setIsAuthModalOpen(true)}
            onDemoLogin={() => {
              setIsAuthModalOpen(true);
            }}
          />
        ) : (
          <>
            {currentTab === 'dashboard' && (
              <Dashboard
                user={user}
                session={activeSession}
                contacts={contacts}
                currentLocation={location}
                isSimulatingMovement={isSimulatingMovement}
                onStartSession={handleStartSession}
                onConfirmCheckIn={handleConfirmCheckIn}
                onTriggerSos={handleTriggerSos}
                onResolveEmergency={handleResolveEmergency}
                onCancelSession={handleCancelSession}
                onOpenDemoSuite={() => setIsDemoModalOpen(true)}
              />
            )}

            {currentTab === 'contacts' && (
              <TrustedContactsView
                contacts={contacts}
                onRefresh={refreshUserAndSession}
              />
            )}

            {currentTab === 'history' && (
              <SafetyHistoryView />
            )}
          </>
        )}
      </main>

      {/* Floating Demo Control Trigger for Hackathon Judges */}
      <div className="demo-toolbar">
        <Sparkles size={16} color="#a5b4fc" />
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#e0e7ff' }}>Judge Demo Mode</span>
        <button
          onClick={() => setIsDemoModalOpen(true)}
          className="btn btn-primary"
          style={{ padding: '4px 10px', fontSize: '12px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
        >
          Open Controls
        </button>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={async () => {
          await refreshUserAndSession();
          setCurrentTab('dashboard');
          window.location.hash = '#dashboard';
        }}
      />

      {/* Demo Suite Modal */}
      <DemoSuiteModal
        isOpen={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
        session={activeSession}
        onRefreshSession={refreshUserAndSession}
        isSimulatingMovement={isSimulatingMovement}
        toggleSimulatedMovement={toggleSimulatedMovement}
      />
    </div>
  );
}
