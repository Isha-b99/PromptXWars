import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { ExternalLink, Navigation, LocateFixed } from 'lucide-react';

export default function LeafletMap({
  latitude,
  longitude,
  accuracy = 10,
  isEmergency = false,
  userName = 'Current Location',
  height = '340px'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const circleRef = useRef(null);
  const pathPolylineRef = useRef(null);
  const historyCoordsRef = useRef([]);

  const lat = latitude || 40.7128;
  const lng = longitude || -74.0060;

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 16,
        zoomControl: false,
        attributionControl: false
      });

      // Dark / Modern CartoDB Dark Matter / OSM Tiles
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        subdomains: 'abcd'
      }).addTo(map);

      // Add Zoom Control top right
      L.control.zoom({ position: 'topright' }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Marker & Circles on coordinate changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentPos = [lat, lng];

    // Push to history trail
    historyCoordsRef.current.push(currentPos);
    if (historyCoordsRef.current.length > 50) {
      historyCoordsRef.current.shift();
    }

    // Custom pulsed icon
    const iconHtml = `
      <div style="
        position: relative;
        width: 22px;
        height: 22px;
        background: ${isEmergency ? '#ef4444' : '#10b981'};
        border: 3px solid #ffffff;
        border-radius: 50%;
        box-shadow: 0 0 16px ${isEmergency ? 'rgba(239, 68, 68, 0.9)' : 'rgba(16, 185, 129, 0.9)'};
      ">
        <div style="
          position: absolute;
          inset: -8px;
          border-radius: 50%;
          background: ${isEmergency ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.3)'};
          animation: map-pulse 2s infinite ease-out;
        "></div>
      </div>
    `;

    const customIcon = L.divIcon({
      html: iconHtml,
      className: 'safeguard-map-icon',
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });

    if (!markerRef.current) {
      markerRef.current = L.marker(currentPos, { icon: customIcon }).addTo(map);
      markerRef.current.bindPopup(`<b>${userName}</b><br>Accuracy: ~${Math.round(accuracy)}m`);
    } else {
      markerRef.current.setLatLng(currentPos);
      markerRef.current.setIcon(customIcon);
      markerRef.current.getPopup()?.setContent(`<b>${userName}</b><br>Accuracy: ~${Math.round(accuracy)}m`);
    }

    // Accuracy Circle
    if (!circleRef.current) {
      circleRef.current = L.circle(currentPos, {
        radius: Math.max(accuracy, 15),
        color: isEmergency ? '#ef4444' : '#10b981',
        fillColor: isEmergency ? '#ef4444' : '#10b981',
        fillOpacity: 0.15,
        weight: 1.5
      }).addTo(map);
    } else {
      circleRef.current.setLatLng(currentPos);
      circleRef.current.setRadius(Math.max(accuracy, 15));
      circleRef.current.setStyle({
        color: isEmergency ? '#ef4444' : '#10b981',
        fillColor: isEmergency ? '#ef4444' : '#10b981'
      });
    }

    // Breadcrumb Trail Polyline
    if (historyCoordsRef.current.length > 1) {
      if (!pathPolylineRef.current) {
        pathPolylineRef.current = L.polyline(historyCoordsRef.current, {
          color: isEmergency ? '#ef4444' : '#3b82f6',
          weight: 3,
          opacity: 0.7,
          dashArray: '5, 8'
        }).addTo(map);
      } else {
        pathPolylineRef.current.setLatLngs(historyCoordsRef.current);
      }
    }

    map.panTo(currentPos, { animate: true });
  }, [lat, lng, accuracy, isEmergency, userName]);

  const handleCenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 16, { animate: true });
    }
  };

  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <style>{`
        @keyframes map-pulse {
          0% { transform: scale(0.6); opacity: 1; }
          100% { transform: scale(2.4); opacity: 0; }
        }
      `}</style>
      
      <div 
        ref={mapContainerRef} 
        style={{ height, width: '100%', borderRadius: '12px', overflow: 'hidden' }} 
      />

      <div className="map-overlay-badge" style={{ top: '12px', left: '12px', right: 'auto' }}>
        <Navigation size={13} color={isEmergency ? '#ef4444' : '#10b981'} />
        <span style={{ fontWeight: 600 }}>{lat.toFixed(5)}, {lng.toFixed(5)}</span>
        <span style={{ opacity: 0.6, fontSize: '11px' }}>(±{Math.round(accuracy)}m)</span>
      </div>

      <div style={{ position: 'absolute', bottom: '12px', right: '12px', zIndex: 500, display: 'flex', gap: '6px' }}>
        <button 
          onClick={handleCenter}
          className="btn btn-secondary"
          style={{ padding: '6px 10px', fontSize: '12px', backdropFilter: 'blur(8px)', background: 'rgba(15,23,42,0.85)' }}
          title="Center on location"
        >
          <LocateFixed size={14} /> Center
        </button>
        <a 
          href={googleMapsUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="btn btn-secondary"
          style={{ padding: '6px 10px', fontSize: '12px', backdropFilter: 'blur(8px)', background: 'rgba(15,23,42,0.85)' }}
        >
          <ExternalLink size={14} /> Google Maps
        </a>
      </div>
    </div>
  );
}
