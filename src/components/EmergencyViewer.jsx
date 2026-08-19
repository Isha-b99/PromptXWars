import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle2, Phone, MapPin, Clock, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';
import LeafletMap from './LeafletMap';

export default function EmergencyViewer({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefreshed, setLastRefreshed] = useState(Date.now());

  const fetchEmergencyStatus = async () => {
    try {
      setLoading(true);
      const res = await api.getEmergencyView(token);
      setData(res.emergency);
      setError(null);
      setLastRefreshed(Date.now());
    } catch (err) {
      setError(err.message || 'Unable to load emergency tracking details. The link may have expired or is invalid.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmergencyStatus();
    // Auto-poll status every 10 seconds so trusted contacts see live updates
    const interval = setInterval(fetchEmergencyStatus, 10000);
    return () => clearInterval(interval);
  }, [token]);

  if (loading && !data) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid var(--border)', borderTopColor: 'var(--danger-red)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: 'var(--text-secondary)' }}>Loading secure emergency tracking data...</p>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ maxWidth: '600px', margin: '40px auto', padding: '24px' }}>
        <div className="card" style={{ textAlign: 'center', borderColor: 'var(--danger-red)' }}>
          <AlertTriangle size={48} color="var(--danger-red)" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '20px', marginBottom: '8px' }}>Emergency Link Notice</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>{error}</p>
          <a href="#dashboard" className="btn btn-secondary">Go to Rakshak Home</a>
        </div>
      </div>
    );
  }

  const isResolved = data.status === 'RESOLVED';
  const coords = data.lastLocation;
  const reasonText = data.eventType === 'MISSED_CHECKIN'
    ? 'Missed safety check-in (Failed to confirm safety during grace period)'
    : 'Manual SOS triggered by user';

  const googleMapsUrl = coords?.latitude ? `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}` : null;
  const appleMapsUrl = coords?.latitude ? `https://maps.apple.com/?q=${coords.latitude},${coords.longitude}` : null;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '16px' }}>
      {/* Header Banner */}
      <div
        className={isResolved ? 'card' : 'sos-banner'}
        style={{
          borderLeft: `6px solid ${isResolved ? 'var(--safe-green)' : 'var(--danger-red)'}`,
          marginBottom: '20px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              background: isResolved ? 'var(--safe-green-light)' : 'var(--danger-red-light)',
              color: isResolved ? 'var(--safe-green)' : 'var(--danger-red)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {isResolved ? <CheckCircle2 size={30} /> : <ShieldAlert size={30} />}
            </div>

            <div>
              <div style={{ fontSize: '13px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', color: isResolved ? 'var(--safe-green)' : '#ff8a8a' }}>
                {isResolved ? 'SAFE & RESOLVED' : '🚨 EMERGENCY ALERT ACTIVE'}
              </div>
              <h1 style={{ fontSize: '24px', margin: '2px 0 0 0' }}>{data.userName}</h1>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {data.userPhone && (
              <a href={`tel:${data.userPhone}`} className="btn btn-primary" style={{ padding: '10px 16px' }}>
                <Phone size={16} /> Call {data.userName}
              </a>
            )}
            <button onClick={fetchEmergencyStatus} className="btn btn-secondary" style={{ padding: '10px' }} title="Refresh status">
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3 className="card-title" style={{ marginBottom: '16px' }}>
          Emergency Information
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
          <div style={{ background: 'var(--bg-card-subtle)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Status</div>
            <div style={{ fontSize: '16px', fontWeight: 'bold', color: isResolved ? 'var(--safe-green)' : 'var(--danger-red)' }}>
              {isResolved ? '✅ Emergency Resolved' : '🚨 SOS ACTIVE'}
            </div>
          </div>

          <div style={{ background: 'var(--bg-card-subtle)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Alert Reason</div>
            <div style={{ fontSize: '14px', fontWeight: 600 }}>{reasonText}</div>
          </div>

          <div style={{ background: 'var(--bg-card-subtle)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Trigger Time</div>
            <div style={{ fontSize: '14px', fontWeight: 600 }}>
              {new Date(data.triggeredAt).toLocaleString()}
            </div>
          </div>

          <div style={{ background: 'var(--bg-card-subtle)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Destination</div>
            <div style={{ fontSize: '14px', fontWeight: 600 }}>{data.destination || 'In Transit'}</div>
          </div>
        </div>

        {isResolved && data.resolutionNotes && (
          <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px' }}>
            <div style={{ fontSize: '12px', color: 'var(--safe-green)', fontWeight: 'bold', marginBottom: '4px' }}>
              Resolution Note from {data.userName}:
            </div>
            <p style={{ fontSize: '14px', margin: 0, fontStyle: 'italic' }}>
              "{data.resolutionNotes}"
            </p>
          </div>
        )}

        {/* Real Leaflet Map */}
        <h4 style={{ fontSize: '16px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MapPin size={18} color="var(--primary-blue)" />
          Last Known Location
        </h4>

        {coords?.latitude ? (
          <div>
            <LeafletMap
              latitude={coords.latitude}
              longitude={coords.longitude}
              accuracy={coords.accuracy || 15}
              isEmergency={!isResolved}
              userName={`${data.userName}'s Last Known GPS`}
              height="340px"
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                GPS Updated: {coords.updatedAt ? new Date(coords.updatedAt).toLocaleTimeString() : 'Recent'} &bull; Accuracy: ~{Math.round(coords.accuracy || 10)}m
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                {googleMapsUrl && (
                  <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }}>
                    <ExternalLink size={13} /> Google Maps
                  </a>
                )}
                {appleMapsUrl && (
                  <a href={appleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }}>
                    <ExternalLink size={13} /> Apple Maps
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: '30px', textAlign: 'center', background: 'var(--bg-card-subtle)', borderRadius: '8px' }}>
            <p style={{ color: 'var(--text-secondary)' }}>Location coordinates are currently being acquired.</p>
          </div>
        )}
      </div>

      {/* Guidance Box for Trusted Contact */}
      <div className="card" style={{ background: 'var(--bg-card-subtle)', border: '1px solid var(--border)' }}>
        <h4 style={{ fontSize: '15px', color: 'var(--text-primary)', marginBottom: '8px' }}>
          Recommended Next Steps for {data.contactName || 'Trusted Contact'}:
        </h4>
        <ol style={{ paddingLeft: '20px', fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <li>Immediately call <strong>{data.userName}</strong> on phone: <strong>{data.userPhone || 'Provided in contact card'}</strong>.</li>
          <li>Check if other mutual family members or friends have heard from them.</li>
          <li>If they remain unreachable and you believe they are in danger, contact local emergency services (e.g. 911 / 112) with the coordinates above.</li>
        </ol>

        <div style={{ borderTop: '1px solid var(--border)', marginTop: '14px', paddingTop: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
          Rakshak is a personal safety assistance tool and does not replace emergency dispatch services.
        </div>
      </div>
    </div>
  );
}
