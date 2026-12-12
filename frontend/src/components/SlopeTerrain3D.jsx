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
  Eye,
  Globe,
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
    exaggeration: 1.35,
  },
  sky: {
    'sky-color': '#7EBCE6',
    'sky-horizon-blend': 0.65,
    'horizon-color': '#EAF3F9',
    'horizon-fog-blend': 0.5,
    'fog-color': '#DFECF2',
    'fog-ground-blend': 0.25,
  },
};

const POV_PRESETS = {
  ground: {
    label: 'Datar',
    zoom: 16.5,
    pitch: 68,
    bearing: -20,
  },
  aerial: {
    label: 'Udara',
    zoom: 15.8,
    pitch: 0,
    bearing: 0,
  },
};

function bearingToCompass(deg) {
  const norm = ((Number(deg) % 360) + 360) % 360;
  const dirs = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  return dirs[Math.round(norm / 45) % 8];
}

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

export default function SlopeTerrain3D({
  block,
  zoneEntry,
  farmCard,
  initialPov = 'ground',
  heightClass = 'h-56 sm:h-64',
  collapsible = true,
  hideHeader = false,
  compact = false,
  onCloseCompact,
  className = 'mb-5',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const orbitFrameRef = useRef(null);
  const lastCompassRef = useRef('Utara');
  const lastCameraKeyRef = useRef(null);

  const [collapsed, setCollapsed] = useState(false);
  const [povMode, setPovMode] = useState(initialPov === 'aerial' ? 'aerial' : 'ground');
  const [orbiting, setOrbiting] = useState(false);
  const [compassLabel, setCompassLabel] = useState('Utara');
  const [webglError, setWebglError] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const lat = block?.lat != null ? Number(block.lat) : Number(farmCard?.center_lat ?? -7.181);
  const lng = block?.lng != null ? Number(block.lng) : Number(farmCard?.center_lng ?? 107.568);

  const zoneLabel = extractZoneLabel(zoneEntry);
  const zoneTheme = getZoneTheme(zoneLabel);
  const fillColor = zoneTheme.mapFill || '#F3DF7C';
  const strokeColor = zoneTheme.mapStroke || '#263024';

  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
  const googleEarthUrl = `https://earth.google.com/web/@${lat},${lng},1400a,900d,35y,0h,60t,0r`;

  // Initialize MapLibre 3D Terrain Map
  useEffect(() => {
    if (collapsed || !containerRef.current || mapRef.current) return;

    const preset = POV_PRESETS[povMode] || POV_PRESETS.ground;
    let map;
    try {
      map = new MapLibreMap({
        container: containerRef.current,
        style: SATELLITE_STYLE,
        center: [lng, lat],
        zoom: preset.zoom,
        pitch: preset.pitch,
        bearing: preset.bearing,
        maxPitch: 85,
        antialias: true,
        attributionControl: false,
      });

      if (!compact) {
        map.addControl(
          new NavigationControl({ visualizePitch: true, showZoom: true, showCompass: true }),
          'bottom-right'
        );
      }

      map.on('rotate', () => {
        const nextLabel = bearingToCompass(map.getBearing());
        if (nextLabel !== lastCompassRef.current) {
          lastCompassRef.current = nextLabel;
          setCompassLabel(nextLabel);
        }
      });

      map.on('load', () => {
        const initLabel = bearingToCompass(map.getBearing());
        lastCompassRef.current = initLabel;
        setCompassLabel(initLabel);
        lastCameraKeyRef.current = `${lat.toFixed(5)}|${lng.toFixed(5)}|${povMode}`;
        const geojson = buildBlockGeoJson(block, fillColor, strokeColor);
        map.addSource('active-block', { type: 'geojson', data: geojson });

        map.addLayer({
          id: 'active-block-fill',
          type: 'fill',
          source: 'active-block',
          filter: ['==', ['get', 'kind'], 'area'],
          paint: {
            'fill-color': fillColor,
            'fill-opacity': 0.28,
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
            'circle-radius': 12,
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
        // Ignore transient tile network hiccups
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

  // Smoothly glide 3D camera & update polygon ONLY when block or POV mode actually changes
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

    const cameraKey = `${lat.toFixed(5)}|${lng.toFixed(5)}|${povMode}`;
    if (lastCameraKeyRef.current === cameraKey) return;
    lastCameraKeyRef.current = cameraKey;

    const preset = POV_PRESETS[povMode] || POV_PRESETS.ground;
    map.stop();
    map.easeTo({
      center: [lng, lat],
      zoom: preset.zoom,
      pitch: preset.pitch,
      bearing: preset.bearing,
      duration: 650,
      essential: true,
    });
  }, [block, lat, lng, fillColor, strokeColor, povMode, mapReady]);

  // Smooth 360° orbit animation (zero React re-renders unless compass text changes)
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
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (mapRef.current) {
        const nextBearing = (mapRef.current.getBearing() + dt * 10) % 360;
        mapRef.current.jumpTo({ bearing: nextBearing });
        const nextLabel = bearingToCompass(nextBearing);
        if (nextLabel !== lastCompassRef.current) {
          lastCompassRef.current = nextLabel;
          setCompassLabel(nextLabel);
        }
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

  function handleSwitchPov(nextPov) {
    setPovMode(nextPov);
    setOrbiting(false);
    const map = mapRef.current;
    if (!map) return;
    const preset = POV_PRESETS[nextPov] || POV_PRESETS.ground;
    lastCameraKeyRef.current = `${lat.toFixed(5)}|${lng.toFixed(5)}|${nextPov}`;
    map.stop();
    map.easeTo({
      center: [lng, lat],
      zoom: preset.zoom,
      pitch: preset.pitch,
      bearing: preset.bearing,
      duration: 600,
      essential: true,
    });
  }

  function handleResetView() {
    setOrbiting(false);
    const preset = POV_PRESETS[povMode] || POV_PRESETS.ground;
    mapRef.current?.stop();
    mapRef.current?.easeTo({
      center: [lng, lat],
      zoom: preset.zoom,
      pitch: preset.pitch,
      bearing: preset.bearing,
      duration: 750,
      essential: true,
    });
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-[#DCE2D8] bg-[#1C251B] shadow-xs ${className}`}
    >
      {/* Header / Controls Bar */}
      {!hideHeader && !compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#263024] px-3.5 py-2.5 text-white">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F3DF7C] text-[#1F261E]">
              <Box className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-xs font-extrabold sm:text-sm">
                  Tampilan 3D Lokasi Lahan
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

          <div className="flex flex-wrap items-center gap-1.5">
            {!collapsed && !webglError && (
              <>
                {/* POV Switcher: Datar (Ground Level) vs Udara (Top-Down Satellite) */}
                <div className="inline-flex rounded-lg bg-black/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchPov('ground')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                      povMode === 'ground'
                        ? 'bg-[#F3DF7C] text-[#1F261E]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    <span>Datar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchPov('aerial')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition-colors ${
                      povMode === 'aerial'
                        ? 'bg-[#F3DF7C] text-[#1F261E]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    <Globe className="h-3 w-3" />
                    <span>Udara</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setOrbiting((o) => !o)}
                  title={orbiting ? 'Hentikan putaran 360°' : 'Putar panorama 360°'}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    orbiting
                      ? 'bg-[#F3DF7C] text-[#1F261E]'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {orbiting ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <RotateCw className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">{orbiting ? 'Stop' : 'Putar 360°'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset sudut pandang 3D"
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-white/10 p-1.5 text-white transition-colors hover:bg-white/20"
                >
                  <Compass className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <a
              href={streetViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka foto Street View 360° terdekat"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#F3DF7C] transition-colors hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Street View</span>
            </a>

            {collapsible && (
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
            )}
          </div>
        </div>
      )}

      {/* Interactive 3D Viewport */}
      {!collapsed && (
        <div className={`relative w-full ${heightClass}`}>
          {webglError ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-[#212B20] p-5 text-center text-white">
              <MapPin className="h-7 w-7 text-[#F3DF7C]" />
              <p className="text-sm font-bold">Mode 3D WebGL tidak tersedia di perangkat ini</p>
              <p className="max-w-sm text-xs text-white/70">
                Buka tampilan panorama lokasi {block?.name || 'lahan ini'} melalui Google Street
                View atau Google Earth.
              </p>
              <div className="mt-1 flex gap-2">
                <a
                  href={streetViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-[#F3DF7C] px-3.5 py-2 text-xs font-bold text-[#1F261E]"
                >
                  Buka Street View
                </a>
                <a
                  href={googleEarthUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Google Earth
                </a>
              </div>
            </div>
          ) : (
            <>
              <div ref={containerRef} className="h-full w-full" />

              {/* Top-left live Compass Direction HUD (full mode) OR compact floating POV bar */}
              {compact ? (
                <>
                  <div className="absolute top-2 left-2 z-10 inline-flex rounded-full bg-black/55 p-0.5 backdrop-blur-xs">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSwitchPov('ground');
                      }}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                        povMode === 'ground'
                          ? 'bg-[#F3DF7C] text-[#1F261E]'
                          : 'text-white/85 hover:text-white'
                      }`}
                    >
                      Datar
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSwitchPov('aerial');
                      }}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                        povMode === 'aerial'
                          ? 'bg-[#F3DF7C] text-[#1F261E]'
                          : 'text-white/85 hover:text-white'
                      }`}
                    >
                      Udara
                    </button>
                  </div>

                  <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setOrbiting((o) => !o)}
                      title={orbiting ? 'Berhenti' : 'Putar 360°'}
                      className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full backdrop-blur-xs transition-colors ${
                        orbiting
                          ? 'bg-[#F3DF7C] text-[#1F261E]'
                          : 'bg-black/55 text-white hover:bg-black/75'
                      }`}
                    >
                      {orbiting ? (
                        <Pause className="h-3 w-3" />
                      ) : (
                        <RotateCw className="h-3 w-3" />
                      )}
                    </button>
                    <a
                      href={streetViewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Buka Google Street View"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-[#F3DF7C] backdrop-blur-xs transition-colors hover:bg-black/75"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {onCloseCompact && (
                      <button
                        type="button"
                        onClick={onCloseCompact}
                        aria-label="Tutup preview"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs transition-colors hover:bg-black/80"
                      >
                        <span className="text-xs leading-none font-bold">&times;</span>
                      </button>
                    )}
                  </div>

                  <div className="pointer-events-none absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[9.5px] font-semibold text-white/95 backdrop-blur-xs">
                    <Compass className="h-3 w-3 text-[#F3DF7C]" />
                    <span>{compassLabel}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                    <Compass className="h-3.5 w-3.5 text-[#F3DF7C]" />
                    <span>
                      {povMode === 'ground' ? 'POV Lapangan' : 'POV Udara'} &bull; Arah{' '}
                      {compassLabel}
                    </span>
                  </div>

                  <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-full bg-black/55 px-3 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur-xs">
                    {povMode === 'ground'
                      ? 'Geser kiri/kanan untuk lihat sekeliling 360° • Scroll untuk zoom'
                      : 'Geser untuk putar 3D • Scroll/cubit untuk zoom'}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
