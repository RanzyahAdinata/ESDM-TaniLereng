import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, Reorder, useDragControls } from 'framer-motion';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  X,
  MapPin,
  Undo2,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Mountain,
  RefreshCw,
  GripVertical,
  Search,
  Loader2,
  Pencil,
  Check,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import SlopeMap from '../components/SlopeMap.jsx';
import MagmaStatusCards, { extractZoneLabel, getZoneTheme } from '../components/MagmaStatusCards.jsx';
import CollapsibleWidget from '../components/CollapsibleWidget.jsx';
import LocationSwitcherModal from '../components/LocationSwitcherModal.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { estimatePolygonAreaHa } from '../services/localStore.js';
import { searchIndonesiaLocations } from '../services/api.js';
import { getNextBlockCode } from '../data/regionPresets.js';

const LAND_TYPES = [
  'Terasering Sayur',
  'Terasering Kentang',
  'Kebun Hortikultura',
  'Palawija Lereng',
  'Perkebunan Lereng',
];

export default function PetaPage() {
  const {
    farmCard,
    blocks,
    checks,
    notes,
    selectedBlock,
    selectedZone,
    selectedWeather,
    zoneByBlock,
    loadingZoneBlocks,
    isOnline,
    setSelectedBlockId,
    saveBlock,
    deleteBlock,
    clearAllBlocks,
    reorderBlocks,
    loadZoneForBlock,
    loadWeatherForBlock,
    magmaLoading,
    relocateArea,
  } = useWorkspace();

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [geoWidgetOpen, setGeoWidgetOpen] = useState(true);
  const [inspectedBlockId, setInspectedBlockId] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);

  const [editingId, setEditingId] = useState(selectedBlock?.id || null);
  const [name, setName] = useState(selectedBlock?.name || '');
  const [ownerName, setOwnerName] = useState(selectedBlock?.owner_name || '');
  const [landType, setLandType] = useState(selectedBlock?.land_type || 'Terasering Sayur');
  const [drawingMode, setDrawingMode] = useState(false);
  const [draftPolygon, setDraftPolygon] = useState(selectedBlock?.polygon || []);
  const [savedNotice, setSavedNotice] = useState('');

  // Map Landmark Reference Search ("Cari Patokan" e.g. Gunung Merapi, desa, bukit)
  const mapSearchRef = useRef(null);
  const [mapQuery, setMapQuery] = useState('');
  const [mapSearchResults, setMapSearchResults] = useState([]);
  const [mapSearchOpen, setMapSearchOpen] = useState(false);
  const [mapSearching, setMapSearching] = useState(false);
  const [landmarkTarget, setLandmarkTarget] = useState(null);

  useEffect(() => {
    function handleOutside(e) {
      if (mapSearchRef.current && !mapSearchRef.current.contains(e.target)) {
        setMapSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = mapQuery.trim();
    if (trimmed.length < 2) {
      setMapSearchResults([]);
      setMapSearching(false);
      return;
    }

    let cancelled = false;
    setMapSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchIndonesiaLocations(trimmed);
        if (!cancelled) {
          setMapSearchResults(Array.isArray(res?.results) ? res.results.slice(0, 6) : []);
        }
      } catch {
        if (!cancelled) setMapSearchResults([]);
      } finally {
        if (!cancelled) setMapSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mapQuery]);

  function handleSelectLandmark(item) {
    const shortLabel = item.district || item.shortName || item.name?.split(',')[0] || mapQuery;
    setLandmarkTarget({
      lat: Number(item.lat),
      lng: Number(item.lng),
      label: shortLabel,
      id: Date.now(),
    });
    setMapQuery(shortLabel);
    setMapSearchOpen(false);
  }

  useEffect(() => {
    if (!selectedBlock) return;
    setEditingId(selectedBlock.id);
    setName(selectedBlock.name);
    setOwnerName(selectedBlock.owner_name || '');
    setLandType(selectedBlock.land_type || 'Terasering Sayur');
    setDraftPolygon(selectedBlock.polygon || []);
    setDrawingMode(false);
  }, [selectedBlock?.id]);

  function startNewBlock() {
    setInspectedBlockId(null);
    setEditingId(null);
    setName(`${getNextBlockCode(blocks)} — Lahan Baru`);
    setOwnerName('');
    setLandType('Terasering Sayur');
    setDraftPolygon([]);
    setDrawingMode(true);
    setEditorOpen(true);
  }

  function startEditBlock(block) {
    if (editorOpen && editingId === block.id) {
      handleCancel();
      return;
    }
    setInspectedBlockId(block.id);
    setGeoWidgetOpen(true);
    setSelectedBlockId(block.id);
    setEditingId(block.id);
    setName(block.name);
    setOwnerName(block.owner_name || '');
    setLandType(block.land_type || 'Terasering Sayur');
    setDraftPolygon(block.polygon || []);
    setDrawingMode(false);
    setEditorOpen(true);
  }

  function handleSelectBlockCard(block) {
    if (inspectedBlockId === block.id) {
      setInspectedBlockId(null);
      return;
    }
    setInspectedBlockId(block.id);
    setSelectedBlockId(block.id);
    setGeoWidgetOpen(true);
  }

  function handleAddPoint(latlng) {
    setDraftPolygon((prev) => [...prev, latlng]);
  }

  function handleMovePoint(idx, latlng) {
    setDraftPolygon((prev) => prev.map((pt, i) => (i === idx ? latlng : pt)));
  }

  function handleRemovePoint(idx) {
    setDraftPolygon((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleUndoPoint() {
    setDraftPolygon((prev) => prev.slice(0, -1));
  }

  function handleClearPoints() {
    setDraftPolygon([]);
  }

  function handleCancel() {
    if (selectedBlock) {
      setEditingId(selectedBlock.id);
      setName(selectedBlock.name);
      setOwnerName(selectedBlock.owner_name || '');
      setLandType(selectedBlock.land_type || 'Terasering Sayur');
      setDraftPolygon(selectedBlock.polygon || []);
    }
    setDrawingMode(false);
    setEditorOpen(false);
  }

  async function handleSaveArea(e) {
    e.preventDefault();
    if (!name.trim()) return;

    const pts = draftPolygon.length > 0 ? draftPolygon : selectedBlock?.polygon || [];
    let lat = selectedBlock?.lat ?? farmCard?.center_lat ?? -7.1852;
    let lng = selectedBlock?.lng ?? farmCard?.center_lng ?? 107.5745;

    if (pts.length > 0) {
      lat = Number((pts.reduce((s, p) => s + p[0], 0) / pts.length).toFixed(5));
      lng = Number((pts.reduce((s, p) => s + p[1], 0) / pts.length).toFixed(5));
    }

    const areaHa = pts.length >= 3 ? estimatePolygonAreaHa(pts) : selectedBlock?.area_ha || 1.0;

    await saveBlock({
      id: editingId || undefined,
      name: name.trim(),
      owner_name: ownerName.trim(),
      land_type: landType,
      lat,
      lng,
      polygon: pts,
      area_ha: areaHa,
    });

    setDrawingMode(false);
    setEditorOpen(false);
    setSavedNotice('Area blok tersimpan.');
    setTimeout(() => setSavedNotice(''), 2500);
  }

  const estimatedHa =
    draftPolygon.length >= 3
      ? estimatePolygonAreaHa(draftPolygon)
      : selectedBlock?.area_ha || 1.4;

  const inspectedBlock = blocks.find((b) => b.id === inspectedBlockId) || null;
  const showGeoPanel = Boolean(inspectedBlock);
  const activeZoneLabel = extractZoneLabel(selectedZone);
  const activeZoneTheme = getZoneTheme(activeZoneLabel);
  const anyPanelOpen = sidebarOpen || (showGeoPanel && geoWidgetOpen);

  async function handleRefreshGeo() {
    const target =
      selectedBlock ||
      (farmCard.center_lat != null && farmCard.center_lng != null
        ? { id: '__region__', lat: farmCard.center_lat, lng: farmCard.center_lng }
        : null);
    if (!target) return;
    await Promise.all([
      loadZoneForBlock(target, { refresh: true }),
      loadWeatherForBlock(target, { refresh: true }),
    ]);
  }

  function handleToggleFocus() {
    if (anyPanelOpen) {
      setSidebarOpen(false);
      setGeoWidgetOpen(false);
    } else {
      setSidebarOpen(true);
      setGeoWidgetOpen(true);
    }
  }

  const renderAreaForm = (isAttached = false) => (
    <motion.form
      key={isAttached ? `edit-${editingId}` : 'new-block-form'}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      onSubmit={handleSaveArea}
      onClick={(e) => e.stopPropagation()}
      className="overflow-hidden"
    >
      <div
        className={`space-y-3 p-3.5 ${
          isAttached
            ? 'border-t border-[#E2E6DF] bg-[#F8FAF6]'
            : 'mb-2.5 rounded-2xl border border-[#DCE2D8] bg-[#F8FAF6]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1F261E]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#4E6642]" />
            <span>{isAttached ? 'Pengaturan Area' : 'Tambah Blok Baru'}</span>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            title="Tutup form"
            className="cursor-pointer rounded-full p-1 text-neutral-400 transition-colors hover:bg-neutral-200/70 hover:text-neutral-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-neutral-600">
            Nama Blok / Area
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="cth: Blok A — Kebun Sayur"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-[#1F261E] focus:border-[#263024] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-neutral-600">
            Pemilik / Penanggung Jawab
          </label>
          <input
            type="text"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="cth: Pak Budi"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-[#1F261E] focus:border-[#263024] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-neutral-600">Jenis Lahan</label>
          <select
            value={landType}
            onChange={(e) => setLandType(e.target.value)}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-[#1F261E] focus:border-[#263024] focus:outline-none"
          >
            {LAND_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-neutral-600">
            Cari Patokan di Peta <span className="font-normal text-neutral-400">(opsional)</span>
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={mapQuery}
              onFocus={() => setMapSearchOpen(true)}
              onChange={(e) => {
                setMapQuery(e.target.value);
                setMapSearchOpen(true);
              }}
              placeholder="cth: Gunung Merapi, Desa Tambi..."
              className="w-full rounded-xl border border-neutral-300 bg-white py-2 pr-8 pl-8.5 text-xs text-[#1F261E] focus:border-[#263024] focus:outline-none"
            />
            {mapSearching ? (
              <Loader2 className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#6B855D]" />
            ) : (mapQuery || landmarkTarget) ? (
              <button
                type="button"
                onClick={() => {
                  setMapQuery('');
                  setMapSearchResults([]);
                  setLandmarkTarget(null);
                }}
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          {mapSearchOpen && mapQuery.trim().length >= 2 && mapSearchResults.length > 0 && (
            <div className="mt-1.5 max-h-40 overflow-y-auto rounded-xl border border-[#DCE2D8] bg-white p-1 shadow-md">
              {mapSearchResults.map((item, idx) => (
                <button
                  key={`form-lm-${item.lat}-${item.lng}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectLandmark(item);
                  }}
                  className="flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#F3F6F1]"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1F261E]">
                      {item.district || item.shortName || item.name?.split(',')[0]}
                    </p>
                    <p className="truncate text-[10.5px] text-neutral-500">
                      {[item.city, item.province].filter(Boolean).join(', ') || item.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDrawingMode((prev) => !prev)}
            className={`flex-1 cursor-pointer rounded-xl py-2.5 text-xs font-semibold transition-colors ${
              drawingMode
                ? 'bg-[#F3DF7C] text-[#1F261E]'
                : 'bg-[#263024] text-white hover:bg-[#1B231A]'
            }`}
          >
            {drawingMode ? 'Selesai Tandai Peta' : 'Pilih Area di Peta'}
          </button>
          {drawingMode && draftPolygon.length > 0 && (
            <button
              type="button"
              onClick={handleUndoPoint}
              title="Batalkan titik terakhir"
              className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-neutral-300 bg-white px-3 text-xs font-bold text-neutral-700 hover:bg-neutral-100"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
          )}
        </div>

        {drawingMode && (
          <p className="rounded-xl bg-[#EEF2EB] px-3 py-2 text-[11px] leading-snug text-[#263024]">
            <strong>Tips:</strong> Geser kotak nomor di peta untuk menyesuaikan posisi sudut, atau{' '}
            <strong>klik 2&times;</strong> pada titik untuk menghapusnya.
          </p>
        )}

        <p className="text-xs text-neutral-500">
          Luas Estimasi: <strong>&plusmn; {estimatedHa} Ha</strong> |{' '}
          {farmCard.district_name || 'Kecamatan'}
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleCancel}
            className="cursor-pointer rounded-xl border border-neutral-300 bg-white py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Batalkan
          </button>
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-[#F3DF7C] py-2 text-xs font-bold text-[#1F261E] hover:bg-[#E7D065]"
          >
            Simpan Area
          </button>
        </div>
      </div>
    </motion.form>
  );

  const sidebarBody = (
    <div className="space-y-4">
      {/* Compact Active Region Card (Consistent with Beranda) */}
      <div className="rounded-2xl border border-[#DCE2D8] bg-[#F7F9F5] p-3.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-neutral-500">Wilayah Lahan Aktif</p>
            <div className="mt-1 flex items-start gap-1.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5B7553]" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold leading-snug text-[#1F261E]">
                  {farmCard.district_name || 'Pilih Wilayah'}
                </p>
                <p className="text-xs text-neutral-600">
                  {[farmCard.city_name, farmCard.province_name].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#263024] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1B231A]"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-[#F3DF7C]" />
            <span>Pindah</span>
          </button>
        </div>
      </div>

      {/* Saved Notice Toast */}
      <AnimatePresence>
        {savedNotice && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="rounded-xl border border-[#D8E5D3] bg-[#F3F8F1] px-3 py-2 text-center text-xs font-semibold text-[#2E7D2B]"
          >
            {savedNotice}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Primary Section: Daftar Lahan / Blok + Tambah Blok + Compact Clear-All Icon */}
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-sm font-bold text-[#1F261E]">
            Daftar Lahan / Blok ({blocks.length})
          </h2>
          <div className="flex shrink-0 items-center gap-1.5">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={startNewBlock}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#F3DF7C] px-3 py-1.5 text-xs font-bold text-[#1F261E] transition-colors hover:bg-[#E6CF64]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </motion.button>
            {blocks.length > 0 && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setConfirmClearAllOpen(true)}
                title="Hapus semua daftar lahan / blok"
                aria-label="Hapus semua daftar lahan"
                className="flex h-7.5 w-7.5 cursor-pointer items-center justify-center rounded-full border border-red-200/90 bg-red-50/70 text-red-600 transition-colors hover:border-red-300 hover:bg-red-100 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </div>
        </div>

        {/* New Block Drawer (appears smoothly right under header when "+ Tambah Blok" is clicked) */}
        <AnimatePresence initial={false}>
          {editorOpen && !editingId && renderAreaForm(false)}
        </AnimatePresence>

        <div>
          {blocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D5DBD1] bg-[#F8FAF6] p-4 text-center">
              <p className="text-xs font-semibold text-[#1F261E]">
                Belum ada lahan pertanian terpetakan di wilayah ini.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                Klik <strong>+ Tambah Blok</strong> lalu tandai titik batas lahan pertanian Anda
                langsung di peta.
              </p>
            </div>
          ) : (
            <Reorder.Group
              axis="y"
              values={blocks}
              onReorder={reorderBlocks}
              className="space-y-2.5"
            >
              {blocks.map((block) => (
                <DraggablePetaBlockCard
                  key={block.id}
                  block={block}
                  isSelected={block.id === inspectedBlockId}
                  isEditingThis={editorOpen && editingId === block.id}
                  zLabel={extractZoneLabel(zoneByBlock[block.id])}
                  isLoadingGeo={Boolean(loadingZoneBlocks[block.id]) || (isOnline && !zoneByBlock[block.id])}
                  canDelete={blocks.length > 1}
                  onSelect={() => handleSelectBlockCard(block)}
                  onDelete={() => {
                    if (inspectedBlockId === block.id) setInspectedBlockId(null);
                    deleteBlock(block.id);
                  }}
                  onToggleEdit={() => startEditBlock(block)}
                  editForm={renderAreaForm(true)}
                />
              ))}
            </Reorder.Group>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <AppShell fullBleed>
      <PageTransition className="flex w-full max-w-full min-w-0 flex-1 flex-col overflow-x-clip lg:h-full lg:min-h-0 lg:overflow-hidden">
        {/* Full-Bleed Map FIRST on Mobile/Tablet + Left-Docked Floating Drawer on Desktop */}
        <section className="relative w-full max-w-full min-w-0 flex-1 bg-[#E7ECE5] lg:min-h-0 lg:overflow-hidden">
          <div className="relative isolate h-[340px] w-full sm:h-[420px] md:h-[480px] lg:h-full">
            <SlopeMap
              blocks={blocks}
              zoneByBlock={zoneByBlock}
              selectedBlockId={inspectedBlock?.id || null}
              fallbackCenter={
                farmCard.center_lat != null && farmCard.center_lng != null
                  ? [farmCard.center_lat, farmCard.center_lng]
                  : null
              }
              onSelectBlock={(id) => {
                setSelectedBlockId(id);
                setInspectedBlockId(id);
                setGeoWidgetOpen(true);
              }}
              drawingMode={drawingMode}
              draftPolygon={draftPolygon}
              onMapClickAddPoint={handleAddPoint}
              onMovePoint={handleMovePoint}
              onRemovePoint={handleRemovePoint}
              searchTarget={landmarkTarget}
              popoverDirection="up"
              popoverAlign="left"
              controlsPositionClass={`left-4 bottom-4 transition-all duration-300 ${
                sidebarOpen ? 'lg:left-[376px]' : 'lg:left-4'
              }`}
            />

            {/* Floating Left-Docked Sidebar Drawer (floats top & bottom, docked left only) + Attached Pull-Tab */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute top-4 bottom-4 left-0 z-30 hidden items-center lg:flex"
            >
              <AnimatePresence initial={false}>
                {sidebarOpen && (
                  <motion.aside
                    key="peta-sidebar"
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 340, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-auto relative flex h-full flex-col overflow-hidden rounded-r-3xl border border-l-0 border-[#D8DFD4] bg-white/95 shadow-[12px_16px_36px_-10px_rgba(24,33,23,0.18)] backdrop-blur-xl"
                  >
                    <div className="sidebar-scroll flex h-full w-[340px] flex-col justify-between overflow-y-auto px-5 pt-5 pb-11">
                      {sidebarBody}
                      <div className="mt-5 border-t border-[#ECEEE9] pt-3 text-[11px] leading-snug text-neutral-400">
                        <span className="font-medium text-neutral-500">MAGMA Indonesia, PVMBG</span>
                        <span className="mx-1.5 text-neutral-300">&bull;</span>
                        <span>Bukan kanal peringatan resmi PVMBG</span>
                      </div>
                    </div>
                    {/* Progressive seamless bottom scroll-fade blur */}
                    <div
                      aria-hidden="true"
                      className="scroll-fade-bottom pointer-events-none absolute inset-x-0 bottom-0 h-10 rounded-br-3xl"
                    />
                  </motion.aside>
                )}
              </AnimatePresence>

              <motion.button
                type="button"
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSidebarOpen((prev) => !prev)}
                title={sidebarOpen ? 'Tutup panel pengaturan area' : 'Buka panel pengaturan area'}
                aria-label={sidebarOpen ? 'Tutup panel menu' : 'Buka panel menu'}
                className="pointer-events-auto flex h-14 w-7 cursor-pointer items-center justify-center rounded-r-2xl border border-l-0 border-[#DDE1DA] bg-white/95 text-[#263024] shadow-[4px_0_14px_-2px_rgba(0,0,0,0.12)] backdrop-blur-md transition-colors hover:bg-[#F3DF7C]"
              >
                {sidebarOpen ? (
                  <ChevronLeft className="h-4.5 w-4.5" strokeWidth={2.4} />
                ) : (
                  <ChevronRight className="h-4.5 w-4.5" strokeWidth={2.4} />
                )}
              </motion.button>
            </motion.div>

            {/* Unified Floating Top Map Bar: Focus + Polished Landmark Search + Inline Drawing Toolbar (Zero Overlap) */}
            <div
              className={`pointer-events-none absolute top-4 left-3 right-3 z-[430] flex flex-wrap items-center gap-2 transition-[left,right] duration-300 ${
                sidebarOpen ? 'lg:left-[376px]' : 'lg:left-4'
              } ${showGeoPanel && geoWidgetOpen ? 'lg:right-[372px] xl:right-[384px]' : 'lg:right-4'}`}
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleToggleFocus}
                className="pointer-events-auto hidden h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#263024]/94 px-3.5 text-xs font-semibold text-white shadow-[0_6px_18px_-6px_rgba(24,33,23,0.35)] backdrop-blur-md transition-colors hover:bg-[#1B231A] lg:inline-flex"
              >
                {anyPanelOpen ? (
                  <>
                    <Maximize2 className="h-3.5 w-3.5 text-[#F3DF7C]" />
                    <span>Fokus Peta</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="h-3.5 w-3.5 text-[#F3DF7C]" />
                    <span>Tampilkan Widget</span>
                  </>
                )}
              </motion.button>

              {/* Polished Floating Landmark Search Pill */}
              <div ref={mapSearchRef} className="pointer-events-auto relative w-full max-w-[245px] sm:w-[235px]">
                <div className="flex h-9 items-center gap-1.5 rounded-full border border-[#D8DFD4] bg-white/96 pr-2 pl-1.5 shadow-[0_6px_20px_-6px_rgba(31,38,30,0.2)] backdrop-blur-md transition-all focus-within:border-[#6B855D] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#6B855D]/20">
                  <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-[#EEF3EB] text-[#4E6642]">
                    {mapSearching ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <input
                    type="text"
                    value={mapQuery}
                    onFocus={() => setMapSearchOpen(true)}
                    onChange={(e) => {
                      setMapQuery(e.target.value);
                      setMapSearchOpen(true);
                    }}
                    placeholder="Cari lokasi patokan..."
                    className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#1F261E] placeholder:text-neutral-400 focus:outline-none"
                  />
                  {(mapQuery || landmarkTarget) && !mapSearching && (
                    <button
                      type="button"
                      onClick={() => {
                        setMapQuery('');
                        setMapSearchResults([]);
                        setLandmarkTarget(null);
                      }}
                      title="Hapus patokan"
                      className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Live Autocomplete Dropdown */}
                <AnimatePresence>
                  {mapSearchOpen && mapQuery.trim().length >= 2 && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 left-0 z-50 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-[#DCE2D8] bg-white p-1.5 shadow-xl"
                    >
                      {mapSearchResults.length === 0 && !mapSearching ? (
                        <p className="px-3 py-2 text-xs text-neutral-500">
                          Lokasi tidak ditemukan. Coba ketik nama gunung, desa, atau kecamatan.
                        </p>
                      ) : (
                        mapSearchResults.map((item, idx) => (
                          <button
                            key={`${item.lat}-${item.lng}-${idx}`}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectLandmark(item);
                            }}
                            className="flex w-full cursor-pointer items-start gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#F3F6F1]"
                          >
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#1F261E]">
                                {item.district || item.shortName || item.name?.split(',')[0]}
                              </p>
                              <p className="truncate text-[11px] text-neutral-500">
                                {[item.city, item.province].filter(Boolean).join(', ') || item.name}
                              </p>
                            </div>
                          </button>
                        ))
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Inline Drawing Controls Pill right beside Search when Drawing Mode is active */}
              {drawingMode && (
                <div className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#263024]/95 pr-1.5 pl-3 text-xs text-white shadow-[0_6px_20px_-6px_rgba(24,33,23,0.4)] backdrop-blur-md">
                  <Pencil className="h-3.5 w-3.5 shrink-0 text-[#F3DF7C]" />
                  <span className="font-semibold text-[#F3DF7C] whitespace-nowrap">
                    Ketuk peta ({draftPolygon.length})
                  </span>
                  <div className="ml-0.5 flex items-center gap-1 border-l border-white/15 pl-1.5">
                    <button
                      type="button"
                      disabled={draftPolygon.length === 0}
                      onClick={handleUndoPoint}
                      title="Batalkan titik terakhir"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/12 px-2 py-1 text-[11px] font-bold text-white transition-colors hover:bg-white/22 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Undo2 className="h-3 w-3" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      disabled={draftPolygon.length === 0}
                      onClick={handleClearPoints}
                      title="Hapus semua titik"
                      className="inline-flex cursor-pointer items-center justify-center rounded-full bg-white/12 p-1.5 text-white transition-colors hover:bg-red-500/85 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawingMode(false)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#F3DF7C] px-2.5 py-1 text-[11px] font-extrabold text-[#1F261E] transition-colors hover:bg-[#EAD260]"
                    >
                      <Check className="h-3 w-3" />
                      <span>Selesai</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Floating Top-Right Foldable Info Geologis Card — shown ONLY when a block is selected */}
            <AnimatePresence>
              {showGeoPanel && (
                <motion.div
                  key="peta-geo-panel"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute top-4 right-4 bottom-4 z-20 hidden w-[344px] flex-col lg:flex xl:w-[356px]"
                >
                  <CollapsibleWidget
                    icon={Mountain}
                    title="Info Geologis"
                    entranceDelay={0}
                    className="pointer-events-auto flex max-h-full min-h-0 flex-col"
                    badge={
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${activeZoneTheme.badgeClass}`}
                      >
                        {activeZoneLabel || 'Di Luar Peta'}
                      </span>
                    }
                    isOpen={geoWidgetOpen}
                    onToggle={() => setGeoWidgetOpen((prev) => !prev)}
                    headerRight={
                      <div className="flex items-center gap-0.5">
                        <motion.button
                          type="button"
                          disabled={magmaLoading}
                          whileTap={{ rotate: 180, scale: 0.9 }}
                          transition={{ duration: 0.3 }}
                          onClick={handleRefreshGeo}
                          title="Perbarui data resmi MAGMA & curah hujan secara real-time"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-500 hover:bg-[#F3F5F1] hover:text-[#263024] disabled:opacity-60"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${magmaLoading ? 'animate-spin' : ''}`} />
                        </motion.button>
                        <button
                          type="button"
                          onClick={() => setInspectedBlockId(null)}
                          title="Sembunyikan Info Geologis"
                          aria-label="Sembunyikan Info Geologis"
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-400 hover:bg-[#F3F5F1] hover:text-[#1F261E]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    }
                  >
                    <MagmaStatusCards
                      embedded
                      zoneEntry={selectedZone}
                      weatherEntry={selectedWeather}
                      block={inspectedBlock}
                      farmCard={farmCard}
                      blockNotes={notes.filter((n) => n.block_id === inspectedBlock?.id)}
                      blockChecks={checks.filter((c) => c.block_id === inspectedBlock?.id)}
                      onRefresh={handleRefreshGeo}
                    />
                  </CollapsibleWidget>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile/Tablet Area Controls + Info Geologis Below Map (balanced 2-column grid on tablet md:) */}
          <div className="bg-[#F8F9F7] pb-24 md:p-6 md:pb-10 lg:hidden">
            <div
              className={`grid grid-cols-1 gap-4 ${
                showGeoPanel ? 'md:grid-cols-12 md:items-start md:gap-5' : ''
              }`}
            >
              <div
                className={`border-t border-[#E5E7E3] bg-white p-4 sm:p-5 md:rounded-3xl md:border md:shadow-xs ${
                  showGeoPanel ? 'md:col-span-7' : 'md:mx-auto md:w-full md:max-w-3xl'
                }`}
              >
                {sidebarBody}
              </div>

              {showGeoPanel && (
                <div className="px-4 md:col-span-5 md:px-0">
                  <CollapsibleWidget
                    icon={Mountain}
                    title="Info Geologis"
                    badge={
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${activeZoneTheme.badgeClass}`}
                      >
                        {activeZoneLabel || 'Di Luar Peta'}
                      </span>
                    }
                    isOpen={geoWidgetOpen}
                    onToggle={() => setGeoWidgetOpen((prev) => !prev)}
                    headerRight={
                      <button
                        type="button"
                        onClick={() => setInspectedBlockId(null)}
                        aria-label="Sembunyikan Info Geologis"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-400 hover:bg-[#F3F5F1]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    }
                  >
                    <MagmaStatusCards
                      embedded
                      zoneEntry={selectedZone}
                      weatherEntry={selectedWeather}
                      block={inspectedBlock}
                      farmCard={farmCard}
                      blockNotes={notes.filter((n) => n.block_id === inspectedBlock?.id)}
                      blockChecks={checks.filter((c) => c.block_id === inspectedBlock?.id)}
                      onRefresh={handleRefreshGeo}
                    />
                  </CollapsibleWidget>
                </div>
              )}
            </div>
            <p className="mt-4 px-4 text-center text-[11px] text-neutral-400">
              Sumber data resmi: MAGMA Indonesia, PVMBG | Bukan kanal peringatan resmi PVMBG
            </p>
          </div>
        </section>
      </PageTransition>

      <LocationSwitcherModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        currentAreaLabel={`${farmCard.district_name || ''}${
          farmCard.city_name ? `, ${farmCard.city_name}` : ''
        }`}
        onSelectLocation={relocateArea}
      />

      {/* Compact Alert Confirmation Popup for Deleting All Saved Blocks */}
      <AnimatePresence>
        {confirmClearAllOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmClearAllOpen(false)}
            className="fixed inset-0 z-[1250] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="clear-all-blocks-title"
              initial={{ opacity: 0, scale: 0.94, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-2xl border border-[#E5E7E3] bg-white p-5 shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Trash2 className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h3
                    id="clear-all-blocks-title"
                    className="text-sm font-extrabold text-[#1F261E]"
                  >
                    Hapus semua daftar lahan?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                    Sebanyak <strong>{blocks.length} blok lahan</strong> tersimpan akan dihapus. Anda
                    dapat menandai blok baru lagi kapan saja.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearAllOpen(false)}
                  className="cursor-pointer rounded-xl border border-[#DCE2D8] bg-white px-3.5 py-2 text-xs font-bold text-[#1F261E] transition-colors hover:bg-[#F3F5F1]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setConfirmClearAllOpen(false);
                    setInspectedBlockId(null);
                    setEditorOpen(false);
                    setDrawingMode(false);
                    setDraftPolygon([]);
                    await clearAllBlocks();
                    setSavedNotice('Semua daftar blok lahan telah dihapus.');
                    setTimeout(() => setSavedNotice(''), 2500);
                  }}
                  className="cursor-pointer rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-red-700"
                >
                  Ya, Hapus Semua
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}

function DraggablePetaBlockCard({
  block,
  isSelected,
  isEditingThis,
  zLabel,
  isLoadingGeo = false,
  canDelete,
  onSelect,
  onDelete,
  onToggleEdit,
  editForm,
}) {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={block}
      dragListener={false}
      dragControls={dragControls}
      layout="position"
      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
      whileDrag={{
        scale: 1.025,
        zIndex: 40,
        boxShadow: '0 14px 28px -8px rgba(31,38,30,0.22)',
      }}
      onClick={onSelect}
      className={`cursor-pointer select-none overflow-hidden rounded-2xl border transition-colors ${
        isSelected
          ? 'border-[#1F261E] bg-white ring-1 ring-[#1F261E]'
          : 'border-[#E5E7E3] bg-white hover:border-neutral-400'
      }`}
    >
      <div className="p-3">
        <div className="flex items-start gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              dragControls.start(e);
            }}
            onClick={(e) => e.stopPropagation()}
            title="Tahan & geser untuk ubah urutan blok"
            aria-label={`Geser urutan ${block.name}`}
            className="mt-0.5 flex h-6 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-[#EEF2EB] hover:text-[#263024] active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="block truncate text-xs font-bold text-[#1F261E] sm:text-sm">
                  {block.name}
                </span>
                <span className="mt-0.5 block truncate text-xs leading-snug text-neutral-500">
                  {block.land_type || 'Pertanian Lereng'}
                  {block.owner_name ? ` • ${block.owner_name}` : ''}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {zLabel && (
                  <span
                    title={zLabel}
                    className={`max-w-[104px] truncate rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${getZoneTheme(zLabel).badgeClass}`}
                  >
                    {zLabel}
                  </span>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete();
                    }}
                    title="Hapus blok"
                    className="cursor-pointer rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              <p className="flex items-center gap-1 text-[11px] text-neutral-500">
                <MapPin className="h-3 w-3 shrink-0" />
                <span>
                  {Number(block.lat).toFixed(4)}, {Number(block.lng).toFixed(4)}
                </span>
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                {isSelected && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleEdit();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#4E6642] hover:underline"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    {isEditingThis ? 'Tutup' : 'Atur Area'}
                  </button>
                )}
                <AnimatePresence>
                  {isLoadingGeo && (
                    <motion.span
                      key="peta-geo-loading"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ duration: 0.18 }}
                      title="Memuat info geologis terbaru..."
                      aria-label="Memuat info geologis terbaru"
                      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#EEF3EB] p-1 text-[#4E6642]"
                    >
                      <Loader2 className="h-3 w-3 animate-spin" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Attached Edit Form expanding smoothly underneath this selected card */}
      <AnimatePresence initial={false}>{isEditingThis && editForm}</AnimatePresence>
    </Reorder.Item>
  );
}
