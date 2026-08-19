import React, { useState } from 'react';
import { X, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function ResolveEmergencyModal({
  isOpen,
  onClose,
  onResolve,
  sessionId
}) {
  const [notes, setNotes] = useState('I am safe and have arrived at my destination.');
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!confirmed) {
      setError('Please check the confirmation box to verify your safety.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onResolve(sessionId, notes.trim());
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to resolve emergency');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '34px', height: '34px', background: 'var(--safe-green)' }}>
              <ShieldCheck size={20} />
            </div>
            <h2 style={{ fontSize: '20px', margin: 0 }}>Resolve Emergency</h2>
          </div>
          <button onClick={onClose} className="nav-link" style={{ padding: '6px' }}>
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ background: 'var(--danger-red-light)', border: '1px solid var(--danger-red)', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', color: '#ff8a8a', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
            Resolving the emergency will mark your session as <strong>SAFE / RESOLVED</strong> and immediately dispatch a resolution notification to all alerted trusted contacts.
          </p>

          <div className="form-group">
            <label className="form-label">Safety Note for Trusted Contacts</label>
            <textarea
              className="form-textarea"
              rows={3}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. False alarm / Reached destination safely."
            />
          </div>

          <div style={{ margin: '16px 0', padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}>
              <input 
                type="checkbox"
                checked={confirmed}
                onChange={e => setConfirmed(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: 'var(--safe-green)' }}
              />
              <span>I confirm that I am currently safe and no longer require assistance.</span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }}>
              Back
            </button>
            <button 
              type="submit" 
              className="btn btn-safe" 
              style={{ flex: 2 }}
              disabled={loading || !confirmed}
            >
              <CheckCircle2 size={18} />
              {loading ? 'Resolving...' : "I'M SAFE — RESOLVE EMERGENCY"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
