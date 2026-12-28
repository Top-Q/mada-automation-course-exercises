import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

const CITY_IMAGE_URL = new URL('../assets/neon-city-bg.png', import.meta.url).href;
// Size the city image covers, in map pixels at the default zoom level
const CITY_IMAGE_WIDTH = 1700;

interface Ambulance {
  code: string;
  type: string;
  status: string;
  lat: number;
  lng: number;
  speed: number;
  fuel: number;
  sirenActive: boolean;
}

interface Incident {
  id: number;
  title: string;
  description: string;
  priority: string;
  status: string;
  lat: number;
  lng: number;
  ambulanceCode: string | null;
}

interface LeafletMapProps {
  fleet: Ambulance[];
  incidents: Incident[];
  onSelectIncident?: (incident: Incident) => void;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({ fleet, incidents, onSelectIncident }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // 1. Initialize Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Tel Aviv center coordinates
    const map = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([32.075, 34.78], 13);

    // City backdrop, anchored to map coordinates so it pans and zooms with the markers.
    // It gets its own pane below the tile pane (z-index 200) so the grid draws on top.
    map.createPane('cityBackdrop').style.zIndex = '150';
    const cityImage = new Image();
    cityImage.onload = () => {
      if (mapRef.current !== map) return; // map was removed while the image loaded
      const halfWidth = CITY_IMAGE_WIDTH / 2;
      const halfHeight = halfWidth * (cityImage.naturalHeight / cityImage.naturalWidth);
      const center = map.project([32.075, 34.78], 13);
      const bounds = L.latLngBounds(
        map.unproject(center.subtract([halfWidth, halfHeight]), 13),
        map.unproject(center.add([halfWidth, halfHeight]), 13)
      );
      L.imageOverlay(CITY_IMAGE_URL, bounds, { pane: 'cityBackdrop' }).addTo(map);
    };
    cityImage.src = CITY_IMAGE_URL;

    // Custom Tactical Radar Grid Layer (100% offline, highly aesthetic dark cyberpunk theme)
    const TacticalRadarGrid = L.GridLayer.extend({
      createTile: function (coords: any) {
        const tile = document.createElement('canvas');
        const size = this.getTileSize();
        tile.width = size.x;
        tile.height = size.y;
        const ctx = tile.getContext('2d');

        if (ctx) {
          // 1. Tiles stay transparent so the city backdrop shows through

          // 2. Neon Cyberpunk Grid Lines
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.04)'; // Subtle neon blue grid lines
          ctx.lineWidth = 1;
          
          // Draw grid subdivisions
          const steps = 4;
          const stepSizeX = size.x / steps;
          const stepSizeY = size.y / steps;

          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            ctx.moveTo(i * stepSizeX, 0);
            ctx.lineTo(i * stepSizeX, size.y);
            ctx.moveTo(0, i * stepSizeY);
            ctx.lineTo(size.x, i * stepSizeY);
          }
          ctx.stroke();

          // 3. Corner Ticks for tactical HUD look
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
          ctx.lineWidth = 1;
          const m = 8; // margin
          const l = 10; // length
          
          // Top Left
          ctx.beginPath(); ctx.moveTo(m + l, m); ctx.lineTo(m, m); ctx.lineTo(m, m + l); ctx.stroke();
          // Top Right
          ctx.beginPath(); ctx.moveTo(size.x - m - l, m); ctx.lineTo(size.x - m, m); ctx.lineTo(size.x - m, m + l); ctx.stroke();
          // Bottom Left
          ctx.beginPath(); ctx.moveTo(m + l, size.y - m); ctx.lineTo(m, size.y - m); ctx.lineTo(m, size.y - m - l); ctx.stroke();
          // Bottom Right
          ctx.beginPath(); ctx.moveTo(size.x - m - l, size.y - m); ctx.lineTo(size.x - m, size.y - m); ctx.lineTo(size.x - m, size.y - m - l); ctx.stroke();

          // 4. HUD Crosshairs at the tile center
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          const cx = size.x / 2;
          const cy = size.y / 2;
          const t = 5; // tick length
          ctx.moveTo(cx - t, cy); ctx.lineTo(cx + t, cy);
          ctx.moveTo(cx, cy - t); ctx.lineTo(cx, cy + t);
          ctx.stroke();

          // 5. Monospace HUD coordinate labels
          ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
          ctx.font = '8px "Courier New", Monaco, monospace';
          ctx.fillText(`GRID: [${coords.x}, ${coords.y}]`, 12, 20);
          ctx.fillText(`ZOOM: ${coords.z}`, 12, 30);
          ctx.fillText(`SEC: TEL-AVIV-MADA`, 12, size.y - 12);
        }

        return tile;
      }
    });

    // Instantiate and add our custom radar grid to the map
    const radarGrid = new (TacticalRadarGrid as any)({ maxZoom: 20 });
    radarGrid.addTo(map);

    // 6. Draw concentric glowing sonar rings centered on Tel Aviv Dispatch
    const centerLatLng: L.LatLngExpression = [32.075, 34.78];
    
    // Sonar ring 1 (1.5km)
    L.circle(centerLatLng, {
      radius: 1500,
      color: '#3b82f6',
      weight: 1,
      dashArray: '4, 8',
      fillColor: '#3b82f6',
      fillOpacity: 0.02,
      interactive: false,
    }).addTo(map);

    // Sonar ring 2 (3km)
    L.circle(centerLatLng, {
      radius: 3000,
      color: '#3b82f6',
      weight: 1,
      dashArray: '2, 10',
      fillColor: 'transparent',
      interactive: false,
    }).addTo(map);

    // Sonar ring 3 (5km)
    L.circle(centerLatLng, {
      radius: 5000,
      color: '#ef4444', // Danger outer ring boundary
      weight: 1,
      dashArray: '5, 5',
      fillColor: 'transparent',
      interactive: false,
    }).addTo(map);

    // Add scale/zoom controls manually at custom positions
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // 2. Synchronize Markers
  useEffect(() => {
    const map = mapRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    // Clear previous markers
    markersLayer.clearLayers();

    // Add Incident Hotspots (Beacons)
    incidents
      .filter((inc) => inc.status !== 'RESOLVED')
      .forEach((inc) => {
        // Create custom dynamic HTML marker with data-testid and ARIA attributes
        const incidentIcon = L.divIcon({
          className: '',
          html: `<div class="custom-beacon-marker" data-testid="marker-incident-${inc.id}" role="button" aria-label="Incident Alert: ${inc.title}">
                   <div class="custom-beacon-inner"></div>
                 </div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const popupContent = `
          <div style="color:#fff; background:#1e293b; padding:8px; border-radius:8px; font-family:sans-serif; width: 180px;">
            <h4 style="margin:0 0 4px; color:#f87171;">⚠️ ${inc.title}</h4>
            <p style="margin:0 0 8px; font-size:11px; color:#cbd5e1;">${inc.description}</p>
            <div style="display:flex; justify-content:space-between; font-size:10px;">
              <span style="background:rgba(239,68,68,0.2); color:#f87171; padding:2px 6px; border-radius:4px; font-weight:bold;">${inc.priority}</span>
              <span style="color:#94a3b8;">#${inc.id}</span>
            </div>
          </div>
        `;

        const marker = L.marker([inc.lat, inc.lng], { icon: incidentIcon })
          .bindPopup(popupContent, { closeButton: false })
          .addTo(markersLayer);

        if (onSelectIncident) {
          marker.on('click', () => {
            onSelectIncident(inc);
          });
        }
      });

    // Add Ambulance Beacons
    fleet.forEach((amb) => {
      const emoji = amb.type === 'MEDIC_CYCLE' ? '🏍️' : '🚑';
      
      const vehicleIcon = L.divIcon({
        className: '',
        html: `<div class="custom-vehicle-marker ${amb.status}" data-testid="marker-vehicle-${amb.code}" role="img" aria-label="Ambulance ${amb.code} status ${amb.status}">
                 <span style="font-size: 16px; line-height: 1;">${emoji}</span>
               </div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const popupContent = `
        <div style="color:#fff; background:#1e293b; padding:8px; border-radius:8px; font-family:sans-serif; width: 160px;">
          <h4 style="margin:0 0 4px; color:#60a5fa;">🚒 ${amb.code}</h4>
          <p style="margin:0 0 4px; font-size:11px; color:#cbd5e1;">Type: <b>${amb.type}</b></p>
          <p style="margin:0 0 4px; font-size:11px; color:#cbd5e1;">Status: <b>${amb.status}</b></p>
          <p style="margin:0 0 8px; font-size:11px; color:#cbd5e1;">Speed: <b>${Math.round(amb.speed)} km/h</b></p>
          <div style="font-size:10px; color:#94a3b8; display:flex; justify-content:space-between; align-items:center;">
            <span>Fuel: <b>${amb.fuel}%</b></b></span>
            ${amb.sirenActive ? '<span style="color:#f87171; font-weight:bold; animation:live-glow 1s infinite;">🚨 SIREN</span>' : ''}
          </div>
        </div>
      `;

      L.marker([amb.lat, amb.lng], { icon: vehicleIcon })
        .bindPopup(popupContent, { closeButton: false })
        .addTo(markersLayer);
    });

  }, [fleet, incidents, onSelectIncident]);

  return (
    <div 
      ref={mapContainerRef} 
      className="map-viewport" 
      id="dispatch-map-canvas"
      data-testid="live-leaflet-map"
    />
  );
};
