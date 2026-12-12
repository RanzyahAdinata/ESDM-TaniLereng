import { useEffect, useRef, useState } from 'react';
import { Map as MapLibreMap, NavigationControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Box,
  Compass,
  RotateCw,
  Pause,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  MapPin,
} from 'lucide-react';
import { extractZoneLabel, getZoneTheme } from './MagmaStatusCards.jsx';

const SATELLITE_STYLE = {
  version: 8,
  sources: {
    esriSatellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Esri World Imagery',
    },
    terrainDem: {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 14,
    },
  },
  layers: [
    {
      id: 'satellite-layer',
      type: 'raster',
      source: 'esriSatellite',
      minzoom: 0,
      maxzoom: 20,
    },
  ],
  terrain: {
    source: 'terrainDem',
    exaggeration: 1.75,
  },
  sky: {
    'sky-color': '#88C4EB',
    'sky-horizon-blend': 0.5,
    'horizon-color': '#E8F2F8',
    'horizon-fog-blend': 0.45,
    'fog-color': '#DCE8EE',
    'fog-ground-blend': 0.25,
  },
};

function buildBlockGeoJson(block, fillColor, strokeColor) {
  if (!block || block.lat == null || block.lng == null) {
    return { type: 'FeatureCollection', features: [] };
  }

  const lat = Number(block.lat);
  const lng = Number(block.lng);
  const features = [
    {
      type: 'Feature',
      properties: { kind: 'center', name: block.name || 'Blok Lahan' },
      geometry: { type: 'Point', coordinates: [lng, lat] },
    },
  ];

  // Build polygon from block.polygon ([lat, lng] pairs) or approximate farm footprint
  let ring = [];
  if (Array.isArray(block.polygon) && block.polygon.length >= 3) {
    ring = block.polygon.map(([pLat, pLng]) => [Number(pLng), Number(pLat)]);
  } else {
    const d = 0.0012;
    ring = [
      [lng - d, lat - d * 0.8],
      [lng + d, lat - d * 0.8],
      [lng + d, lat + d * 0.8],
      [lng - d, lat + d * 0.8],
    ];
  }

  if (ring.length >= 3) {
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      ring.push([...first]);
    }
    features.push({
      type: 'Feature',
      properties: { kind: 'area', fillColor, strokeColor },
      geometry: { type: 'Polygon', coordinates: [ring] },
    });
  }

  return { type: 'FeatureCollection', features };
}

