import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

// Import leaflet assets for correct resolution in Vite bundles
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix Leaflet marker icons issue in bundle
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

export default function LeafletMap({
  center = [41.311081, 69.240562], // Tashkent Coordinates
  zoom = 13,
  branches = [],
  logs = [],
  selectedLocation = null,
  onLocationSelect = null,
  height = "400px"
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const circlesRef = useRef([]);
  const selectMarkerRef = useRef(null);

  // Initialize Leaflet Map Instance
  useEffect(() => {
    if (!mapRef.current && mapContainerRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView(center, zoom);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapRef.current);

      if (onLocationSelect) {
        mapRef.current.on('click', (e) => {
          const { lat, lng } = e.latlng;
          onLocationSelect(lat, lng);
        });
      }
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Handle updates to click callback
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.off('click');
      if (onLocationSelect) {
        mapRef.current.on('click', (e) => {
          const { lat, lng } = e.latlng;
          onLocationSelect(lat, lng);
        });
      }
    }
  }, [onLocationSelect]);

  // Sync center and zoom viewport changes
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, zoom);
    }
  }, [center[0], center[1], zoom]);

  // Sync temporary selector pin (for adding branches)
  useEffect(() => {
    if (!mapRef.current) return;
    if (selectMarkerRef.current) {
      mapRef.current.removeLayer(selectMarkerRef.current);
      selectMarkerRef.current = null;
    }

    if (selectedLocation && selectedLocation[0] && selectedLocation[1]) {
      selectMarkerRef.current = L.marker(selectedLocation)
        .addTo(mapRef.current)
        .bindPopup("Belgilangan filial joylashuvi")
        .openPopup();
    }
  }, [selectedLocation]);

  // Sync branches markers and geofences
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing
    circlesRef.current.forEach(c => mapRef.current.removeLayer(c));
    circlesRef.current = [];

    branches.forEach(branch => {
      if (branch.latitude && branch.longitude) {
        const marker = L.marker([branch.latitude, branch.longitude])
          .addTo(mapRef.current)
          .bindPopup(`<b>${branch.name}</b><br/>Radius: ${branch.geofence_radius_meters}m`);
        
        circlesRef.current.push(marker);

        const circle = L.circle([branch.latitude, branch.longitude], {
          color: '#0066CC',
          fillColor: '#0066CC',
          fillOpacity: 0.15,
          radius: branch.geofence_radius_meters
        }).addTo(mapRef.current);

        circlesRef.current.push(circle);
      }
    });
  }, [branches]);

  // Sync real-time employee attendance locations
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear old employee markers
    markersRef.current.forEach(m => mapRef.current.removeLayer(m));
    markersRef.current = [];

    logs.forEach(log => {
      if (log.latitude && log.longitude) {
        const timeFormatted = new Date(log.timestamp).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
        const name = log.user_id ? log.user_id.full_name : 'Xodim';
        const typeLabel = log.type === 'check_in' ? 'Ish boshladi 🟢' : 
                          log.type === 'lunch_out' ? 'Tushlik (chiqish) 🟡' :
                          log.type === 'lunch_in' ? 'Tushlik (qaytish) 🔵' : 'Ishni tugatdi 🔴';
        const geofenceText = log.is_inside_geofence 
          ? '<span style="color:green;font-weight:bold;">Filial hududida</span>' 
          : '<span style="color:red;font-weight:bold;">Filialdan tashqarida!</span>';

        const customColor = log.is_inside_geofence ? '#10B981' : '#EF4444';
        
        const employeeMarker = L.circleMarker([log.latitude, log.longitude], {
          radius: 8,
          fillColor: customColor,
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.85
        })
          .addTo(mapRef.current)
          .bindPopup(`
            <div style="font-family: 'Outfit', sans-serif; font-size:12px; line-height:1.4;">
              <b style="font-size:13px; color:#0f172a;">${name}</b><br/>
              <b>Holat:</b> ${typeLabel}<br/>
              <b>Vaqt:</b> ${timeFormatted}<br/>
              <b>Geozona:</b> ${geofenceText}
            </div>
          `);

        markersRef.current.push(employeeMarker);
      }
    });
  }, [logs]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 shadow-inner">
      <div ref={mapContainerRef} style={{ height, width: '100%' }} />
    </div>
  );
}
