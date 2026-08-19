import React, { useState, useRef, useEffect } from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

export default function HoldSosButton({ onTriggerSos, disabled = false }) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const timerRef = useRef(null);
  const startTimeRef = useRef(0);
  const DURATION_MS = 3000;

  const playEmergencyTone = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch alarm
      osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {}
  };

  const startHolding = (e) => {
    if (disabled) return;
    if (e.cancelable) e.preventDefault();
    setHolding(true);
    startTimeRef.current = Date.now();

    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }

    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const pct = Math.min(100, (elapsed / DURATION_MS) * 100);
      setProgress(pct);

      if (elapsed >= DURATION_MS) {
        clearInterval(timerRef.current);
        setHolding(false);
        setProgress(0);
        
        if ('vibrate' in navigator) {
          navigator.vibrate([200, 100, 400]);
        }
        playEmergencyTone();
        onTriggerSos();
      }
    }, 20);
  };

  const stopHolding = () => {
    if (!holding) return;
    clearInterval(timerRef.current);
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const radius = 76;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="hold-sos-wrapper">
      <div 
        className={`hold-sos-btn ${holding ? 'holding' : ''}`}
        onMouseDown={startHolding}
        onMouseUp={stopHolding}
        onMouseLeave={stopHolding}
        onTouchStart={startHolding}
        onTouchEnd={stopHolding}
        onTouchCancel={stopHolding}
        role="button"
        tabIndex={0}
        style={{
          opacity: disabled ? 0.6 : 1,
          cursor: disabled ? 'not-allowed' : 'pointer'
        }}
      >
        <svg className="hold-progress-svg" viewBox="0 0 180 180">
          <circle
            className="hold-progress-bg"
            cx="90"
            cy="90"
            r={radius}
          />
          <circle
            className="hold-progress-fill"
            cx="90"
            cy="90"
            r={radius}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        <AlertTriangle size={36} color="#ffffff" style={{ marginBottom: 4 }} />
        <span>SOS</span>
        <span className="subtext">
          {holding ? `HOLD (${Math.ceil((3000 - (progress / 100 * 3000)) / 1000)}s)` : 'HOLD 3 SEC'}
        </span>
      </div>

      <p style={{ marginTop: '14px', fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center' }}>
        {holding 
          ? '🚨 Keep holding to trigger immediate SOS...' 
          : 'Press and hold for 3 seconds to trigger emergency alert'}
      </p>
    </div>
  );
}
