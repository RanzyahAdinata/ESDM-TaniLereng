import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Crosshair, Layers, ClipboardCheck } from 'lucide-react';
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
  const bubbleWrapperRef = useRef(null);
  const bubbleTailRef = useRef(null);
  const showBelowRef = useRef(false);

  const [wmsMode, setWmsMode] = useState('none'); // 'none' | 'zkgt' | 'prakiraan'
  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [bubbleBlock, setBubbleBlock] = useState(null);
  const [bubbleShowBelow, setBubbleShowBelow] = useState(false);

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

  // Keep 3D speech-bubble locked to the clicked block pin via direct DOM transform (0 React re-renders per frame)
  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map || !bubbleBlock) return;

    // Close bubble if the block no longer exists or drawing mode starts
    if (drawingMode || !blocks.some((b) => b.id === bubbleBlock.id)) {
      setBubbleBlock(null);
      return;
    }

    function applyPosition() {
      const wrapper = bubbleWrapperRef.current;
      if (!wrapper) return;
      const pt = map.latLngToContainerPoint([bubbleBlock.lat, bubbleBlock.lng]);
      const size = map.getSize();
      const halfW = 152; // ~304px bubble width / 2
      const clampedX = Math.round(Math.max(halfW + 10, Math.min(size.x - halfW - 10, pt.x)));
      const tailOffset = Math.round(Math.max(-110, Math.min(110, pt.x - clampedX)));
      const y = Math.round(pt.y);

      // Hysteresis prevents rapid above/below flipping near the top edge
      let nextBelow = showBelowRef.current;
      if (!nextBelow && y < 235) nextBelow = true;
      else if (nextBelow && y > 275) nextBelow = false;
      if (nextBelow !== showBelowRef.current) {
        showBelowRef.current = nextBelow;
        setBubbleShowBelow(nextBelow);
      }

      const anchorY = nextBelow ? y + 18 : y - 18;
      wrapper.style.transform = nextBelow
        ? `translate3d(${clampedX}px, ${anchorY}px, 0) translate(-50%, 0%)`
        : `translate3d(${clampedX}px, ${anchorY}px, 0) translate(-50%, -100%)`;

      if (bubbleTailRef.current) {
        bubbleTailRef.current.style.left = `calc(50% + ${tailOffset}px)`;
      }
    }

    // Apply immediately on mount and on the next animation frame
    applyPosition();
    const rafId = requestAnimationFrame(applyPosition);
    map.on('move zoom moveend zoomend resize', applyPosition);

    function handleMapClick() {
      setBubbleBlock(null);
    }
    map.on('click', handleMapClick);

    return () => {
      cancelAnimationFrame(rafId);
      map.off('move zoom moveend zoomend resize', applyPosition);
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
      const target = L.latLng(selectedBlockObj.lat, selectedBlockObj.lng);
      const distMeters = map.getCenter().distanceTo(target);
      // Use smooth panTo for nearby blocks in the same region (avoids parabolic zoom-bounce jitter)
      if (distMeters < 6000 && map.getZoom() >= 13) {
        map.panTo(target, { animate: true, duration: 0.45, easeLinearity: 0.25 });
      } else {
        map.flyTo(target, Math.max(map.getZoom(), 14), { duration: 0.75 });
      }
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

      {/* Compact Speech-Bubble 3D Preview Anchored Smoothly Above Clicked Block Pin */}
      <AnimatePresence>
        {bubbleBlock && (
          <div
            key={bubbleBlock.id}
            ref={bubbleWrapperRef}
            style={{
              left: 0,
              top: 0,
              willChange: 'transform',
            }}
            className="pointer-events-none absolute z-[450]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: bubbleShowBelow ? -6 : 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: bubbleShowBelow ? -4 : 4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              style={{
                transformOrigin: bubbleShowBelow ? 'top center' : 'bottom center',
              }}
              className="pointer-events-auto relative w-[304px] rounded-2xl border border-[#DCE2D8] bg-white/98 p-2 shadow-[0_18px_40px_-10px_rgba(24,33,23,0.34)] backdrop-blur-md"
            >
              {/* Speech-bubble pointer triangle pointing right at the pin */}
              <div
                ref={bubbleTailRef}
                aria-hidden="true"
                style={{ left: '50%' }}
                className={`absolute h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-[#DCE2D8] bg-white ${
                  bubbleShowBelow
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
