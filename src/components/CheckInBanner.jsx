import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, ShieldAlert, Clock } from 'lucide-react';

export default function CheckInBanner({
  session,
  onConfirmSafe,
  onTriggerSos
}) {
  const [secondsRemaining, setSecondsRemaining] = useState(180);
  const [totalGraceSeconds, setTotalGraceSeconds] = useState(180);

  useEffect(() => {
    if (!session || session.status !== 'CHECK_IN_REQUIRED') return;

    const nextCheckIn = new Date(session.next_check_in).getTime();
    const graceSeconds = session.grace_period_seconds || 180;
    setTotalGraceSeconds(graceSeconds);

    const checkTimer = () => {
      const now = Date.now();
      const expiry = nextCheckIn + (graceSeconds * 1000);
      const diffSecs = Math.max(0, Math.ceil((expiry - now) / 1000));
      setSecondsRemaining(diffSecs);
    };

    checkTimer();
    const interval = setInterval(checkTimer, 1000);

    // Subtle audio chime on first render
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {}

    return () => clearInterval(interval);
  }, [session]);

  if (!session || session.status !== 'CHECK_IN_REQUIRED') return null;

  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const pct = Math.max(0, Math.min(100, (secondsRemaining / totalGraceSeconds) * 100));

  return (
    <div className="checkin-banner">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'var(--warning-amber)',
            color: '#000',
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold'
          }}>
            <AlertCircle size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '22px', color: '#fbbf24', margin: 0 }}>ARE YOU SAFE?</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
              Scheduled journey check-in is due. Please confirm your status.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.3)', padding: '6px 14px', borderRadius: '8px' }}>
          <Clock size={16} color="#fbbf24" />
          <span style={{ fontSize: '14px', color: '#94a3b8' }}>Auto-SOS in:</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 'bold', color: secondsRemaining < 30 ? '#ef4444' : '#fbbf24' }}>
            {timeFormatted}
          </span>
        </div>
      </div>

      {/* Grace Period Progress Bar */}
      <div className="checkin-progress-container">
        <div 
          className="checkin-progress-bar" 
          style={{ width: `${pct}%`, background: secondsRemaining < 30 ? '#ef4444' : 'var(--warning-amber)' }} 
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
        <button 
          onClick={onConfirmSafe}
          className="btn btn-safe btn-lg"
          style={{ flex: '1 1 200px' }}
        >
          <CheckCircle2 size={20} /> I'M SAFE
        </button>

        <button 
          onClick={onTriggerSos}
          className="btn btn-danger btn-lg"
          style={{ flex: '0 1 160px' }}
        >
          <ShieldAlert size={20} /> SOS NOW
        </button>
      </div>

      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px', textAlign: 'center' }}>
        ⚠️ If no response is received before the timer runs out, Rakshak will automatically notify your trusted contacts.
      </p>
    </div>
  );
}
