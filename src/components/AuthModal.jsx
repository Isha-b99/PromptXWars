import React, { useState } from 'react';
import { X, Shield, Lock, Mail, User, Phone, Sparkles } from 'lucide-react';
import { api } from '../services/api';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let res;
      if (isRegister) {
        res = await api.register({
          full_name: fullName,
          email,
          password,
          phone
        });
      } else {
        res = await api.login({ email, password });
      }

      if (res.token) {
        localStorage.setItem('safeguard_token', res.token);
        onAuthSuccess(res.user);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoName, demoEmail) => {
    setError('');
    setLoading(true);
    try {
      let res;
      try {
        // Try login first
        res = await api.login({ email: demoEmail, password: 'demoPassword2026!' });
      } catch (loginErr) {
        // Register if not exists
        res = await api.register({
          full_name: demoName,
          email: demoEmail,
          password: 'demoPassword2026!',
          phone: '+1-555-0144'
        });
      }

      if (res.token) {
        localStorage.setItem('safeguard_token', res.token);
        onAuthSuccess(res.user);
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="brand-icon" style={{ width: '32px', height: '32px' }}>
              <Shield size={18} />
            </div>
            <h2 style={{ fontSize: '20px', margin: 0 }}>
              {isRegister ? 'Create Rakshak Account' : 'Welcome Back'}
            </h2>
          </div>
          <button onClick={onClose} className="nav-link" style={{ padding: '4px' }}>
            <X size={18} />
          </button>
        </div>

        {error && (
          <div style={{ background: 'var(--danger-red-light)', border: '1px solid var(--danger-red)', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', color: '#ff8a8a', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Alex Rivera" 
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input 
              type="email" 
              className="form-input" 
              placeholder="e.g. alex@example.com" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input 
              type="password" 
              className="form-input" 
              placeholder="••••••••" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          {isRegister && (
            <div className="form-group">
              <label className="form-label">Phone Number (Optional)</label>
              <input 
                type="tel" 
                className="form-input" 
                placeholder="+1-555-0199" 
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-safe btn-block" 
            style={{ marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Processing...' : (isRegister ? 'Sign Up & Start Staying Safe' : 'Sign In')}
          </button>
        </form>

        {/* Quick Demo Login Button for Judges */}
        <div style={{ marginTop: '20px', borderTop: '1px solid var(--border)', paddingTop: '16px', textAlign: 'center' }}>
          <button 
            type="button" 
            onClick={() => handleQuickDemo('Solo Traveler (Alex)', 'demo.traveler@safeguard.app')}
            className="btn btn-secondary btn-block"
            style={{ fontSize: '13px', borderColor: '#6366f1', color: '#c7d2fe', marginBottom: '12px' }}
            disabled={loading}
          >
            <Sparkles size={14} /> One-Click Judge Demo Login
          </button>

          <button 
            type="button"
            onClick={() => { setIsRegister(!isRegister); setError(''); }}
            style={{ background: 'none', border: 'none', color: 'var(--primary-blue)', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}
