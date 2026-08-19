import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, CheckCircle2, Navigation, Clock, Users, MapPin, AlertTriangle, Sparkles, Check, Phone } from 'lucide-react';
import LeafletMap from './LeafletMap';
import HoldSosButton from './HoldSosButton';
import CheckInBanner from './CheckInBanner';
import StartSessionModal from './StartSessionModal';
import ResolveEmergencyModal from './ResolveEmergencyModal';

export default function Dashboard({
  user,
  session,
  contacts,
  currentLocation,
  isSimulatingMovement,
  onStartSession,
  onConfirmCheckIn,
  onTriggerSos,
  onResolveEmergency,
  onCancelSession,
  onOpenDemoSuite
}) {
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [countdownText, setCountdownText] = useState('--:--');

  // Next check-in countdown calculation
  useEffect(() => {
    if (!session || session.status !== 'ACTIVE') return;

    const updateCountdown = () => {
      const nextTime = new Date(session.next_check_in).getTime();
      const now = Date.now();
      const diffSecs = Math.max(0, Math.ceil((nextTime - now) / 1000));
      const mins = Math.floor(diffSecs / 60);
      const secs = diffSecs % 60;
      setCountdownText(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [session]);

  const isEmergency = session?.status === 'SOS_TRIGGERED';
  const isCheckInDue = session?.status === 'CHECK_IN_REQUIRED';
  const isActive = session?.status === 'ACTIVE';

  const lat = session?.last_location_latitude || currentLocation?.latitude || 40.7128;
  const lng = session?.last_location_longitude || currentLocation?.longitude || -74.0060;
  const acc = session?.last_location_accuracy || currentLocation?.accuracy || 12;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. Check-In Required Warning Banner */}
      {isCheckInDue && (
        <CheckInBanner 
          session={session}
          onConfirmSafe={() => onConfirmCheckIn(session.id)}
          onTriggerSos={() => onTriggerSos(session.id)}
        />
      )}

      {/* 2. SOS Emergency Active Banner */}
      {isEmergency && (
        <div className="sos-banner">
          <div className="sos-banner-header">
            <div className="sos-title">
              <ShieldAlert size={32} color="#ef4444" />
              <div>
                <h2 style={{ fontSize: '24px', margin: 0, color: '#ff6b6b' }}>🚨 SOS EMERGENCY ACTIVE</h2>
                <p style={{ fontSize: '13px', color: '#fca5a5', margin: '2px 0 0 0' }}>
                  Emergency alerts and live tracking links have been dispatched to your trusted contacts.
                </p>
              </div>
            </div>

            <button 
              onClick={() => setIsResolveModalOpen(true)}
              className="btn btn-safe btn-lg"
              style={{ fontWeight: 'bold' }}
            >
              <CheckCircle2 size={20} /> I'M SAFE — RESOLVE EMERGENCY
            </button>
          </div>
        </div>
      )}

      {/* Top Status & Overview Bar */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: isEmergency ? 'var(--danger-red-light)' : (isCheckInDue ? 'var(--warning-amber-light)' : 'var(--safe-green-light)'),
            color: isEmergency ? 'var(--danger-red)' : (isCheckInDue ? 'var(--warning-amber)' : 'var(--safe-green)'),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {isEmergency ? <ShieldAlert size={26} /> : (isCheckInDue ? <AlertTriangle size={26} /> : <Shield size={26} />)}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ fontSize: '20px', margin: 0 }}>Safety Monitor</h2>
              {isEmergency ? (
                <span className="status-pill danger"><span className="status-dot" /> 🔴 SOS ACTIVE</span>
              ) : isCheckInDue ? (
                <span className="status-pill warning"><span className="status-dot" /> 🟡 CHECK-IN REQUIRED</span>
              ) : isActive ? (
                <span className="status-pill safe"><span className="status-dot" /> 🟢 SAFE & ACTIVE</span>
              ) : (
                <span className="status-pill" style={{ background: 'var(--bg-card-subtle)', color: 'var(--text-secondary)' }}>STANDBY (NO ACTIVE SESSION)</span>
              )}
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
              {isActive 
                ? `Destination: "${session.destination}" &bull; Next check-in in ${countdownText}` 
                : (isEmergency ? 'Emergency live response in progress' : 'Ready to start a new safety journey')}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {!session ? (
            <button 
              onClick={() => setIsStartModalOpen(true)}
              className="btn btn-safe btn-lg"
            >
              <Navigation size={18} /> START SAFETY SESSION
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '8px' }}>
              {isActive && (
                <button 
                  onClick={() => onConfirmCheckIn(session.id)}
                  className="btn btn-safe"
                  title="Check in early"
                >
                  <CheckCircle2 size={16} /> Confirm I'm Safe
                </button>
              )}
              {!isEmergency && (
                <button 
                  onClick={() => onCancelSession(session.id)}
                  className="btn btn-secondary"
                  title="Conclude journey safely"
                >
                  End Journey
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Dashboard 2-Column Grid */}
      <div className="dashboard-grid">
        {/* Left Column: Real Map & Location Card */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <MapPin size={18} color="var(--primary-blue)" />
              Real-Time Location Tracking
            </h3>
            {currentLocation?.isRealGps && (
              <span style={{ fontSize: '12px', color: 'var(--safe-green)', background: 'var(--safe-green-light)', padding: '2px 8px', borderRadius: '4px', fontWeight: 600 }}>
                ● Real GPS Connected
              </span>
            )}
          </div>

          <LeafletMap 
            latitude={lat}
            longitude={lng}
            accuracy={acc}
            isEmergency={isEmergency}
            userName={`${user?.full_name || 'You'} (Live GPS)`}
            height="320px"
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '16px', fontSize: '13px' }}>
            <div style={{ background: 'var(--bg-card-subtle)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>GPS Accuracy</div>
              <div style={{ fontWeight: '600' }}>~{Math.round(acc)} meters radius</div>
            </div>
            <div style={{ background: 'var(--bg-card-subtle)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Last Updated</div>
              <div style={{ fontWeight: '600' }}>
                {session?.last_location_at ? new Date(session.last_location_at).toLocaleTimeString() : 'Just now'}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Session Status & Manual SOS 3s Hold Button */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Active Session Info Card */}
          {session ? (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '14px' }}>
                <Clock size={18} color="var(--primary-blue)" />
                Active Journey Details
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Destination</span>
                  <span style={{ fontWeight: 600 }}>{session.destination}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Expected Arrival</span>
                  <span style={{ fontWeight: 600 }}>
                    {new Date(session.expected_arrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Next Check-In</span>
                  <span style={{ fontWeight: 600, color: isCheckInDue ? '#fbbf24' : 'var(--safe-green)', fontFamily: 'var(--font-mono)' }}>
                    {isCheckInDue ? 'DUE NOW' : countdownText}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Alerted Contacts</span>
                  <span style={{ fontSize: '12px', background: 'var(--bg-card-subtle)', padding: '2px 8px', borderRadius: '4px' }}>
                    {session.contacts?.length || contacts.length} Contact(s) Protected
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '30px 20px' }}>
              <Navigation size={36} color="var(--safe-green)" style={{ margin: '0 auto 12px' }} />
              <h4 style={{ fontSize: '17px', marginBottom: '6px' }}>No Journey Currently Active</h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Heading out alone? Start a safety session to enable automatic check-in monitoring and emergency escalation.
              </p>
              <button 
                onClick={() => setIsStartModalOpen(true)}
                className="btn btn-safe"
                style={{ width: '100%' }}
              >
                Start Safety Session Now
              </button>
            </div>
          )}

          {/* 3-Second Hold SOS Button Card */}
          <div className="card" style={{ borderColor: isEmergency ? 'var(--danger-red)' : 'var(--border)' }}>
            <h3 className="card-title" style={{ color: '#ff6b6b' }}>
              <ShieldAlert size={18} color="var(--danger-red)" />
              Emergency SOS Control
            </h3>

            <HoldSosButton 
              onTriggerSos={() => onTriggerSos(session?.id)}
              disabled={isEmergency}
            />
          </div>
        </div>
      </div>

      {/* Start Session Modal */}
      <StartSessionModal 
        isOpen={isStartModalOpen}
        onClose={() => setIsStartModalOpen(false)}
        onSessionStarted={onStartSession}
        contacts={contacts}
        currentLocation={currentLocation}
      />

      {/* Resolve Emergency Modal */}
      <ResolveEmergencyModal 
        isOpen={isResolveModalOpen}
        onClose={() => setIsResolveModalOpen(false)}
        onResolve={onResolveEmergency}
        sessionId={session?.id}
      />
    </div>
  );
}
