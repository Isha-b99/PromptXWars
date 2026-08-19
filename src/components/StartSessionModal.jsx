import React, { useState } from 'react';
import { X, Navigation, Clock, ShieldCheck, Users, Sparkles } from 'lucide-react';

export default function StartSessionModal({
  isOpen,
  onClose,
  onSessionStarted,
  contacts = [],
  currentLocation
}) {
  const [destination, setDestination] = useState('');
  const [arrivalMinutes, setArrivalMinutes] = useState(45);
  const [checkInInterval, setCheckInInterval] = useState(900); // 15 mins = 900s
  const [gracePeriod, setGracePeriod] = useState(180); // 3 mins = 180s
  const [selectedContactIds, setSelectedContactIds] = useState(contacts.map(c => c.id));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleQuickArrival = (mins) => {
    setArrivalMinutes(mins);
  };

  const handleToggleContact = (id) => {
    setSelectedContactIds(prev => 
      prev.includes(id) ? prev.filter(cId => cId !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError('Please enter your destination');
      return;
    }
    if (selectedContactIds.length === 0 && contacts.length > 0) {
      setError('Please select at least one trusted emergency contact');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const arrivalDate = new Date(Date.now() + arrivalMinutes * 60 * 1000).toISOString();

      await onSessionStarted({
        destination: destination.trim(),
        expected_arrival: arrivalDate,
        check_in_interval: checkInInterval,
        grace_period_seconds: gracePeriod,
        contact_ids: selectedContactIds,
        initial_location: currentLocation ? {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          accuracy: currentLocation.accuracy
        } : null
      });

      onClose();
    } catch (err) {
      setError(err.message || 'Failed to start safety session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '32px', height: '32px' }}>
              <Navigation size={18} />
            </div>
            <h2 style={{ fontSize: '20px', margin: 0 }}>Start Safety Journey</h2>
          </div>
          <button 
            onClick={onClose}
            className="nav-link"
            style={{ padding: '6px' }}
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ background: 'var(--danger-red-light)', border: '1px solid var(--danger-red)', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', color: '#ff8a8a', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Destination */}
          <div className="form-group">
            <label className="form-label">Destination / Journey Name</label>
            <input 
              type="text"
              className="form-input"
              placeholder="e.g. College Library → Home, Night Shift Travel"
              value={destination}
              onChange={e => setDestination(e.target.value)}
              required
              autoFocus
            />
          </div>

          {/* Expected Arrival */}
          <div className="form-group">
            <label className="form-label">
              <Clock size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              Expected Arrival Time ({arrivalMinutes} minutes from now)
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
              {[15, 30, 45, 60, 90, 120].map(mins => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleQuickArrival(mins)}
                  className={`btn ${arrivalMinutes === mins ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '6px' }}
                >
                  +{mins < 60 ? `${mins}m` : `${mins / 60}h`}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Estimated Arrival: {new Date(Date.now() + arrivalMinutes * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>

          {/* Check-In Interval */}
          <div className="form-group">
            <label className="form-label">
              <ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              Safety Check-In Frequency
            </label>
            <select 
              className="form-select"
              value={checkInInterval}
              onChange={e => setCheckInInterval(Number(e.target.value))}
            >
              <option value={900}>Every 15 minutes (Standard)</option>
              <option value={1800}>Every 30 minutes</option>
              <option value={3600}>Every 60 minutes</option>
              <option value={60}>⚡ Fast Demo Mode: Every 1 minute</option>
              <option value={30}>⚡ Lightning Demo Mode: Every 30 seconds</option>
            </select>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Rakshak will prompt you at this interval. If missed, it escalates to SOS.
            </p>
          </div>

          {/* Grace Period */}
          <div className="form-group">
            <label className="form-label">Missed Check-In Grace Period</label>
            <select 
              className="form-select"
              value={gracePeriod}
              onChange={e => setGracePeriod(Number(e.target.value))}
            >
              <option value={180}>3 minutes before auto-escalating</option>
              <option value={300}>5 minutes before auto-escalating</option>
              <option value={60}>1 minute before auto-escalating</option>
              <option value={15}>⚡ Demo Mode: 15 seconds grace period</option>
            </select>
          </div>

          {/* Emergency Contacts */}
          <div className="form-group">
            <label className="form-label">
              <Users size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              Emergency Contacts to Alert if Unresponsive
            </label>
            
            {contacts.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--warning-amber)' }}>
                ⚠️ No trusted contacts added yet. Please add contacts from the "Contacts" tab so they can receive emergency alerts.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                {contacts.map(c => (
                  <label 
                    key={c.id} 
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 12px',
                      background: 'var(--bg-card-subtle)',
                      borderRadius: '8px',
                      border: `1px solid ${selectedContactIds.includes(c.id) ? 'var(--primary-blue)' : 'var(--border)'}`,
                      cursor: 'pointer'
                    }}
                  >
                    <input 
                      type="checkbox"
                      checked={selectedContactIds.includes(c.id)}
                      onChange={() => handleToggleContact(c.id)}
                      style={{ accentColor: 'var(--primary-blue)', width: '16px', height: '16px' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{c.relationship} &bull; {c.email}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '24px' }}>
            <button 
              type="button" 
              onClick={onClose} 
              className="btn btn-secondary" 
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-safe" 
              style={{ flex: 2 }}
              disabled={loading}
            >
              {loading ? 'Starting...' : 'START SAFETY SESSION'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
