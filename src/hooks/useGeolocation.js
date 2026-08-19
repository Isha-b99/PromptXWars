import { useState, useEffect, useRef, useCallback } from 'react';

export function useGeolocation(options = {}) {
  const [location, setLocation] = useState({
    latitude: 40.7128, // Default fallback (NYC)
    longitude: -74.0060,
    accuracy: 15,
    heading: null,
    speed: null,
    timestamp: Date.now(),
    isRealGps: false,
    permissionState: 'prompt' // 'granted', 'denied', 'prompt'
  });

  const [error, setError] = useState(null);
  const [isSimulatingMovement, setIsSimulatingMovement] = useState(false);
  const watchIdRef = useRef(null);
  const simIntervalRef = useRef(null);

  // Initialize real geolocation watcher
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    const handleSuccess = (position) => {
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp,
        isRealGps: true,
        permissionState: 'granted'
      });
      setError(null);
    };

    const handleError = (err) => {
      console.warn('Geolocation access note:', err.message);
      setError(err.message);
      if (err.code === 1) {
        setLocation(prev => ({ ...prev, permissionState: 'denied' }));
      }
    };

    // Query permissions if available
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(result => {
        setLocation(prev => ({ ...prev, permissionState: result.state }));
        result.onchange = () => {
          setLocation(prev => ({ ...prev, permissionState: result.state }));
        };
      }).catch(() => {});
    }

    // Start watching position
    watchIdRef.current = navigator.geolocation.watchPosition(handleSuccess, handleError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 15000,
      ...options
    });

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Simulation controls (useful for demonstrating real-time map changes in judge presentations)
  const toggleSimulatedMovement = useCallback(() => {
    setIsSimulatingMovement(prev => {
      const next = !prev;
      if (next) {
        // Start simulated walking
        simIntervalRef.current = setInterval(() => {
          setLocation(curr => ({
            ...curr,
            latitude: curr.latitude + (Math.random() - 0.48) * 0.0003,
            longitude: curr.longitude + (Math.random() - 0.48) * 0.0003,
            accuracy: 8 + Math.random() * 5,
            timestamp: Date.now()
          }));
        }, 3000);
      } else {
        if (simIntervalRef.current) clearInterval(simIntervalRef.current);
      }
      return next;
    });
  }, []);

  const setManualCoordinates = useCallback((lat, lng) => {
    setLocation(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng,
      accuracy: 10,
      timestamp: Date.now()
    }));
  }, []);

  return {
    location,
    error,
    isSimulatingMovement,
    toggleSimulatedMovement,
    setManualCoordinates
  };
}
