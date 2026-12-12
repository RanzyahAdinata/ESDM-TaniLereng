import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Crosshair, Layers, Pencil, ClipboardCheck, Undo2, Trash2, Check } from 'lucide-react';
import { extractZoneLabel, getZoneTheme } from './MagmaStatusCards.jsx';
import SlopeTerrain3D from './SlopeTerrain3D.jsx';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export default function SlopeMap({
  blocks = [],
  zoneByBlock = {},
  selectedBlockId,
  fallbackCenter = null,
  onSelectBlock,
  onGoToCheckBlock,
  drawingMode = false,
  draftPolygon = [],
  onMapClickAddPoint,
  onMovePoint,
  onRemovePoint,
  onUndoPoint,
  onClearPoints,
  onFinishDrawing,
  searchTarget = null,
  className = 'h-full w-full',
  controlsPositionClass = 'left-4 bottom-4',
  popoverDirection = 'up',
  popoverAlign = 'left',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const blockLayersRef = useRef(null);
  const draftLayerRef = useRef(null);
  const landmarkLayerRef = useRef(null);
  const wmsLayerRef = useRef(null);

  const [wmsMode, setWmsMode] = useState('none'); // 'none' | 'zkgt' | 'prakiraan'
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [bubbleBlock, setBubbleBlock] = useState(null);
  const [bubblePos, setBubblePos] = useState(null); // { x, y, tailOffset }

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
    landmarkLayerRef.current = L.layerGroup().addTo(map);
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
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (drawingMode) return;
        if (onSelectBlock) onSelectBlock(block.id);
        setBubbleBlock((prev) => (prev?.id === block.id ? null : block));
      });
      const pinTooltip = `${zLabel ? `${block.name} (${zLabel})` : block.name} — Klik titik untuk preview 3D`;
      marker.bindTooltip(pinTooltip, { direction: 'top' });
      marker.addTo(group);
    });
  }, [blocks, zoneByBlock, selectedBlockId, drawingMode, onSelectBlock]);

  // Keep 3D speech-bubble anchored directly above the clicked block pin on move/zoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !bubbleBlock) {
      setBubblePos(null);
      return;
    }

    // Close bubble if the block no longer exists or drawing mode starts
    if (drawingMode || !blocks.some((b) => b.id === bubbleBlock.id)) {
      setBubbleBlock(null);
      return;
    }

    function updatePosition() {
      const pt = map.latLngToContainerPoint([bubbleBlock.lat, bubbleBlock.lng]);
      const size = map.getSize();
      const halfW = 152; // ~304px bubble width / 2
      const clampedX = Math.max(halfW + 10, Math.min(size.x - halfW - 10, pt.x));
      const tailOffset = Math.max(-110, Math.min(110, pt.x - clampedX));
      const showBelow = pt.y < 250;
      setBubblePos({ x: clampedX, y: pt.y, tailOffset, showBelow });
    }

    updatePosition();
    map.on('move zoom moveend zoomend resize', updatePosition);

    function handleMapClick() {
      setBubbleBlock(null);
    }
    map.on('click', handleMapClick);

    return () => {
      map.off('move zoom moveend zoomend resize', updatePosition);
      map.off('click', handleMapClick);
    };
  }, [bubbleBlock, blocks, drawingMode]);

  // Fly to searched landmark patokan & place a clear reference pin (never erases existing blocks)
  useEffect(() => {
    const map = mapRef.current;
    const group = landmarkLayerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    if (!searchTarget || searchTarget.lat == null || searchTarget.lng == null) return;

    const lat = Number(searchTarget.lat);
    const lng = Number(searchTarget.lng);
    map.flyTo([lat, lng], 15, { duration: 0.9 });

    const patokanIcon = L.divIcon({
      className: 'patokan-pin',
      html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(243,223,124,0.45);border:2px solid #263024;"></span>
        <span style="width:8px;height:8px;border-radius:9999px;background:#263024;"></span>
      </div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const marker = L.marker([lat, lng], { icon: patokanIcon, interactive: false }).addTo(group);
    if (searchTarget.label) {
      marker
        .bindTooltip(`Patokan: ${searchTarget.label}`, {
          permanent: true,
          direction: 'top',
          offset: [0, -14],
        })
        .openTooltip();
    }
  }, [searchTarget]);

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

  // Disable doubleClickZoom while drawing so double-clicking a vertex deletes it cleanly without zooming
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (drawingMode) {
      map.doubleClickZoom.disable();
    } else {
      map.doubleClickZoom.enable();
    }
    return () => {
      map.doubleClickZoom.enable();
    };
  }, [drawingMode]);

  // Render Interactive Draggable Draft Polygon Vertices during Edit/Draw Mode
  useEffect(() => {
    const group = draftLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (!drawingMode || !Array.isArray(draftPolygon) || draftPolygon.length === 0) return;

    const workingPts = draftPolygon.map((p) => [...p]);
    let polyLayer = null;

    if (workingPts.length >= 2) {
      polyLayer = L.polygon(workingPts, {
        color: '#1F261E',
        weight: 2.2,
        dashArray: workingPts.length < 3 ? '5,5' : undefined,
        fillColor: '#F3DF7C',
        fillOpacity: 0.28,
        interactive: false,
      }).addTo(group);
    }

    workingPts.forEach((pt, idx) => {
      const vertexIcon = L.divIcon({
        className: 'vertex-handle',
        html: `<div style="width:20px;height:20px;border-radius:6px;background:#F3DF7C;border:2px solid #1F261E;box-shadow:0 2px 6px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#1F261E;cursor:grab;">${idx + 1}</div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const marker = L.marker(pt, {
        icon: vertexIcon,
        draggable: true,
        bubblingMouseEvents: false,
      }).addTo(group);

      marker.bindTooltip(`Titik ${idx + 1} • Geser untuk pindah • Klik 2× untuk hapus`, {
        direction: 'top',
        offset: [0, -10],
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
      });

      marker.on('drag', (e) => {
        const { lat, lng } = e.target.getLatLng();
        workingPts[idx] = [Number(lat.toFixed(5)), Number(lng.toFixed(5))];
        if (polyLayer) {
          polyLayer.setLatLngs(workingPts);
        }
      });

      marker.on('dragend', (e) => {
        const { lat, lng } = e.target.getLatLng();
        if (onMovePoint) {
          onMovePoint(idx, [Number(lat.toFixed(5)), Number(lng.toFixed(5))]);
        }
      });

      marker.on('dblclick', (e) => {
        L.DomEvent.stopPropagation(e);
        L.DomEvent.preventDefault(e);
        if (onRemovePoint) onRemovePoint(idx);
      });

      marker.on('contextmenu', (e) => {
        L.DomEvent.stopPropagation(e);
        L.DomEvent.preventDefault(e);
        if (onRemovePoint) onRemovePoint(idx);
      });
    });
  }, [drawingMode, draftPolygon, onMovePoint, onRemovePoint]);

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

      {/* Compact Speech-Bubble 3D Preview Anchored Pixel-Perfectly Above Clicked Block Pin */}
      <AnimatePresence>
        {bubbleBlock && bubblePos && (
          <div
            key={bubbleBlock.id}
            style={{
              left: `${bubblePos.x}px`,
              top: bubblePos.showBelow ? `${bubblePos.y + 18}px` : `${bubblePos.y - 18}px`,
              transform: bubblePos.showBelow
                ? 'translate(-50%, 0%)'
                : 'translate(-50%, -100%)',
            }}
            className="pointer-events-none absolute z-[450]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: bubblePos.showBelow ? -8 : 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: bubblePos.showBelow ? -8 : 8 }}
              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                transformOrigin: bubblePos.showBelow ? 'top center' : 'bottom center',
              }}
              className="pointer-events-auto relative w-[304px] rounded-2xl border border-[#DCE2D8] bg-white/98 p-2 shadow-[0_18px_40px_-10px_rgba(24,33,23,0.34)] backdrop-blur-md"
            >
              {/* Speech-bubble pointer triangle pointing right at the pin */}
              <div
                aria-hidden="true"
                style={{ left: `calc(50% + ${bubblePos.tailOffset}px)` }}
                className={`absolute h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-[#DCE2D8] bg-white ${
                  bubblePos.showBelow
                    ? '-top-[7px] border-t border-l'
                    : '-bottom-[7px] border-r border-b'
                }`}
              />

              {/* Compact 3D Viewport */}
              <SlopeTerrain3D
                block={bubbleBlock}
                zoneEntry={zoneByBlock[bubbleBlock.id]}
                initialPov="ground"
                heightClass="h-[164px]"
                compact
                onCloseCompact={() => setBubbleBlock(null)}
                className="mb-0 rounded-xl border-0"
              />

              {/* Compact Info Footer */}
              <div className="mt-2 flex items-center justify-between gap-2 px-1 pb-0.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-extrabold text-[#1F261E]">
                      {bubbleBlock.name}
                    </p>
                    {extractZoneLabel(zoneByBlock[bubbleBlock.id]) && (
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          getZoneTheme(extractZoneLabel(zoneByBlock[bubbleBlock.id])).badgeClass
                        }`}
                      >
                        {extractZoneLabel(zoneByBlock[bubbleBlock.id])}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[10.5px] text-neutral-500">
                    {bubbleBlock.land_type || 'Lahan Pertanian'}
                    {bubbleBlock.area_ha ? ` • ±${bubbleBlock.area_ha} Ha` : ''}
                  </p>
                </div>

                {onGoToCheckBlock && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = bubbleBlock;
                      setBubbleBlock(null);
                      onGoToCheckBlock(target);
                    }}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#F3DF7C] px-2.5 py-1.5 text-[11px] font-bold text-[#1F261E] transition-colors hover:bg-[#EAD260]"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    <span>Cek</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Floating Drawing Toolbar (Bottom-Right/Center so it NEVER overlaps Top-Left Focus/Search or Top-Right Info) */}
      {drawingMode && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute right-3 bottom-16 z-[420] flex max-w-[92%] flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#263024]/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-md sm:right-4 sm:bottom-4 sm:flex-nowrap sm:rounded-full sm:px-4"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#F3DF7C]">
            <Pencil className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">
              Ketuk peta tambah titik &bull; Geser titik &bull; Klik 2&times; hapus (
              {draftPolygon.length})
            </span>
            <span className="md:hidden">
              Ketuk tambah &bull; Geser &bull; 2&times; hapus ({draftPolygon.length})
            </span>
          </span>

          <div className="flex items-center gap-1.5 border-l border-white/15 pl-2">
            {onUndoPoint && (
              <button
                type="button"
                disabled={draftPolygon.length === 0}
                onClick={onUndoPoint}
                title="Batalkan titik terakhir"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-white/22 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Undo</span>
              </button>
            )}
            {onClearPoints && (
              <button
                type="button"
                disabled={draftPolygon.length === 0}
                onClick={onClearPoints}
                title="Hapus semua titik"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-bold text-white transition-colors hover:bg-red-500/80 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            {onFinishDrawing && (
              <button
                type="button"
                onClick={onFinishDrawing}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#F3DF7C] px-3 py-1 text-[11px] font-extrabold text-[#1F261E] transition-colors hover:bg-[#EAD260]"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Selesai</span>
              </button>
            )}
          </div>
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
