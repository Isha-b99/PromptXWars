import React, { useState, useEffect } from 'react';
import { History, Navigation, CheckCircle2, ShieldAlert, XCircle, Clock, MapPin, ChevronRight, X, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';

export default function SafetyHistoryView() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const data = await api.getHistory();
      setSessions(data.sessions || []);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleOpenTimeline = async (sessionId) => {
    setSelectedSessionId(sessionId);
    setTimelineLoading(true);
    try {
      const data = await api.getTimeline(sessionId);
      setTimelineEvents(data.events || []);
    } catch (err) {
      console.error('Failed to load timeline:', err);
    } finally {
      setTimelineLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="status-pill safe"><span className="status-dot"></span> Active</span>;
      case 'CHECK_IN_REQUIRED':
        return <span className="status-pill warning"><span className="status-dot"></span> Check-in Due</span>;
      case 'SOS_TRIGGERED':
        return <span className="status-pill danger"><span className="status-dot"></span> SOS Triggered</span>;
      case 'RESOLVED':
        return <span className="status-pill safe"><CheckCircle2 size={12} /> Resolved Safely</span>;
      case 'CANCELLED':
        return <span className="status-pill" style={{ background: 'rgba(100,116,139,0.2)', color: '#94a3b8' }}>Completed / Ended</span>;
      default:
        return <span className="status-pill">{status}</span>;
    }
  };

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '26px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <History size={28} color="var(--primary-blue)" />
            Safety Journey History
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Real audit trail of your safety sessions, check-in records, and emergency events.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: 'var(--text-secondary)' }}>Loading history records from database...</p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Navigation size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>No Safety Journeys Yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '400px', margin: '0 auto' }}>
            When you start and complete safety sessions, their full audit logs and check-ins will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {sessions.map((sess) => (
            <div 
              key={sess.id}
              className="card"
              style={{
                cursor: 'pointer',
                transition: 'border-color 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px'
              }}
              onClick={() => handleOpenTimeline(sess.id)}
            >
              <div style={{ flex: '1 1 300px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <h3 style={{ fontSize: '18px', margin: 0 }}>{sess.destination}</h3>
                  {getStatusBadge(sess.status)}
                </div>

                <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={14} />
                    {new Date(sess.started_at).toLocaleDateString([], { month: 'short', day: 'numeric' })} at {new Date(sess.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span>
                    Check-ins: <strong>{sess.successful_checkins}</strong> / {sess.total_checkins}
                  </span>
                  {sess.emergency_count > 0 && (
                    <span style={{ color: 'var(--danger-red)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertTriangle size={13} /> {sess.emergency_count} SOS Event(s)
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--primary-blue)', fontSize: '14px', fontWeight: 600 }}>
                View Activity Timeline <ChevronRight size={16} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Activity Timeline Modal */}
      {selectedSessionId && (
        <div className="modal-backdrop" onClick={() => setSelectedSessionId(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h2 style={{ fontSize: '20px', margin: 0 }}>Session Activity Timeline</h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Session ID: {selectedSessionId}</p>
              </div>
              <button onClick={() => setSelectedSessionId(null)} className="nav-link" style={{ padding: '6px' }}>
                <X size={20} />
              </button>
            </div>

            {timelineLoading ? (
              <p style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>Loading timeline events...</p>
            ) : timelineEvents.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No detailed timeline events logged for this session.</p>
            ) : (
              <div className="timeline">
                {timelineEvents.map((evt, idx) => {
                  const isSos = evt.event_type.includes('SOS');
                  const isCheckin = evt.event_type.includes('CHECK_IN');
                  const isResolved = evt.event_type.includes('RESOLVED');

                  return (
                    <div key={evt.id || idx} className="timeline-item">
                      <div className={`timeline-dot ${isSos ? 'sos' : (isCheckin ? 'checkin' : (isResolved ? 'resolved' : ''))}`} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ fontWeight: 600, fontSize: '14px', color: isSos ? '#ff8a8a' : (isCheckin ? '#fbbf24' : 'var(--text-primary)') }}>
                          {evt.title}
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {new Date(evt.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                      {evt.description && (
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          {evt.description}
                        </p>
                      )}
                      {evt.latitude && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                          <MapPin size={11} /> Coordinates: {evt.latitude.toFixed(5)}, {evt.longitude.toFixed(5)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
