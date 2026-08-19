import React, { useState, useEffect } from 'react';
import { Sparkles, X, FastForward, AlertTriangle, Mail, Navigation, ExternalLink, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

export default function DemoSuiteModal({
  isOpen,
  onClose,
  session,
  onRefreshSession,
  isSimulatingMovement,
  toggleSimulatedMovement
}) {
  const [notifications, setNotifications] = useState([]);
  const [loadingAction, setLoadingAction] = useState(false);
  const [msg, setMsg] = useState('');
  const [activeTab, setActiveTab] = useState('controls'); // 'controls' | 'notifications'

  const fetchNotificationLogs = async () => {
    try {
      const data = await api.getDemoNotifications();
      setNotifications(data.notifications || []);
    } catch (e) {
      console.error('Failed to load notification logs:', e);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchNotificationLogs();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFastForwardCheckIn = async () => {
    try {
      setLoadingAction(true);
      setMsg('');
      const res = await api.fastForwardCheckIn();
      setMsg(`⚡ Check-in fast-forwarded! Status is now CHECK_IN_REQUIRED.`);
      await onRefreshSession();
    } catch (err) {
      setMsg(`Error: ${err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleSimulateMissedCheckIn = async () => {
    try {
      setLoadingAction(true);
      setMsg('');
      const res = await api.simulateMissedCheckIn();
      setMsg(`🚨 Missed check-in simulated! Escalated to SOS_TRIGGERED and dispatched emergency tokens.`);
      await onRefreshSession();
      await fetchNotificationLogs();
    } catch (err) {
      setMsg(`Error: ${err.message}`);
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '650px', border: '1px solid #6366f1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <Sparkles size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '19px', margin: 0 }}>Hackathon Demo Suite & Debugger</h2>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                Real backend state transitions & notification verifier for judges
              </p>
            </div>
          </div>
          <button onClick={onClose} className="nav-link" style={{ padding: '6px' }}>
            <X size={20} />
          </button>
        </div>

        {/* Tab switcher */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border)', paddingBottom: '10px', marginBottom: '16px' }}>
          <button 
            onClick={() => setActiveTab('controls')}
            className={`btn ${activeTab === 'controls' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '6px 14px', fontSize: '13px' }}
          >
            ⚡ Fast Simulation Actions
          </button>
          <button 
            onClick={() => { setActiveTab('notifications'); fetchNotificationLogs(); }}
            className={`btn ${activeTab === 'notifications' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '6px 14px', fontSize: '13px' }}
          >
            <Mail size={14} /> Dispatched Emails & Tokens ({notifications.length})
          </button>
        </div>

        {msg && (
          <div style={{ background: 'rgba(99, 102, 241, 0.15)', border: '1px solid #6366f1', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '13px', color: '#c7d2fe' }}>
            {msg}
          </div>
        )}

        {activeTab === 'controls' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: 'var(--bg-card-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '15px', color: 'var(--warning-amber)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FastForward size={16} /> 1. Make Check-In Due Now
              </h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Fast-forwards the active session's timer so the prominent "ARE YOU SAFE?" modal appears immediately.
              </p>
              <button 
                onClick={handleFastForwardCheckIn}
                disabled={loadingAction || !session || session.status !== 'ACTIVE'}
                className="btn btn-secondary"
                style={{ width: '100%', borderColor: 'var(--warning-amber)', color: '#fbbf24' }}
              >
                Trigger Check-In Due
              </button>
            </div>

            <div style={{ background: 'var(--bg-card-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '15px', color: 'var(--danger-red)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={16} /> 2. Simulate Missed Check-In (Core Judge Flow)
              </h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Simulates grace period expiration without response: Transitions state machine to <code>SOS_TRIGGERED</code>, generates secure token links, and dispatches real email notifications to trusted contacts.
              </p>
              <button 
                onClick={handleSimulateMissedCheckIn}
                disabled={loadingAction || !session || (session.status !== 'ACTIVE' && session.status !== 'CHECK_IN_REQUIRED')}
                className="btn btn-danger"
                style={{ width: '100%' }}
              >
                Simulate Missed Check-In Escalation
              </button>
            </div>

            <div style={{ background: 'var(--bg-card-subtle)', padding: '14px', borderRadius: '10px', border: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '15px', color: 'var(--primary-blue)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Navigation size={16} /> 3. Live GPS Path Movement Simulator
              </h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                Simulates real walking movement on the map every 3 seconds to demonstrate live GPS tracking and accuracy circles.
              </p>
              <button 
                onClick={toggleSimulatedMovement}
                className={`btn ${isSimulatingMovement ? 'btn-danger' : 'btn-primary'}`}
                style={{ width: '100%' }}
              >
                {isSimulatingMovement ? 'Stop Simulated Walking' : 'Start Simulated Walking Movement'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Real backend email notification log with secure contact links:
              </span>
              <button onClick={fetchNotificationLogs} className="nav-link" style={{ padding: '4px 8px', fontSize: '12px' }}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>

            {notifications.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', background: 'var(--bg-card-subtle)', borderRadius: '8px' }}>
                <Mail size={32} color="var(--text-muted)" style={{ margin: '0 auto 8px' }} />
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  No emergency notifications dispatched yet. Start a session and trigger SOS or missed check-in to generate records.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '350px', overflowY: 'auto' }}>
                {notifications.map((n) => {
                  const emergencyUrl = n.token_hash ? `#/emergency/${n.token_hash}` : null;
                  return (
                    <div key={n.id} style={{ background: 'var(--bg-card-subtle)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#ff8a8a' }}>
                            {n.subject}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            To: <strong>{n.recipient}</strong> ({n.contact_name || 'Contact'} &bull; {n.relationship || 'Emergency'})
                          </div>
                        </div>
                        <span style={{ fontSize: '11px', background: 'rgba(16,185,129,0.15)', color: 'var(--safe-green)', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>
                          {n.status}
                        </span>
                      </div>

                      {n.token_hash && (
                        <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
                          <a 
                            href={emergencyUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="btn btn-primary"
                            style={{ padding: '4px 10px', fontSize: '12px' }}
                          >
                            <ExternalLink size={12} /> Open as {n.contact_name || 'Contact'}
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
