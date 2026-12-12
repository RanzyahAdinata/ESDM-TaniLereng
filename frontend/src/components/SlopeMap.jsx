import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Plus, Minus, Crosshair, Layers, Pencil } from 'lucide-react';
import { extractZoneLabel, getZoneTheme } from './MagmaStatusCards.jsx';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export default function SlopeMap({
  blocks = [],
  zoneByBlock = {},
  selectedBlockId,
  fallbackCenter = null,
  onSelectBlock,
  onOpenBlock3D,
  drawingMode = false,
  draftPolygon = [],
  onMapClickAddPoint,
  className = 'h-full w-full',
  controlsPositionClass = 'left-4 bottom-4',
  popoverDirection = 'up',
  popoverAlign = 'left',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const blockLayersRef = useRef(null);
  const draftLayerRef = useRef(null);
  const wmsLayerRef = useRef(null);

  const [wmsMode, setWmsMode] = useState('none'); // 'none' | 'zkgt' | 'prakiraan'
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialBlock = blocks.find((b) => b.id === selectedBlockId) || blocks[0];
    const center = initialBlock
      ? [initialBlock.lat, initialBlock.lng]
      : Array.isArray(fallbackCenter) && fallbackCenter.length === 2
        ? fallbackCenter
        : [-7.1765, 107.5812];

    const map = L.map(containerRef.current, {
      center,
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });

    // OpenStreetMap Open-Source Base Layer (ODbL — mandatory attribution)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    blockLayersRef.current = L.layerGroup().addTo(map);
    draftLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Automatically resize Leaflet canvas whenever parent container animates/folds
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle drawing click events
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e) => {
      if (drawingMode && onMapClickAddPoint) {
        onMapClickAddPoint([
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5)),
        ]);
      }
    };

    map.on('click', handleClick);
    map.getContainer().style.cursor = drawingMode ? 'crosshair' : '';
    return () => {
      map.off('click', handleClick);
      if (map.getContainer()) map.getContainer().style.cursor = '';
    };
  }, [drawingMode, onMapClickAddPoint]);

  // Toggle official MAGMA WMS Overlay via our backend proxy (/api/wms)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (wmsLayerRef.current) {
      map.removeLayer(wmsLayerRef.current);
      wmsLayerRef.current = null;
    }

    if (wmsMode === 'none') return;

    const now = new Date();
    const layerName =
      wmsMode === 'zkgt'
        ? 'pmbgi:zkgt_indonesia'
        : `pmbgi:prakiraan_${now.getFullYear()}_${now.getMonth() + 1}`;

    const wms = L.tileLayer.wms(`${API_BASE_URL}/wms`, {
      layers: layerName,
      version: '1.1.1',
      tiled: true,
      format: 'image/png',
      transparent: true,
      opacity: 0.58,
      attribution: 'MAGMA Indonesia, PVMBG',
    });

    wms.addTo(map);
    wmsLayerRef.current = wms;
  }, [wmsMode]);

  // Render Blocks & Center Markers
  useEffect(() => {
    const map = mapRef.current;
    const group = blockLayersRef.current;
    if (!map || !group) return;

    group.clearLayers();

    blocks.forEach((block) => {
      const isSelected = block.id === selectedBlockId;
      const zLabel = extractZoneLabel(zoneByBlock[block.id]);
      const zTheme = getZoneTheme(zLabel);

      if (Array.isArray(block.polygon) && block.polygon.length >= 3) {
        const poly = L.polygon(block.polygon, {
          color: isSelected ? zTheme.mapStroke : zTheme.mapStroke,
          weight: isSelected ? 2.8 : 1.6,
          fillColor: zTheme.mapFill,
          fillOpacity: isSelected ? 0.38 : 0.24,
        });
        poly.on('click', () => {
          if (!drawingMode && onSelectBlock) onSelectBlock(block.id);
        });
        poly.bindTooltip(
          zLabel ? `${block.name} (${zLabel})` : block.name,
          { direction: 'top', sticky: true }
        );
        poly.addTo(group);
      }

      // Square/rounded pin colored by official PVMBG zone (Hijau/Kuning/Merah)
      const pinColor = zLabel ? zTheme.pinBg : isSelected ? '#F3DF7C' : '#FFFFFF';
      const icon = L.divIcon({
        className: 'custom-tanilereng-pin',
        html: `<div style="width:${isSelected ? 16 : 12}px;height:${isSelected ? 16 : 12}px;border-radius:4px;background:${pinColor};border:2px solid #1F261E;box-shadow:0 2px 6px rgba(0,0,0,0.28);"></div>`,
        iconSize: [isSelected ? 16 : 12, isSelected ? 16 : 12],
        iconAnchor: [isSelected ? 8 : 6, isSelected ? 8 : 6],
      });

      const marker = L.marker([block.lat, block.lng], { icon });
      marker.on('click', () => {
        if (drawingMode) return;
        if (onSelectBlock) onSelectBlock(block.id);
        if (onOpenBlock3D) onOpenBlock3D(block);
      });
      const pinTooltip = onOpenBlock3D
        ? `${zLabel ? `${block.name} (${zLabel})` : block.name} — Klik titik untuk lihat 3D`
        : zLabel
          ? `${block.name} (${zLabel})`
          : block.name;
      marker.bindTooltip(pinTooltip, { direction: 'top' });
      marker.addTo(group);
    });
  }, [blocks, zoneByBlock, selectedBlockId, drawingMode, onSelectBlock, onOpenBlock3D]);

  // Pan smoothly to newly selected/relocated block OR fallback region center when 0 blocks exist
  const selectedBlockObj = blocks.find((b) => b.id === selectedBlockId);
  const fbLat = Array.isArray(fallbackCenter) ? fallbackCenter[0] : null;
  const fbLng = Array.isArray(fallbackCenter) ? fallbackCenter[1] : null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || drawingMode) return;
    if (selectedBlockObj) {
      map.flyTo([selectedBlockObj.lat, selectedBlockObj.lng], Math.max(map.getZoom(), 14), {
        duration: 0.75,
      });
    } else if (fbLat != null && fbLng != null) {
      map.flyTo([fbLat, fbLng], 13, { duration: 0.75 });
    }
  }, [selectedBlockId, selectedBlockObj?.lat, selectedBlockObj?.lng, fbLat, fbLng, drawingMode]);

  // Render Draft Polygon Vertices during Edit/Draw Mode
  useEffect(() => {
    const group = draftLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (!drawingMode || !Array.isArray(draftPolygon) || draftPolygon.length === 0) return;

    if (draftPolygon.length >= 2) {
      L.polygon(draftPolygon, {
        color: '#1F261E',
        weight: 2.2,
        dashArray: draftPolygon.length < 3 ? '5,5' : undefined,
        fillColor: '#FFFFFF',
        fillOpacity: 0.45,
      }).addTo(group);
    }

    draftPolygon.forEach((pt) => {
      const vertexIcon = L.divIcon({
        className: 'vertex-handle',
        html: `<div style="width:12px;height:12px;border-radius:3px;background:#F3DF7C;border:2px solid #1F261E;"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      L.marker(pt, { icon: vertexIcon, interactive: false }).addTo(group);
    });
  }, [drawingMode, draftPolygon]);

  function handleZoomIn() {
    mapRef.current?.zoomIn();
  }

  function handleZoomOut() {
    mapRef.current?.zoomOut();
  }

  function handleLocate() {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.flyTo([pos.coords.latitude, pos.coords.longitude], 15, { duration: 0.8 });
      },
      () => {
        const selected = blocks.find((b) => b.id === selectedBlockId);
        if (selected) mapRef.current?.flyTo([selected.lat, selected.lng], 15, { duration: 0.6 });
      }
    );
  }

  return (
    <div className={`relative isolate overflow-hidden ${className}`}>
      <div ref={containerRef} className="z-0 h-full w-full" />

      {/* Drawing Helper Banner */}
      {drawingMode && (
        <div className="pointer-events-none absolute top-4 left-1/2 z-[400] -translate-x-1/2 rounded-full bg-[#263024]/95 px-4 py-2 text-xs font-semibold text-[#F3DF7C] shadow-lg backdrop-blur-xs">
          <span className="inline-flex items-center gap-1.5">
            <Pencil className="h-3.5 w-3.5" />
            Ketuk peta untuk menandai titik batas area blok ({draftPolygon.length} titik)
          </span>
        </div>
      )}

      {/* Floating Dark-Olive Map Controls Bar */}
      <div
        className={`absolute z-[400] flex flex-col gap-2 ${
          popoverAlign === 'left' ? 'items-start' : 'items-end'
        } ${controlsPositionClass}`}
      >
        {popoverDirection === 'up' && layerMenuOpen && (
          <LayerMenu wmsMode={wmsMode} setWmsMode={setWmsMode} close={() => setLayerMenuOpen(false)} />
        )}

        <div className="flex items-center gap-1 rounded-2xl bg-[#263024] p-1.5 text-white shadow-lg">
          <button
            type="button"
            onClick={handleZoomIn}
            title="Perbesar peta"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-white/15"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Perkecil peta"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-white/15"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="mx-0.5 h-5 w-px bg-white/20" />
          <button
            type="button"
            onClick={handleLocate}
            title="Pusatkan ke lokasi saya / blok"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-white/15"
          >
            <Crosshair className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setLayerMenuOpen((prev) => !prev)}
            title="Pilih layer resmi MAGMA (WMS)"
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors ${
              wmsMode !== 'none' || layerMenuOpen
                ? 'bg-[#F3DF7C] text-[#1F261E]'
                : 'hover:bg-white/15'
            }`}
          >
            <Layers className="h-4 w-4" />
          </button>
        </div>

        {popoverDirection === 'down' && layerMenuOpen && (
          <LayerMenu wmsMode={wmsMode} setWmsMode={setWmsMode} close={() => setLayerMenuOpen(false)} />
        )}
      </div>
    </div>
  );
}

function LayerMenu({ wmsMode, setWmsMode, close }) {
  return (
    <div className="w-60 rounded-2xl border border-[#E5E7E3] bg-white/98 p-3 text-xs shadow-xl backdrop-blur-md">
      <p className="px-2 pb-1.5 font-bold text-[#1F261E]">Layer Peta Resmi MAGMA</p>
      {[
        { id: 'none', label: 'Peta Dasar (OSM saja)' },
        { id: 'zkgt', label: 'Zona Kerentanan (PVMBG)' },
        { id: 'prakiraan', label: 'Prakiraan Bulan Ini (PVMBG)' },
      ].map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => {
            setWmsMode(opt.id);
            close();
          }}
          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left font-medium transition-colors ${
            wmsMode === opt.id
              ? 'bg-[#263024] text-[#F3DF7C]'
              : 'text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          <span>{opt.label}</span>
        </button>
      ))}
      <p className="mt-1.5 px-2 text-[11px] text-neutral-400">
        Sumber layer: MAGMA Indonesia, PVMBG.
      </p>
    </div>
  );
}
