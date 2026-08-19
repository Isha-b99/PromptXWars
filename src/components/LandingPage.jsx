import React from 'react';
import { Shield, ArrowRight, CheckCircle2, AlertTriangle, Users, Navigation, Lock, Bell, Sparkles } from 'lucide-react';

export default function LandingPage({ onGetStarted, onDemoLogin }) {
  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px 16px 80px' }}>
      {/* Hero Section */}
      <div style={{ textAlign: 'center', padding: '50px 0 40px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          padding: '6px 16px',
          borderRadius: '9999px',
          fontSize: '13px',
          color: '#059669',
          fontWeight: 600,
          marginBottom: '24px'
        }}>
          <Shield size={15} /> Rakshak Personal Safety Companion
        </div>

        <h1 style={{ fontSize: 'clamp(36px, 6vw, 56px)', fontWeight: 800, letterSpacing: '-1px', marginBottom: '20px', lineHeight: 1.15, color: '#0f172a' }}>
          If I stop responding,<br />
          <span style={{ background: 'linear-gradient(135deg, #059669, #2563eb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Rakshak responds for me.
          </span>
        </h1>

        <p style={{ fontSize: 'clamp(16px, 2.5vw, 19px)', color: 'var(--text-secondary)', maxWidth: '640px', margin: '0 auto 36px', lineHeight: 1.6 }}>
          A personal safety companion that lets you start a safety journey, stay connected with trusted contacts, and automatically escalates when you miss a scheduled safety check-in.
        </p>

        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={onGetStarted} className="btn btn-safe btn-lg">
            Start Staying Safe <ArrowRight size={18} />
          </button>
          <button onClick={scrollToHowItWorks} className="btn btn-secondary btn-lg">
            How It Works
          </button>
          <button
            onClick={onDemoLogin}
            className="btn btn-secondary btn-lg"
            style={{ borderColor: '#818cf8', color: '#4338ca', background: '#eef2ff' }}
            title="Instant one-click demo login for judges"
          >
            <Sparkles size={16} /> Instant Judge Demo Account
          </button>
        </div>
      </div>

      {/* 3-Step Concept */}
      <div id="how-it-works" style={{ paddingTop: '60px', marginBottom: '70px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '30px', marginBottom: '10px' }}>How Rakshak Works</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
            A dependable, fail-safe safety loop designed for solo travel, night shifts, and emergencies.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
          <div className="card" style={{ position: 'relative' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'var(--safe-green-light)',
              color: 'var(--safe-green)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '18px',
              marginBottom: '16px'
            }}>
              1
            </div>
            <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>Start Journey</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
              Enter your destination, expected arrival time, and select your trusted contacts before heading out. Real-time GPS coordinates are captured with high precision.
            </p>
          </div>

          <div className="card" style={{ position: 'relative' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'var(--warning-amber-light)',
              color: 'var(--warning-amber)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '18px',
              marginBottom: '16px'
            }}>
              2
            </div>
            <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>Periodic Check-In</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
              Receive periodic "ARE YOU SAFE?" prompts. A simple single tap on <strong>"I'M SAFE"</strong> resets the safety timer and keeps tracking active.
            </p>
          </div>

          <div className="card" style={{ position: 'relative' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'var(--danger-red-light)',
              color: 'var(--danger-red)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              fontSize: '18px',
              marginBottom: '16px'
            }}>
              3
            </div>
            <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>Automatic Escalation</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6 }}>
              If you become incapacitated or stop responding during the grace period, Rakshak automatically triggers SOS, generates secure tracking tokens, and notifies your contacts.
            </p>
          </div>
        </div>
      </div>

      {/* Key Feature Highlights */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '60px' }}>
        <div className="card" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
          <div style={{ color: 'var(--primary-blue)', marginTop: '2px' }}><Lock size={24} /></div>
          <div>
            <h4 style={{ fontSize: '16px', marginBottom: '4px' }}>Token-Secured Emergency View</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Trusted contacts receive unique cryptographically generated links that reveal your live coordinates without exposing passwords or private data.
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
          <div style={{ color: 'var(--danger-red)', marginTop: '2px' }}><AlertTriangle size={24} /></div>
          <div>
            <h4 style={{ fontSize: '16px', marginBottom: '4px' }}>3-Second Hold SOS Button</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Engineered with physical hold resistance and visual SVG progress fill to completely eliminate accidental false alarms.
            </p>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
          <div style={{ color: 'var(--safe-green)', marginTop: '2px' }}><Navigation size={24} /></div>
          <div>
            <h4 style={{ fontSize: '16px', marginBottom: '4px' }}>Real Leaflet OpenStreetMap</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Live interactive mapping with accuracy radius circles, coordinate breadcrumbs, and 1-click external opening in Google / Apple Maps.
            </p>
          </div>
        </div>
      </div>

      {/* Ethical Transparency Disclaimer */}
      <div style={{ background: '#f1f5f9', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', textAlign: 'center' }}>
        <h4 style={{ fontSize: '14px', color: 'var(--text-primary)', marginBottom: '6px' }}>
          🛡️ Responsible Safety Assurance & Disclaimer
        </h4>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '750px', margin: '0 auto' }}>
          Rakshak is a personal safety assistance companion designed to notify designated personal contacts. It does not replace emergency dispatch services (such as 911 / 112 / police / medical services).
        </p>
      </div>
    </div>
  );
}