export default function SlopeTerrain3D({ block, zoneEntry, farmCard }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const orbitFrameRef = useRef(null);

  const [collapsed, setCollapsed] = useState(false);
  const [orbiting, setOrbiting] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const lat = block?.lat != null ? Number(block.lat) : Number(farmCard?.center_lat ?? -7.181);
  const lng = block?.lng != null ? Number(block.lng) : Number(farmCard?.center_lng ?? 107.568);

  const zoneLabel = extractZoneLabel(zoneEntry);
  const zoneTheme = getZoneTheme(zoneLabel);
  const fillColor = zoneTheme.mapFill || '#F3DF7C';
  const strokeColor = zoneTheme.mapStroke || '#263024';

  const googleEarthUrl = `https://earth.google.com/web/@${lat},${lng},1400a,900d,35y,0h,60t,0r`;

  // Initialize MapLibre 3D Terrain Map
  useEffect(() => {
    if (collapsed || !containerRef.current || mapRef.current) return;

    let map;
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: SATELLITE_STYLE,
        center: [lng, lat],
        zoom: 15.1,
        pitch: 62,
        bearing: -24,
        maxPitch: 78,
        antialias: true,
        attributionControl: false,
      });

      map.addControl(
        new NavigationControl({ visualizePitch: true, showZoom: true, showCompass: true }),
        'bottom-right'
      );

      map.on('load', () => {
        const geojson = buildBlockGeoJson(block, fillColor, strokeColor);
        map.addSource('active-block', { type: 'geojson', data: geojson });

        map.addLayer({
          id: 'active-block-fill',
          type: 'fill',
          source: 'active-block',
          filter: ['==', ['get', 'kind'], 'area'],
          paint: {
            'fill-color': fillColor,
            'fill-opacity': 0.32,
          },
        });

        map.addLayer({
          id: 'active-block-outline',
          type: 'line',
          source: 'active-block',
          filter: ['==', ['get', 'kind'], 'area'],
          paint: {
            'line-color': '#FFFFFF',
            'line-width': 2.5,
          },
        });

        map.addLayer({
          id: 'active-block-pin-halo',
          type: 'circle',
          source: 'active-block',
          filter: ['==', ['get', 'kind'], 'center'],
          paint: {
            'circle-radius': 11,
            'circle-color': fillColor,
            'circle-opacity': 0.35,
          },
        });

        map.addLayer({
          id: 'active-block-pin',
          type: 'circle',
          source: 'active-block',
          filter: ['==', ['get', 'kind'], 'center'],
          paint: {
            'circle-radius': 5.5,
            'circle-color': fillColor,
            'circle-stroke-color': '#FFFFFF',
            'circle-stroke-width': 2.5,
          },
        });

        setMapReady(true);
      });

      map.on('error', () => {
        // Ignore transient tile network hiccups without breaking the 3D view
      });

      mapRef.current = map;
    } catch {
      setWebglError(true);
    }

    return () => {
      if (orbitFrameRef.current) {
        cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapsed]);

  // Smoothly fly 3D camera & update polygon when selected block or zone color changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const src = map.getSource('active-block');
    if (src) {
      src.setData(buildBlockGeoJson(block, fillColor, strokeColor));
    }
    if (map.getLayer('active-block-fill')) {
      map.setPaintProperty('active-block-fill', 'fill-color', fillColor);
    }
    if (map.getLayer('active-block-pin-halo')) {
      map.setPaintProperty('active-block-pin-halo', 'circle-color', fillColor);
    }
    if (map.getLayer('active-block-pin')) {
      map.setPaintProperty('active-block-pin', 'circle-color', fillColor);
    }

    map.flyTo({
      center: [lng, lat],
      zoom: 15.1,
      pitch: 62,
      bearing: -24,
      duration: 1200,
      essential: true,
    });
  }, [block, lat, lng, fillColor, strokeColor, mapReady]);

  // Optional smooth cinematic 3D orbit around the farm slope
  useEffect(() => {
    const map = mapRef.current;
    if (!orbiting || !map || !mapReady) {
      if (orbitFrameRef.current) {
        cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
      }
      return;
    }

    let lastTime = performance.now();
    function step(now) {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      if (mapRef.current) {
        mapRef.current.setBearing((mapRef.current.getBearing() + dt * 10) % 360);
      }
      orbitFrameRef.current = requestAnimationFrame(step);
    }
    orbitFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (orbitFrameRef.current) {
        cancelAnimationFrame(orbitFrameRef.current);
        orbitFrameRef.current = null;
      }
    };
  }, [orbiting, mapReady]);

  function handleResetView() {
    setOrbiting(false);
    mapRef.current?.flyTo({
      center: [lng, lat],
      zoom: 15.1,
      pitch: 62,
      bearing: -24,
      duration: 800,
    });
  }

  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-[#DCE2D8] bg-[#1C251B] shadow-xs">
      {/* Compact Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#263024] px-3.5 py-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F3DF7C] text-[#1F261E]">
            <Box className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-xs font-extrabold sm:text-sm">
                Tampilan 3D Satelit &amp; Kontur Lereng
              </p>
              {zoneLabel && (
                <span
                  className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold uppercase sm:inline-block ${zoneTheme.badgeClass}`}
                >
                  {zoneLabel}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-white/70">
              {block?.name || farmCard?.district_name || 'Lokasi Lahan'} • {lat.toFixed(4)},{' '}
              {lng.toFixed(4)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!collapsed && !webglError && (
            <>
              <button
                type="button"
                onClick={() => setOrbiting((o) => !o)}
                title={orbiting ? 'Hentikan putaran 3D' : 'Putar otomatis 360°'}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                  orbiting
                    ? 'bg-[#F3DF7C] text-[#1F261E]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {orbiting ? <Pause className="h-3.5 w-3.5" /> : <RotateCw className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{orbiting ? 'Berhenti' : 'Putar 3D'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetView}
                title="Reset sudut pandang 3D"
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
              >
                <Compass className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Reset</span>
              </button>
            </>
          )}

          <a
            href={googleEarthUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka lokasi ini di Google Earth"
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F3DF7C] transition-colors hover:bg-white/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Google Earth</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setOrbiting(false);
              setCollapsed((c) => !c);
            }}
            aria-label={collapsed ? 'Tampilkan peta 3D' : 'Sembunyikan peta 3D'}
            className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 p-1.5 text-white transition-colors hover:bg-white/20"
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Interactive 3D Satellite Viewport */}
      {!collapsed && (
        <div className="relative h-56 w-full sm:h-64">
          {webglError ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#212B20] p-5 text-center text-white">
              <MapPin className="h-7 w-7 text-[#F3DF7C]" />
              <p className="text-sm font-bold">Mode 3D WebGL tidak tersedia di perangkat ini</p>
              <p className="max-w-sm text-xs text-white/70">
                Anda tetap dapat melihat citra satelit 3D lokasi {block?.name || 'lahan ini'} melalui
                tautan Google Earth di kanan atas.
              </p>
            </div>
          ) : (
            <>
              <div ref={containerRef} className="h-full w-full" />
              {/* Subtle bottom-left helper caption */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-full bg-black/55 px-3 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur-xs">
                Geser untuk putar 3D &bull; Scroll/cubit untuk zoom &bull; Citra Satelit Esri &amp; DEM 3D
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
