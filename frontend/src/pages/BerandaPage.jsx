import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, Reorder, useDragControls } from 'framer-motion';
import {
  Calendar,
  Check,
  CloudRain,
  Eye,
  Edit3,
  Pencil,
  GripVertical,
  ExternalLink,
  X,
  Loader2,
  MapPin,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Mountain,
  FileText,
  RefreshCw,
  Phone,
  UserCheck,
  Flag,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import SlopeMap from '../components/SlopeMap.jsx';
import MagmaStatusCards, { extractZoneLabel, getZoneTheme } from '../components/MagmaStatusCards.jsx';
import CollapsibleWidget from '../components/CollapsibleWidget.jsx';
import FarmCardModal from '../components/FarmCardModal.jsx';
import LocationSwitcherModal from '../components/LocationSwitcherModal.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { fetchMagmaReportDetail } from '../services/api.js';
import { getActualCalendarInfo } from '../utils/calendarUtils.js';

function daysSince(isoDate) {
  if (!isoDate) return null;
  const diffMs = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function stripHtml(input) {
  if (!input) return '';
  return String(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Safely parses official PVMBG HTML into structured React-friendly blocks
 * (headings, paragraphs, bullet lists) without altering official PVMBG text
 * and without using dangerouslySetInnerHTML.
 */
function parsePvmbgHtmlToBlocks(rawInput) {
  if (!rawInput) return [];
  const raw = Array.isArray(rawInput) ? rawInput.filter(Boolean).join('\n') : String(rawInput);
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (!/<[a-z][\s\S]*>/i.test(trimmed)) {
    return trimmed
      .split(/\n{2,}/)
      .map((chunk) => chunk.trim())
      .filter(Boolean)
      .map((text) => ({ type: 'paragraph', text }));
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'text/html');
    const blocks = [];

    function cleanText(str) {
      return String(str || '')
        .replace(/\u00a0/g, ' ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\s*\n\s*/g, ' ')
        .trim();
    }

    function isSectionHeadingText(text) {
      if (!text || text.length > 95) return false;
      return (
        /:$/.test(text) ||
        /^(lokasi|kondisi|faktor|penyebab|dampak|kesimpulan|rekomendasi|kerentanan|morfologi|geologi|tata guna)/i.test(
          text
        )
      );
    }

    function collectListItems(listEl) {
      const items = [];
      for (const child of Array.from(listEl.children)) {
        if (child.tagName !== 'LI') continue;
        const nestedLists = Array.from(child.children).filter(
          (c) => c.tagName === 'UL' || c.tagName === 'OL'
        );
        const clone = child.cloneNode(true);
        clone.querySelectorAll('ul, ol').forEach((n) => n.remove());
        const ownText = cleanText(clone.textContent);
        if (ownText) items.push(ownText);
        nestedLists.forEach((nl) => {
          items.push(...collectListItems(nl));
        });
      }
      return items;
    }

    function walkNodes(parent) {
      for (const node of Array.from(parent.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE) {
          const t = cleanText(node.textContent);
          if (t) blocks.push({ type: 'paragraph', text: t });
          continue;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const tag = node.tagName;

        if (/^H[1-6]$/.test(tag)) {
          const t = cleanText(node.textContent);
          if (t) blocks.push({ type: 'heading', text: t });
        } else if (tag === 'OL' || tag === 'UL') {
          const items = collectListItems(node);
          if (items.length === 1 && isSectionHeadingText(items[0])) {
            blocks.push({ type: 'heading', text: items[0].replace(/\s*:\s*$/, '') });
          } else if (items.length > 0) {
            blocks.push({ type: 'list', ordered: tag === 'OL', items });
          }
        } else if (tag === 'P' || tag === 'DIV' || tag === 'BLOCKQUOTE') {
          const hasBlockChild = Array.from(node.children).some((c) =>
            ['P', 'DIV', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(c.tagName)
          );
          if (hasBlockChild) {
            walkNodes(node);
          } else {
            const t = cleanText(node.textContent);
            if (!t) continue;
            if (isSectionHeadingText(t) && t.length <= 75) {
              blocks.push({ type: 'heading', text: t.replace(/\s*:\s*$/, '') });
            } else {
              blocks.push({ type: 'paragraph', text: t });
            }
          }
        } else {
          const t = cleanText(node.textContent);
          if (t) blocks.push({ type: 'paragraph', text: t });
        }
      }
    }

    walkNodes(doc.body);
    return blocks;
  } catch {
    const plain = stripHtml(trimmed);
    return plain ? [{ type: 'paragraph', text: plain }] : [];
  }
}

function PvmbgFormattedContent({ html }) {
  const blocks = useMemo(() => parsePvmbgHtmlToBlocks(html), [html]);
  if (blocks.length === 0) return null;

  return (
    <div className="min-w-0 space-y-3 break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={idx}
              className="pt-1.5 text-[13.5px] font-extrabold tracking-tight text-[#1F261E] sm:text-sm"
            >
              {block.text}
            </h4>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={idx} className="space-y-2 pl-0.5 sm:pl-1">
              {block.items.map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-[13px] leading-[1.68] text-[#2C342B] sm:text-[13.5px]"
                >
                  <span
                    className={`shrink-0 ${
                      block.ordered
                        ? 'mt-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#EEF3EB] text-[10px] font-bold text-[#3D5234]'
                        : 'mt-2 h-1.5 w-1.5 rounded-full bg-[#6B855D]'
                    }`}
                  >
                    {block.ordered ? i + 1 : null}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p
            key={idx}
            className="text-[13px] leading-[1.72] text-[#2C342B] break-words sm:text-[13.5px]"
          >
            {block.text}
          </p>
        );
      })}
    </div>
  );
}

export default function BerandaPage() {
  const navigate = useNavigate();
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
    reports,
    reportsMeta,
    magmaLoading,
    setSelectedBlockId,
    reorderBlocks,
    saveFarmCard,
    loadZoneForBlock,
    loadWeatherForBlock,
    loadMagmaReports,
    relocateArea,
  } = useWorkspace();

  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState(null);
  const [reportDetailLoading, setReportDetailLoading] = useState(false);
  const [allReportsModalOpen, setAllReportsModalOpen] = useState(false);

  // Lock background page scroll & support Escape key when PVMBG report modals are open (fixes mobile/tablet scroll bleed)
  useEffect(() => {
    if (!activeReport && !allReportsModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeReport) setActiveReport(null);
        else if (allReportsModalOpen) setAllReportsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeReport, allReportsModalOpen]);

  // Interactive Foldable / Collapsible UI States
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [geoWidgetOpen, setGeoWidgetOpen] = useState(true);
  const [calendarWidgetOpen, setCalendarWidgetOpen] = useState(true);
  const [reportsWidgetOpen, setReportsWidgetOpen] = useState(true);
  const [contactsWidgetOpen, setContactsWidgetOpen] = useState(false);

  const anyWidgetOpen = sidebarOpen || geoWidgetOpen || calendarWidgetOpen || reportsWidgetOpen;

  function handleToggleMapFocus() {
    if (anyWidgetOpen) {
      setSidebarOpen(false);
      setGeoWidgetOpen(false);
      setCalendarWidgetOpen(false);
      setReportsWidgetOpen(false);
    } else {
      setSidebarOpen(true);
      setGeoWidgetOpen(true);
      setCalendarWidgetOpen(true);
      setReportsWidgetOpen(true);
    }
  }

  // Dynamic actual calendar & weekly progress for selected block
  const cal = useMemo(() => getActualCalendarInfo(), []);
  const currentMonthKey = cal.monthKey;
  const selectedBlockChecks = useMemo(
    () =>
      checks.filter(
        (c) => c.block_id === selectedBlock?.id && c.month_key === currentMonthKey
      ),
    [checks, selectedBlock?.id, currentMonthKey]
  );

  // Checkmark (✓) ONLY when user formally submitted the checklist for that week in current month
  // Automatically resets to 0/4 when month changes!
  const completedWeeks = useMemo(() => {
    const set = new Set();
    selectedBlockChecks.forEach((c) => {
      if (c.check_type === 'rutin' && c.submitted === true) {
        set.add(c.week_number);
      }
    });
    return set;
  }, [selectedBlockChecks]);

  // Current active week & month progress (resets to 0/5 automatically on new week or new month)
  const selectedFieldSummary = useMemo(() => {
    const currentWeekCheck = selectedBlockChecks.find(
      (c) => c.check_type === 'rutin' && c.week_number === cal.currentWeek
    );
    const items = currentWeekCheck?.items || [];
    const checkedPoints = items.filter((i) => i.status !== 'belum_dicek').length;
    const findingsCount = items.filter((i) => i.status === 'ada_temuan').length;
    return { checkedPoints, findingsCount };
  }, [selectedBlockChecks, cal.currentWeek]);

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

  async function handleOpenReportDetail(report) {
    setActiveReport(report);
    const id = report?.id || report?.crs_id || report?.uuid;
    if (!id) return;
    setReportDetailLoading(true);
    try {
      const res = await fetchMagmaReportDetail(id);
      if (res?.data) {
        setActiveReport({ ...report, ...(res.data?.data || res.data), _meta: res.meta });
      }
    } catch {
      // Keep summary data if detail fails
    } finally {
      setReportDetailLoading(false);
    }
  }

  // Strictly keep only official PVMBG reports from the last 3 months, sorted newest first
  const recentReports = useMemo(() => {
    const cutoffMs = Date.now() - 92 * 24 * 3600 * 1000;
    return (Array.isArray(reports) ? reports : [])
      .map((rep) => {
        const raw = rep?.iso_datetime || rep?.local_datetime || rep?.date || rep?.tanggal || '';
        const norm = String(raw).includes('T') ? String(raw) : String(raw).replace(' ', 'T');
        const tsMs = Date.parse(norm);
        return { rep, tsMs: Number.isFinite(tsMs) ? tsMs : 0 };
      })
      .filter(({ tsMs }) => tsMs > 0 && tsMs >= cutoffMs)
      .sort((a, b) => b.tsMs - a.tsMs)
      .map(({ rep }) => rep);
  }, [reports]);

  const displayedReports = recentReports.slice(0, 2);
  const hasMoreReports = recentReports.length > 2;
  const activeZoneLabel = extractZoneLabel(selectedZone);
  const activeZoneTheme = getZoneTheme(activeZoneLabel);

  return (
    <AppShell fullBleed>
      <PageTransition className="flex w-full max-w-full min-w-0 flex-1 flex-col overflow-x-clip lg:h-full lg:min-h-0 lg:overflow-hidden">
        {/* Mobile Compact Active Region Strip (Map-First Mobile UX) */}
        <div className="flex w-full items-center justify-between gap-2 border-b border-[#E5E7E3] bg-white px-3.5 py-2.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#6B855D]/15 text-[#4E6642]">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-[#1F261E]">
                {farmCard.district_name || 'Pilih Wilayah'}
              </p>
              <p className="truncate text-[11px] text-neutral-500">
                {[farmCard.city_name, farmCard.province_name].filter(Boolean).join(', ')}
              </p>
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

        {/* Full-Bleed Interactive Map Canvas + Left-Docked Floating Drawer + Floating Widgets */}
        <section className="relative w-full max-w-full min-w-0 flex-1 bg-[#E7ECE5] lg:min-h-0 lg:overflow-hidden">
          <div className="relative isolate h-[320px] w-full sm:h-[400px] md:h-[470px] lg:h-full">
            <SlopeMap
              blocks={blocks}
              zoneByBlock={zoneByBlock}
              selectedBlockId={selectedBlock?.id}
              fallbackCenter={
                farmCard.center_lat != null && farmCard.center_lng != null
                  ? [farmCard.center_lat, farmCard.center_lng]
                  : null
              }
              onSelectBlock={setSelectedBlockId}
              onGoToCheckBlock={(blk) => {
                setSelectedBlockId(blk.id);
                navigate('/cek-lahan');
              }}
              popoverDirection="up"
              popoverAlign="left"
              controlsPositionClass={`left-4 bottom-4 transition-all duration-300 ${
                sidebarOpen ? 'lg:left-[376px]' : 'lg:left-4'
              } ${
                reportsWidgetOpen
                  ? displayedReports.length >= 2
                    ? hasMoreReports
                      ? 'lg:bottom-[15.75rem]'
                      : 'lg:bottom-[13.75rem]'
                    : displayedReports.length === 1
                      ? 'lg:bottom-[10.75rem]'
                      : 'lg:bottom-[9.25rem]'
                  : 'lg:bottom-[5.25rem]'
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
                    key="beranda-sidebar"
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 340, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-auto relative flex h-full flex-col overflow-hidden rounded-r-3xl border border-l-0 border-[#D8DFD4] bg-white/95 shadow-[12px_16px_36px_-10px_rgba(24,33,23,0.18)] backdrop-blur-xl"
                  >
                    <div className="sidebar-scroll flex h-full w-[340px] flex-col justify-between overflow-y-auto px-5 pt-5 pb-11">
                      <SidebarContent
                        farmCard={farmCard}
                        blocks={blocks}
                        checks={checks}
                        notes={notes}
                        selectedBlock={selectedBlock}
                        zoneByBlock={zoneByBlock}
                        loadingZoneBlocks={loadingZoneBlocks}
                        isOnline={isOnline}
                        reports={reports}
                        magmaLoading={magmaLoading}
                        setSelectedBlockId={setSelectedBlockId}
                        onReorderBlocks={reorderBlocks}
                        onOpenLocation={() => setLocationModalOpen(true)}
                        onOpenCard={() => setCardModalOpen(true)}
                        onGoToPeta={() => navigate('/peta')}
                      />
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
                title={sidebarOpen ? 'Tutup panel daftar blok' : 'Buka panel daftar blok'}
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

            {/* Floating Top-Left: 1-Click Map Focus Button (Desktop) */}
            <div
              className={`pointer-events-auto absolute top-4 z-20 hidden items-center gap-2 transition-[left] duration-300 lg:flex ${
                sidebarOpen ? 'lg:left-[376px]' : 'lg:left-4'
              }`}
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleToggleMapFocus}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#263024]/92 px-3.5 py-2 text-xs font-semibold text-white shadow-md backdrop-blur-md transition-colors hover:bg-[#1B231A]"
              >
                {anyWidgetOpen ? (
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
            </div>

            {/* Right-Side Flex Column: Guaranteed Zero-Overlap Between Info Geologis & Cek Pekanan */}
            <div className="pointer-events-none absolute top-4 right-4 bottom-4 z-20 hidden w-[344px] flex-col justify-between gap-3 lg:flex xl:w-[356px]">
              <div className="pointer-events-auto flex min-h-0 flex-col">
                <CollapsibleWidget
                  icon={Mountain}
                  title="Info Geologis"
                  entranceDelay={0.06}
                  className="flex max-h-full flex-col"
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
                  }
                >
                  <MagmaStatusCards
                    embedded
                    zoneEntry={selectedZone}
                    weatherEntry={selectedWeather}
                    block={selectedBlock}
                    farmCard={farmCard}
                    blockNotes={notes.filter((n) => n.block_id === selectedBlock?.id)}
                    blockChecks={checks.filter((c) => c.block_id === selectedBlock?.id)}
                    fieldSummary={selectedFieldSummary}
                    onRefresh={handleRefreshGeo}
                  />
                </CollapsibleWidget>
              </div>

              <div className="pointer-events-auto shrink-0">
                <CollapsibleWidget
                  icon={Calendar}
                  title="Cek Pekanan"
                  entranceDelay={0.13}
                  badge={
                    <span className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-bold text-[#1F261E]">
                      {completedWeeks.size}/4 Selesai
                    </span>
                  }
                  isOpen={calendarWidgetOpen}
                  onToggle={() => setCalendarWidgetOpen((prev) => !prev)}
                >
                  <div className="mb-2 flex items-center justify-between text-xs text-neutral-600">
                    <span className="font-semibold text-[#1F261E]">{cal.todayFull}</span>
                    <span className="rounded-full bg-[#F3F5F1] px-2.5 py-0.5 font-semibold text-[#263024]">
                      Pekan {cal.currentWeek}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center">
                    {cal.weeks.map((w) => {
                      const done = completedWeeks.has(w.week);
                      const isCurrent = w.week === cal.currentWeek;
                      return (
                        <motion.button
                          key={w.week}
                          type="button"
                          whileHover={{ scale: 1.06 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => navigate(`/cek-lahan?week=${w.week}`)}
                          className="flex cursor-pointer flex-col items-center gap-1"
                        >
                          <span
                            className={`text-[11px] ${
                              isCurrent ? 'font-bold text-[#1F261E]' : 'text-neutral-600'
                            }`}
                          >
                            {isCurrent ? 'Pekan Ini' : `Pekan ${w.week}`}
                          </span>
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold transition-colors ${
                              done
                                ? 'bg-[#263024] text-white'
                                : isCurrent
                                  ? 'border-2 border-[#263024] bg-[#F3DF7C] text-[#1F261E]'
                                  : 'border border-dashed border-[#D8C563] bg-[#FDFBED] text-[#1F261E]'
                            }`}
                          >
                            {done ? <Check className="h-4 w-4" /> : w.week}
                          </span>
                          <span className="text-[11px] font-medium text-neutral-500">{w.rangeCompact}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/cek-lahan?mode=hujan_lebat')}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-[#263024]/25 bg-white px-2.5 py-2 text-xs font-semibold text-[#1F261E] hover:bg-[#F3F5F1]"
                    >
                      <CloudRain className="h-3.5 w-3.5" />
                      Habis hujan
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/cek-lahan?mode=tanda_baru')}
                      className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-[#263024]/25 bg-white px-2.5 py-2 text-xs font-semibold text-[#1F261E] hover:bg-[#F3F5F1]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Tanda baru
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate('/cek-lahan')}
                    className="mt-2.5 w-full cursor-pointer rounded-full bg-[#F3DF7C] py-2.5 text-sm font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#E7D065]"
                  >
                    Mulai Cek {selectedBlock?.name?.split('—')[0]?.trim() || 'Blok'}
                  </motion.button>
                </CollapsibleWidget>
              </div>
            </div>

            {/* Floating Bottom-Center: Foldable Laporan PVMBG Terbaru (symmetrical in center corridor) */}
            <div
              className={`pointer-events-auto absolute bottom-4 z-20 hidden max-w-2xl transition-[left,right] duration-300 lg:block ${
                sidebarOpen ? 'lg:left-[376px]' : 'lg:left-4'
              } ${
                geoWidgetOpen || calendarWidgetOpen
                  ? 'lg:right-[372px] xl:right-[384px]'
                  : 'lg:right-4'
              }`}
            >
              <CollapsibleWidget
                icon={FileText}
                title={`Laporan PVMBG (${reportsMeta?.scope_label || farmCard.city_name || 'Indonesia'})`}
                entranceDelay={0.18}
                badge={
                  <span className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-bold text-[#1F261E]">
                    {recentReports.length} Kejadian
                  </span>
                }
                isOpen={reportsWidgetOpen}
                onToggle={() => setReportsWidgetOpen((prev) => !prev)}
                headerRight={
                  <button
                    type="button"
                    onClick={() => loadMagmaReports({ refresh: true })}
                    title="Muat ulang laporan MAGMA"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-500 hover:bg-[#F3F5F1]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${magmaLoading ? 'animate-spin' : ''}`} />
                  </button>
                }
              >
                <div className="divide-y divide-[#ECEEE9]">
                  {magmaLoading && displayedReports.length === 0 ? (
                    <p className="py-1.5 text-xs text-neutral-500">Memuat laporan resmi PVMBG...</p>
                  ) : displayedReports.length === 0 ? (
                    <p className="py-1.5 text-xs text-neutral-500">
                      Belum ada laporan gerakan tanah PVMBG dalam 3 bulan terakhir di sekitar{' '}
                      {farmCard.city_name || farmCard.province_name || 'wilayah ini'}.
                    </p>
                  ) : (
                    displayedReports.map((rep, idx) => (
                      <div
                        key={rep.id || idx}
                        className="flex items-center justify-between gap-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#1F261E]">
                            {rep.title || rep.judul || rep.location || 'Laporan Gerakan Tanah PVMBG'}
                          </p>
                          <p className="truncate text-[11px] text-neutral-500">
                            {[rep.kecamatan, rep.kabupaten_kota, rep.provinsi]
                              .filter(Boolean)
                              .join(', ') || 'PVMBG'}
                            {rep.distance_km != null ? ` • ~${rep.distance_km} km` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="text-[11px] text-neutral-400">
                            {(rep.local_datetime || rep.date || rep.tanggal || '').slice(0, 10)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenReportDetail(rep)}
                            className="cursor-pointer font-bold text-[#263024] hover:underline"
                          >
                            Detail
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                {hasMoreReports && (
                  <button
                    type="button"
                    onClick={() => setAllReportsModalOpen(true)}
                    className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE2D8] bg-[#F8FAF6] py-1.5 text-xs font-bold text-[#263024] transition-colors hover:bg-[#EEF3EB]"
                  >
                    <span>Lihat laporan lainnya (+{recentReports.length - 2})</span>
                  </button>
                )}
              </CollapsibleWidget>
            </div>

            {/* (Cek Pekanan now lives inside the right-side flex column above for guaranteed zero overlap) */}
          </div>

          {/* Mobile/Tablet Horizontal Swipeable Block Selector Bar (Directly Below Map!) */}
          <div className="w-full max-w-full overflow-hidden border-y border-[#E5E7E3] bg-white px-3.5 py-3 md:px-6 lg:hidden">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-extrabold text-[#1F261E]">
                Pilih Blok Lahan ({blocks.length})
              </span>
              <button
                type="button"
                onClick={() => navigate('/peta')}
                className="shrink-0 cursor-pointer text-xs font-bold text-[#6B855D]"
              >
                Atur Lahan
              </button>
            </div>
            {blocks.length === 0 ? (
              <button
                type="button"
                onClick={() => navigate('/peta')}
                className="w-full cursor-pointer rounded-xl border border-dashed border-[#D5DBD1] bg-[#F8FAF6] px-3 py-2.5 text-center text-xs font-semibold text-[#1F261E]"
              >
                Belum ada lahan terpetakan — ketuk untuk tandai di Atur Lahan
              </button>
            ) : (
              <div className="sidebar-scroll flex w-full gap-2 overflow-x-auto pb-1">
                {blocks.map((block) => {
                  const isSelected = block.id === selectedBlock?.id;
                  const zLabel = extractZoneLabel(zoneByBlock[block.id]);
                  const shortCode = block.name.split('—')[0]?.trim() || block.name;
                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => setSelectedBlockId(block.id)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                        isSelected
                          ? 'border-[#263024] bg-[#263024] text-white shadow-xs'
                          : 'border-[#DCE2D8] bg-[#F8FAF6] text-[#1F261E]'
                      }`}
                    >
                      <span>{shortCode}</span>
                      {zLabel && (
                        <span
                          title={zLabel}
                          className={`max-w-[96px] truncate rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${getZoneTheme(zLabel).badgeClass}`}
                        >
                          {zLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mobile/Tablet Collapsible Widgets Below Map (clean 2-column grid on tablet md:) */}
          <div className="grid w-full min-w-0 grid-cols-1 gap-3.5 bg-[#F8F9F7] px-3.5 pt-3.5 pb-24 md:grid-cols-2 md:items-start md:gap-4 md:px-6 md:pt-5 md:pb-10 lg:hidden">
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
                <motion.button
                  type="button"
                  disabled={magmaLoading}
                  whileTap={{ rotate: 180, scale: 0.9 }}
                  onClick={handleRefreshGeo}
                  title="Perbarui data resmi MAGMA & curah hujan"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-500 hover:bg-[#F3F5F1]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${magmaLoading ? 'animate-spin' : ''}`} />
                </motion.button>
              }
            >
              <MagmaStatusCards
                embedded
                zoneEntry={selectedZone}
                weatherEntry={selectedWeather}
                block={selectedBlock}
                farmCard={farmCard}
                blockNotes={notes.filter((n) => n.block_id === selectedBlock?.id)}
                blockChecks={checks.filter((c) => c.block_id === selectedBlock?.id)}
                fieldSummary={selectedFieldSummary}
                onRefresh={handleRefreshGeo}
              />
            </CollapsibleWidget>

            <CollapsibleWidget
              icon={Calendar}
              title="Cek Pekanan"
              badge={
                <span className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-bold text-[#1F261E]">
                  {completedWeeks.size}/4 Selesai
                </span>
              }
              isOpen={calendarWidgetOpen}
              onToggle={() => setCalendarWidgetOpen((prev) => !prev)}
            >
              <div className="mb-2.5 flex items-center justify-between text-xs text-neutral-600">
                <span className="font-semibold text-[#1F261E]">{cal.todayFull}</span>
                <span className="rounded-full bg-[#F3F5F1] px-2.5 py-0.5 font-semibold text-[#263024]">
                  Pekan {cal.currentWeek}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/cek-lahan?mode=hujan_lebat')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-300 py-2.5 text-xs font-semibold text-[#1F261E]"
                >
                  <CloudRain className="h-4 w-4" />
                  Habis hujan lebat
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/cek-lahan?mode=tanda_baru')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-300 py-2.5 text-xs font-semibold text-[#1F261E]"
                >
                  <Eye className="h-4 w-4" />
                  Ada tanda baru
                </button>
              </div>
              <button
                type="button"
                onClick={() => navigate('/cek-lahan')}
                className="mt-3 w-full cursor-pointer rounded-xl bg-[#F3DF7C] py-3 text-sm font-bold text-[#1F261E]"
              >
                Mulai Cek {selectedBlock?.name?.split('—')[0]?.trim() || 'Blok'}
              </button>
            </CollapsibleWidget>

            <CollapsibleWidget
              icon={Phone}
              title="Kontak Setempat"
              isOpen={contactsWidgetOpen}
              onToggle={() => setContactsWidgetOpen((prev) => !prev)}
            >
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                  <div>
                    <span className="block text-[11px] text-neutral-500">BPBD Setempat</span>
                    <span className="font-bold text-[#1F261E]">{farmCard.bpbd_contact || '-'}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
                  <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                  <div>
                    <span className="block text-[11px] text-neutral-500">Penyuluh (PPL)</span>
                    <span className="font-bold text-[#1F261E]">{farmCard.ppl_contact || '-'}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
                  <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                  <div>
                    <span className="block text-[11px] text-neutral-500">Titik Kumpul</span>
                    <span className="font-bold text-[#1F261E]">{farmCard.assembly_point || '-'}</span>
                  </div>
                </div>
              </div>
            </CollapsibleWidget>

            <CollapsibleWidget
              icon={FileText}
              title={`Laporan PVMBG (${reportsMeta?.scope_label || farmCard.city_name || 'Indonesia'})`}
              badge={
                <span className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-bold text-[#1F261E]">
                  {recentReports.length} Kejadian
                </span>
              }
              isOpen={reportsWidgetOpen}
              onToggle={() => setReportsWidgetOpen((prev) => !prev)}
              headerRight={
                <button
                  type="button"
                  onClick={() => loadMagmaReports({ refresh: true })}
                  title="Muat ulang laporan MAGMA"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-500 hover:bg-[#F3F5F1]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${magmaLoading ? 'animate-spin' : ''}`} />
                </button>
              }
            >
              <div className="divide-y divide-[#ECEEE9]">
                {displayedReports.length === 0 ? (
                  <p className="py-2 text-xs text-neutral-500">
                    Belum ada laporan gerakan tanah PVMBG dalam 3 bulan terakhir di sekitar{' '}
                    {farmCard.city_name || farmCard.province_name || 'wilayah ini'}.
                  </p>
                ) : (
                  displayedReports.map((rep, idx) => (
                    <div key={rep.id || idx} className="flex items-center justify-between gap-2.5 py-2.5 text-xs">
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-semibold leading-snug text-[#1F261E]">
                          {rep.title || rep.judul || 'Laporan Gerakan Tanah PVMBG'}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                          {[rep.kecamatan, rep.kabupaten_kota, rep.provinsi]
                            .filter(Boolean)
                            .join(', ') || 'PVMBG'}
                          {rep.distance_km != null ? ` • ~${rep.distance_km} km` : ''} •{' '}
                          {(rep.local_datetime || rep.date || rep.tanggal || '').slice(0, 10)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenReportDetail(rep)}
                        className="shrink-0 cursor-pointer rounded-full bg-[#F3F5F1] px-3 py-1.5 text-[11px] font-bold text-[#263024] transition-colors hover:bg-[#F3DF7C]"
                      >
                        Detail
                      </button>
                    </div>
                  ))
                )}
              </div>
              {hasMoreReports && (
                <button
                  type="button"
                  onClick={() => setAllReportsModalOpen(true)}
                  className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#DCE2D8] bg-[#F8FAF6] py-2 text-xs font-bold text-[#263024] transition-colors hover:bg-[#EEF3EB]"
                >
                  <span>Lihat laporan lainnya (+{recentReports.length - 2})</span>
                </button>
              )}
            </CollapsibleWidget>

            <p className="text-center text-[11px] text-neutral-400 md:col-span-2">
              Sumber data resmi: MAGMA Indonesia, PVMBG | Bukan kanal peringatan resmi PVMBG
            </p>
          </div>
        </section>
      </PageTransition>

      {/* Edit Kartu Kebun Modal */}
      <FarmCardModal
        open={cardModalOpen}
        onClose={() => setCardModalOpen(false)}
        farmCard={farmCard}
        onSave={saveFarmCard}
      />

      {/* Pindah / Tambah Wilayah Lahan Modal */}
      <LocationSwitcherModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        currentAreaLabel={`${farmCard.district_name || ''}${
          farmCard.city_name ? `, ${farmCard.city_name}` : ''
        }`}
        onSelectLocation={relocateArea}
      />

      {/* All Recent PVMBG Reports Modal (3 Bulan Terakhir, Terbaru Teratas) — Portal to body for mobile/tablet stability */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {allReportsModalOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAllReportsModalOpen(false)}
                className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Daftar Laporan PVMBG"
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white shadow-2xl sm:max-h-[84dvh] sm:rounded-3xl"
                >
                  <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#ECEEE9] bg-[#FAFBF9] px-4 py-3.5 sm:px-6 sm:py-4">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[10px] font-bold text-[#1F261E]">
                        3 Bulan Terakhir • Terbaru Teratas
                      </span>
                      <h3 className="mt-1.5 text-[15px] font-extrabold leading-snug text-[#1F261E] sm:text-base">
                        Laporan PVMBG ({reportsMeta?.scope_label || farmCard.city_name || 'Wilayah'})
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllReportsModalOpen(false)}
                      aria-label="Tutup daftar laporan"
                      className="shrink-0 cursor-pointer rounded-full p-1.5 text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-[#1F261E]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="sidebar-scroll min-h-0 flex-1 divide-y divide-[#ECEEE9] overflow-y-auto overscroll-contain px-4 py-1.5 sm:px-6 sm:py-2">
                    {recentReports.map((rep, idx) => (
                      <div
                        key={rep.id || idx}
                        className="flex items-center justify-between gap-2.5 py-3 text-xs sm:gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-semibold leading-snug text-[#1F261E]">
                            {rep.title || rep.judul || rep.location || 'Laporan Gerakan Tanah PVMBG'}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                            {[rep.kecamatan, rep.kabupaten_kota, rep.provinsi]
                              .filter(Boolean)
                              .join(', ') || 'PVMBG'}
                            {rep.distance_km != null ? ` • ~${rep.distance_km} km` : ''}
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-neutral-400 sm:hidden">
                            {(rep.local_datetime || rep.date || rep.tanggal || '').slice(0, 10)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                          <span className="hidden text-[11px] text-neutral-400 sm:inline">
                            {(rep.local_datetime || rep.date || rep.tanggal || '').slice(0, 10)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAllReportsModalOpen(false);
                              handleOpenReportDetail(rep);
                            }}
                            className="cursor-pointer rounded-full bg-[#F3F5F1] px-3 py-1.5 text-[11px] font-bold text-[#263024] transition-colors hover:bg-[#F3DF7C]"
                          >
                            Detail
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="shrink-0 border-t border-[#ECEEE9] bg-[#FAFBF9] px-4 py-3 text-[11px] text-neutral-500 sm:px-6">
                    Total {recentReports.length} kejadian resmi MAGMA Indonesia, PVMBG dalam 3 bulan terakhir.
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Official PVMBG Report Detail Modal — Portal to body & dvh-safe for mobile/tablet */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeReport && (() => {
              const reportDetail = activeReport.laporan || activeReport;
              const reportTitle =
                reportDetail.judul || activeReport.title || activeReport.judul || 'Detail Laporan Gerakan Tanah';
              const reportLocation = [
                activeReport.kelurahan,
                activeReport.kecamatan,
                activeReport.kabupaten_kota,
                activeReport.provinsi,
              ]
                .filter(Boolean)
                .join(', ');
              const reportDateTime = [
                reportDetail.local_datetime || activeReport.local_datetime || activeReport.date || activeReport.tanggal,
                reportDetail.time_zone || activeReport.time_zone,
              ]
                .filter(Boolean)
                .join(' ');
              const reportAuthor = reportDetail.pelapor || activeReport.pelapor || '';
              const rawDeskripsi =
                reportDetail.deskripsi || activeReport.deskripsi || activeReport.description || '';
              const rawKerentanan =
                reportDetail.tingkat_kerentanan || activeReport.kerentanan || '';
              const rawRekomendasi = Array.isArray(activeReport.rekomendasi)
                ? activeReport.rekomendasi.filter(Boolean).join('\n')
                : activeReport.rekomendasi || activeReport.recommendation || '';
              const hasKerentanan = Boolean(stripHtml(rawKerentanan));
              const hasRekomendasi = Boolean(stripHtml(rawRekomendasi));

              return (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setActiveReport(null)}
                  className="fixed inset-0 z-[1350] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-label={reportTitle}
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white shadow-2xl sm:max-h-[86dvh] sm:rounded-3xl"
                  >
                    {/* Header */}
                    <div className="flex shrink-0 items-start justify-between gap-2.5 border-b border-[#ECEEE9] bg-[#FAFBF9] px-4 py-3.5 sm:gap-3 sm:px-6 sm:py-4">
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[10px] font-bold text-[#1F261E] sm:text-[10.5px]">
                          Laporan Resmi MAGMA Indonesia, PVMBG
                        </span>
                        <h3 className="mt-2 text-[15px] leading-snug font-extrabold text-[#1F261E] break-words sm:text-[17px]">
                          {reportTitle}
                        </h3>
                        {(reportLocation || reportDateTime || reportAuthor) && (
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 sm:text-[11.5px]">
                            {reportLocation && (
                              <span className="inline-flex min-w-0 items-start gap-1 font-medium text-[#3B4639]">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                                <span className="break-words">{reportLocation}</span>
                              </span>
                            )}
                            {reportDateTime && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                                <span>{reportDateTime}</span>
                              </span>
                            )}
                            {reportAuthor && (
                              <span className="inline-flex min-w-0 items-center gap-1">
                                <UserCheck className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                                <span className="break-words">{reportAuthor}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveReport(null)}
                        aria-label="Tutup detail laporan"
                        className="shrink-0 cursor-pointer rounded-full p-1.5 text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-[#1F261E]"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    {/* Scrollable Article Body */}
                    <div className="sidebar-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
                      {reportDetailLoading && (
                        <div className="flex items-center gap-2 rounded-xl border border-[#E5E7E3] bg-[#F8F9F7] px-3.5 py-2.5 text-xs font-medium text-neutral-600">
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#6B855D]" />
                          <span>Memuat naskah lengkap laporan resmi MAGMA Indonesia...</span>
                        </div>
                      )}

                      {rawDeskripsi ? (
                        <PvmbgFormattedContent html={rawDeskripsi} />
                      ) : (
                        <p className="text-xs text-neutral-500">
                          Informasi ringkas sesuai sumber resmi MAGMA Indonesia, PVMBG.
                        </p>
                      )}

                      {hasKerentanan && (
                        <div className="rounded-2xl border border-[#DCE5D8] bg-[#F5F9F3] p-3.5 sm:p-4">
                          <h4 className="mb-1.5 text-xs font-extrabold tracking-wide text-[#2D4424] uppercase">
                            Kondisi Kerentanan Wilayah
                          </h4>
                          <PvmbgFormattedContent html={rawKerentanan} />
                        </div>
                      )}

                      {hasRekomendasi && (
                        <div className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-3.5 sm:p-4">
                          <h4 className="mb-2 text-xs font-extrabold tracking-wide text-[#1F261E] uppercase">
                            Rekomendasi Resmi PVMBG
                          </h4>
                          <PvmbgFormattedContent html={rawRekomendasi} />
                        </div>
                      )}
                    </div>

                    {/* Clean Fixed Footer */}
                    <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#ECEEE9] bg-[#FAFBF9] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <p className="text-[11px] leading-relaxed text-neutral-500">
                        Sumber: <strong className="text-neutral-700">MAGMA Indonesia, PVMBG</strong>
                        {reportsMeta?.diambil_pada
                          ? ` • ${new Date(reportsMeta.diambil_pada).toLocaleString('id-ID')}`
                          : ''}{' '}
                        &bull; Bukan kanal peringatan resmi PVMBG.
                      </p>
                      {activeReport?.share?.url && (
                        <a
                          href={activeReport.share.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#263024] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1B231A] sm:w-auto sm:py-1.5"
                        >
                          <span>Buka di MAGMA Indonesia</span>
                          <ExternalLink className="h-3.5 w-3.5 text-[#F3DF7C]" />
                        </a>
                      )}
                    </div>
                  </motion.div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}
    </AppShell>
  );
}

function SidebarContent({
  farmCard,
  blocks,
  checks,
  notes,
  selectedBlock,
  zoneByBlock,
  loadingZoneBlocks = {},
  isOnline = true,
  reports,
  magmaLoading,
  setSelectedBlockId,
  onReorderBlocks,
  onOpenLocation,
  onOpenCard,
  onGoToPeta,
}) {
  return (
    <div className="space-y-4">
      {/* Wilayah Aktif Card — Executive, Balanced & Easy-to-Tap */}
      <div className="rounded-2xl border border-[#DCE2D8] bg-gradient-to-b from-[#F9FBF8] to-[#F3F6F1] p-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6B855D]/15 text-[#4E6642]">
            <MapPin className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider text-neutral-500 uppercase">
              Wilayah Lahan Aktif
            </p>
            <p className="mt-0.5 text-[15px] font-extrabold leading-snug text-[#1F261E]">
              {farmCard.district_name || 'Pilih Wilayah'}
            </p>
            {(farmCard.city_name || farmCard.province_name) && (
              <p className="mt-0.5 text-xs font-medium text-neutral-600">
                {[farmCard.city_name, farmCard.province_name].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          onClick={onOpenLocation}
          className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#263024] py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#1B231A]"
        >
          <ArrowRightLeft className="h-3.5 w-3.5 text-[#F3DF7C]" />
          <span>Pindah Wilayah Lahan</span>
        </motion.button>
      </div>

      {/* Daftar Lahan / Blok — Zero Cut-off Text, Crisp Hierarchy */}
      <div>
        <div className="mb-2.5 flex items-center justify-between px-0.5">
          <h2 className="text-[15px] font-extrabold text-[#1F261E]">
            Daftar Lahan / Blok ({blocks.length})
          </h2>
          <button
            type="button"
            onClick={onGoToPeta}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-[#6B855D] transition-colors hover:bg-[#F0F4EE]"
          >
            Atur Lahan
          </button>
        </div>

        <div>
          {blocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D5DBD1] bg-[#F8FAF6] p-4 text-center">
              <p className="text-xs font-semibold text-[#1F261E]">
                Belum ada lahan pertanian lereng terpetakan otomatis di wilayah ini.
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                Tandai batas kebun atau lahan pertanian Anda langsung di peta agar dapat dipantau.
              </p>
              <button
                type="button"
                onClick={onGoToPeta}
                className="mt-3 inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#F3DF7C] px-3.5 py-2 text-xs font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065]"
              >
                Tandai Lahan di Peta
              </button>
            </div>
          ) : (
            <Reorder.Group
              axis="y"
              values={blocks}
              onReorder={onReorderBlocks}
              className="space-y-2.5"
            >
              {blocks.map((block) => (
                <DraggableBerandaBlockCard
                  key={block.id}
                  block={block}
                  isSelected={block.id === selectedBlock?.id}
                  blockNotesCount={notes.filter((n) => n.block_id === block.id).length}
                  lastCheck={checks.find((c) => c.block_id === block.id && c.submitted === true)}
                  zLabel={extractZoneLabel(zoneByBlock[block.id])}
                  isLoadingGeo={Boolean(loadingZoneBlocks[block.id]) || (isOnline && !zoneByBlock[block.id])}
                  onSelect={() => setSelectedBlockId(block.id)}
                />
              ))}
            </Reorder.Group>
          )}
        </div>
      </div>

      {/* Kontak Setempat (Kartu Kebun) — Clean Stacked Layout, Zero Awkward Wraps */}
      <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-extrabold text-[#1F261E]">Kontak Setempat</h3>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#6B855D]" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-neutral-500">BPBD Setempat</p>
              <p className="text-[13px] font-bold leading-snug text-[#1F261E]">
                {farmCard.bpbd_contact || '-'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
            <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6B855D]" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-neutral-500">Penyuluh (PPL)</p>
              <p className="text-[13px] font-bold leading-snug text-[#1F261E]">
                {farmCard.ppl_contact || '-'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
            <Flag className="mt-0.5 h-4 w-4 shrink-0 text-[#6B855D]" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-neutral-500">Titik Kumpul</p>
              <p className="text-[13px] font-bold leading-snug text-[#1F261E]">
                {farmCard.assembly_point || '-'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DraggableBerandaBlockCard({
  block,
  isSelected,
  blockNotesCount,
  lastCheck,
  zLabel,
  isLoadingGeo = false,
  onSelect,
}) {
  const dragControls = useDragControls();
  const days = daysSince(lastCheck?.checked_at);
  const overdue = days === null || days > 7;
  const parts = block.name.split('—');
  const codeTitle = parts[0]?.trim() || block.name;
  const areaSubtitle = parts[1]?.trim() || '';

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
      className={`relative w-full cursor-pointer select-none overflow-hidden rounded-2xl border px-3 py-2.5 text-left transition-colors ${
        isSelected
          ? 'border-[#263024] bg-[#FAFBF8] shadow-xs ring-1 ring-[#263024]/70'
          : 'border-[#E5E7E3] bg-white hover:border-neutral-400 hover:bg-[#FCFDFB]'
      }`}
    >
      {isSelected && (
        <span className="absolute top-2.5 bottom-2.5 left-0 w-1 rounded-r-full bg-[#6B855D]" />
      )}

      <div className="flex items-start gap-2">
        {/* Smooth Drag Handle */}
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
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 text-xs">
              <span className="shrink-0 font-extrabold tracking-wide text-[#6B855D] uppercase">
                {codeTitle}
              </span>
              <span className="shrink-0 text-neutral-300">&bull;</span>
              <span className="min-w-0 truncate font-medium text-neutral-500">
                {block.land_type || 'Pertanian Lereng'}
              </span>
            </div>
            {zLabel && (
              <span
                title={zLabel}
                className={`max-w-[112px] shrink-0 truncate rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase ${getZoneTheme(zLabel).badgeClass}`}
              >
                {zLabel}
              </span>
            )}
          </div>

          <p className="mt-1 text-sm font-bold leading-snug text-[#1F261E]">
            {areaSubtitle || block.name}
          </p>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-neutral-600">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              {overdue ? (
                <span className="rounded-full bg-[#FAF2C3] px-2 py-0.5 text-[11px] font-semibold text-[#1F261E]">
                  Belum dicek &gt; 7 hari
                </span>
              ) : (
                <span className="font-medium text-neutral-700">
                  Cek: {days === 0 ? 'Hari ini' : `${days} hari lalu`}
                </span>
              )}
              <span className="text-neutral-300">&bull;</span>
              <span>{blockNotesCount} Catatan</span>
            </div>

            <AnimatePresence>
              {isLoadingGeo && (
                <motion.span
                  key="geo-loading"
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
    </Reorder.Item>
  );
}
