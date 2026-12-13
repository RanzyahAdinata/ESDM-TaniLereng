import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CloudRain,
  Eye,
  Plus,
  Check,
  BookOpen,
  X,
  CheckCheck,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Lock,
  Send,
  ShieldAlert,
  Calendar,
  Waves,
  GitFork,
  Droplets,
  Trees,
  Mountain,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { DEFAULT_CHECKLIST_ITEMS } from '../services/localStore.js';
import { getActualCalendarInfo } from '../utils/calendarUtils.js';

const ITEM_HINTS = {
  saluran_air: 'Periksa apakah parit tergenang, tertutup lumpur, ranting, atau meluap ke lereng.',
  retakan_tanah: 'Amati tanah kebun, jalan setapak, atau dinding bangunan untuk rekahan baru.',
  rembesan_air: 'Cek munculnya mata air/rembesan baru di dinding tebing atau air yang mendadak keruh.',
  pohon_miring: 'Perhatikan apakah ada batang pohon, pagar, atau tiang yang condong dibanding pekan lalu.',
  lereng_atas: 'Amati bagian atas petak: apakah ada tanah amblas, amblesan jalan, atau guguran kerikil.',
};

const ITEM_ICONS = {
  saluran_air: Waves,
  retakan_tanah: GitFork,
  rembesan_air: Droplets,
  pohon_miring: Trees,
  lereng_atas: Mountain,
};

const CHECK_MODES = [
  { id: 'rutin', label: 'Rutin', icon: Calendar },
  { id: 'hujan_lebat', label: 'Habis Hujan', icon: CloudRain },
  { id: 'tanda_baru', label: 'Tanda Baru', icon: Eye },
];

const MODE_ITEM_CODES = {
  rutin: ['saluran_air', 'retakan_tanah', 'rembesan_air', 'pohon_miring', 'lereng_atas'],
  hujan_lebat: ['saluran_air', 'retakan_tanah', 'rembesan_air'],
  tanda_baru: ['retakan_tanah', 'pohon_miring', 'lereng_atas'],
};

const MODE_META = {
  rutin: {
    badge: 'Cek Rutin Mingguan (5 Poin)',
    desc: 'Pemeriksaan lengkap mingguan (5 menit) untuk menjaga kondisi drainase dan lereng.',
    bannerClass: 'border-[#DCE2D8] bg-[#F7F9F5] text-[#1F261E]',
  },
  hujan_lebat: {
    badge: 'Cek Cepat Pasca Hujan Lebat (3 Poin Prioritas)',
    desc: 'Fokus cepat (~2 menit) pada saluran air, retakan baru, dan rembesan air keruh setelah hujan deras.',
    bannerClass: 'border-sky-200 bg-sky-50/70 text-sky-950',
  },
  tanda_baru: {
    badge: 'Cek Cepat Tanda Pergerakan Baru (3 Poin Prioritas)',
    desc: 'Fokus cepat (~2 menit) pada retakan, pohon/tiang miring, dan perubahan lereng atas saat terlihat tanda mencurigakan.',
    bannerClass: 'border-amber-200 bg-[#FFFDF2] text-[#1F261E]',
  },
};

export default function CekLahanPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    blocks,
    checks,
    selectedBlock,
    selectedWeather,
    setSelectedBlockId,
    saveCheck,
  } = useWorkspace();

  const cal = useMemo(() => getActualCalendarInfo(), []);
  const initialWeek = Number(searchParams.get('week')) || cal.currentWeek;
  const initialMode = searchParams.get('mode') || 'rutin';

  const [selectedWeek, setSelectedWeek] = useState(
    initialWeek >= 1 && initialWeek <= 4 ? initialWeek : cal.currentWeek
  );
  const [checkMode, setCheckMode] = useState(
    ['rutin', 'hujan_lebat', 'tanda_baru'].includes(initialMode) ? initialMode : 'rutin'
  );
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const monthKey = cal.monthKey;
  const selectedWeekInfo = cal.weeks.find((w) => w.week === selectedWeek) || cal.weeks[0];

  const activeCheckRecord = useMemo(() => {
    return checks.find(
      (c) =>
        c.block_id === selectedBlock?.id &&
        c.check_type === checkMode &&
        c.month_key === monthKey &&
        c.week_number === selectedWeek
    );
  }, [checks, selectedBlock?.id, checkMode, selectedWeek, monthKey]);

  const isSubmitted = Boolean(activeCheckRecord?.submitted);
  const submittedTimeLabel = activeCheckRecord?.submitted_at
    ? new Date(activeCheckRecord.submitted_at).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    : '';

  const activeItems = useMemo(() => {
    const allowed = MODE_ITEM_CODES[checkMode] || MODE_ITEM_CODES.rutin;
    return DEFAULT_CHECKLIST_ITEMS.filter((it) => allowed.includes(it.kode));
  }, [checkMode]);

  const itemStates = useMemo(() => {
    const map = {};
    activeItems.forEach((it) => {
      const existing = activeCheckRecord?.items?.find((x) => x.kode === it.kode);
      map[it.kode] = existing?.status || 'belum_dicek';
    });
    return map;
  }, [activeCheckRecord, activeItems]);

  const checkedCount = Object.values(itemStates).filter((s) => s !== 'belum_dicek').length;
  const findingsCount = Object.values(itemStates).filter((s) => s === 'ada_temuan').length;
  const progressPct = Math.round((checkedCount / activeItems.length) * 100);
  const allChecked = checkedCount === activeItems.length;
  const currentModeMeta = MODE_META[checkMode] || MODE_META.rutin;

  // Only mark week completed (✓) AFTER user formally submits the checklist for this month
  const completedWeeks = useMemo(() => {
    const set = new Set();
    checks.forEach((c) => {
      if (
        c.block_id === selectedBlock?.id &&
        c.check_type === 'rutin' &&
        c.month_key === monthKey &&
        c.submitted === true
      ) {
        set.add(c.week_number);
      }
    });
    return set;
  }, [checks, selectedBlock?.id, monthKey]);

  async function saveItems(updatedItems, { submitted = false } = {}) {
    if (!selectedBlock || isSubmitted) return;
    await saveCheck({
      id: activeCheckRecord?.id,
      block_id: selectedBlock.id,
      check_type: checkMode,
      week_number: selectedWeek,
      month_key: monthKey,
      inspector: 'Koordinator',
      items: updatedItems,
      submitted,
      submitted_at: submitted ? new Date().toISOString() : null,
    });
  }

  async function handleConfirmSubmit() {
    if (!selectedBlock || isSubmitted || !allChecked) return;
    const today = new Date().toISOString().slice(0, 10);
    const finalItems = activeItems.map((it) => ({
      kode: it.kode,
      status: itemStates[it.kode],
      tanggal: activeCheckRecord?.items?.find((x) => x.kode === it.kode)?.tanggal || today,
    }));
    await saveItems(finalItems, { submitted: true });
    setConfirmSubmitOpen(false);
  }

  async function handleStatusChange(kode, newStatus) {
    if (isSubmitted) return;
    const today = new Date().toISOString().slice(0, 10);
    const updatedItems = activeItems.map((it) => ({
      kode: it.kode,
      status: it.kode === kode ? newStatus : itemStates[it.kode],
      tanggal:
        it.kode === kode
          ? newStatus !== 'belum_dicek'
            ? today
            : null
          : activeCheckRecord?.items?.find((x) => x.kode === it.kode)?.tanggal || null,
    }));
    await saveItems(updatedItems);
  }

  async function handleMarkAllClear() {
    if (isSubmitted) return;
    const today = new Date().toISOString().slice(0, 10);
    const updatedItems = activeItems.map((it) => ({
      kode: it.kode,
      status: itemStates[it.kode] === 'ada_temuan' ? 'ada_temuan' : 'tidak_ditemukan',
      tanggal: today,
    }));
    await saveItems(updatedItems);
  }

  async function handleResetAll() {
    if (isSubmitted) return;
    const updatedItems = activeItems.map((it) => ({
      kode: it.kode,
      status: 'belum_dicek',
      tanggal: null,
    }));
    await saveItems(updatedItems);
  }

  function goToAddNote(itemKode) {
    const tagMap = {
      saluran_air: 'Sumbatan parit',
      retakan_tanah: 'Retakan tanah',
      rembesan_air: 'Rembesan air',
      pohon_miring: 'Pohon miring',
      lereng_atas: 'Lainnya',
    };
    const tag = tagMap[itemKode] || 'Lainnya';
    navigate(`/catatan?block=${selectedBlock?.id || ''}&tag=${encodeURIComponent(tag)}`);
  }

  return (
    <AppShell>
      <PageTransition className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Unified Blok & Jenis Cek + Cuaca & Pedoman (2-col side-by-side on tablet md:) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:content-start xl:col-span-3">
            {/* Card 1: Blok, Mode Cek & Jadwal Pekanan */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border border-[#DCE2D8] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-extrabold text-[#1F261E]">Blok &amp; Jenis Cek</h2>
                <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-bold text-[#1F261E]">
                  {completedWeeks.size}/4 Pekan
                </span>
              </div>

              <label className="mt-3 block text-xs font-semibold text-neutral-500">
                Blok yang Diperiksa
              </label>
              <select
                value={selectedBlock?.id || ''}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className="mt-1.5 w-full cursor-pointer rounded-xl border border-[#D4DBD0] bg-[#FAFBF9] px-3.5 py-2.5 text-sm font-bold text-[#1F261E] transition-colors focus:border-[#4E6642] focus:bg-white focus:outline-none"
              >
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              {/* Animated 3-Tab Mode Selector */}
              <div className="mt-4">
                <span className="block text-xs font-semibold text-neutral-500">
                  Pilih Jenis Pemeriksaan
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-2xl bg-[#F2F5F0] p-1">
                  {CHECK_MODES.map((m) => {
                    const ModeIcon = m.icon;
                    const active = checkMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCheckMode(m.id)}
                        className={`relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-bold transition-colors ${
                          active ? 'text-white' : 'text-neutral-600 hover:text-[#1F261E]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="cek-mode-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-[#263024] shadow-xs"
                          />
                        )}
                        <ModeIcon className={`relative z-10 h-3.5 w-3.5 ${active ? 'text-[#F3DF7C]' : ''}`} />
                        <span className="relative z-10 leading-tight">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weekly Schedule Grid (highlighted when Rutin mode is active) */}
              <div className="mt-4 border-t border-[#ECEEE9] pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#1F261E]">{cal.monthYearLabel}</span>
                  <span className="text-[11px] text-neutral-500">{cal.todayFull}</span>
                </div>

                <div className="mt-2.5 grid grid-cols-4 gap-2">
                  {cal.weeks.map((w) => {
                    const isActive = checkMode === 'rutin' && selectedWeek === w.week;
                    const isDone = completedWeeks.has(w.week);
                    const isCurrent = w.week === cal.currentWeek;
                    return (
                      <motion.button
                        key={w.week}
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setCheckMode('rutin');
                          setSelectedWeek(w.week);
                        }}
                        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl py-2.5 text-xs font-bold transition-colors ${
                          isActive
                            ? 'bg-[#263024] text-white shadow-xs'
                            : isDone
                              ? 'border border-[#6B855D]/40 bg-[#EFF5EC] text-[#263024]'
                              : isCurrent
                                ? 'border-2 border-[#263024] bg-[#F3DF7C]/75 text-[#1F261E]'
                                : 'border border-dashed border-[#D8C563] bg-[#FDFBED] text-[#1F261E]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-0.5">
                          {isDone && <Check className="h-3 w-3" />}
                          <span>P{w.week}</span>
                        </span>
                        <span
                          className={`mt-0.5 text-[10.5px] font-medium ${
                            isActive ? 'text-[#F3DF7C]' : 'text-neutral-500'
                          }`}
                        >
                          {w.rangeCompact}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>

            {/* Card 2: Cuaca Blok & Pedoman Resmi Ringkas */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border border-[#DCE2D8] bg-white p-5 shadow-xs"
            >
              {selectedWeather?.data && (
                <div className="mb-4 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/80 to-white p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1F261E]">
                      <CloudRain className="h-3.5 w-3.5 text-sky-600" />
                      Curah Hujan 24 Jam
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 font-extrabold text-[#1F261E] shadow-2xs">
                      {selectedWeather.data.last24hMm} mm
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-neutral-600">
                    Prakiraan hari ini: <strong>{selectedWeather.data.todayMm} mm</strong> (
                    {selectedWeather.data.todayProbPct}%) &bull; Open-Meteo
                  </p>
                  {selectedWeather.data.heavyRainTrigger && checkMode !== 'hujan_lebat' && (
                    <button
                      type="button"
                      onClick={() => setCheckMode('hujan_lebat')}
                      className="mt-2.5 flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#F3DF7C] px-3 py-2 text-[11.5px] font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065]"
                    >
                      <span>Hujan &ge;20 mm &bull; Cek Habis Hujan</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-extrabold text-[#1F261E]">Pedoman Resmi</h2>
                <button
                  type="button"
                  onClick={() => setSourcesOpen(true)}
                  className="cursor-pointer rounded-full border border-[#DCE2D8] px-2.5 py-1 text-[11px] font-bold text-[#263024] transition-colors hover:bg-[#F3F5F1]"
                >
                  Lihat Sumber
                </button>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-neutral-600">
                <li className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#4E6642]" />
                  <span>PVMBG &amp; Kementerian Pertanian</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#E3C649]" />
                  <span>Buku Saku Tanggap BNPB</span>
                </li>
              </ul>
            </motion.div>
          </div>

          {/* Right Column: Visual Hero Header + Friendly 2-Choice Animated Checklist */}
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="overflow-hidden rounded-3xl border border-[#DCE2D8] bg-white shadow-xs">
              {/* Rich Botanical Hero Header with Integrated Live Progress */}
              <div className="bg-gradient-to-br from-[#263024] via-[#2E3C2B] to-[#3B4E37] px-5 py-5 text-white sm:px-7 sm:py-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3DF7C] px-3 py-0.5 text-[11px] font-extrabold text-[#1F261E]">
                        <Sparkles className="h-3 w-3" />
                        {checkMode === 'rutin'
                          ? `Cek Rutin • Pekan ${selectedWeek} (${selectedWeekInfo.rangeShort} ${cal.year})`
                          : checkMode === 'hujan_lebat'
                            ? `Cek Cepat: Habis Hujan Lebat`
                            : `Cek Cepat: Ada Tanda Baru`}
                      </span>
                      {isSubmitted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-300/30">
                          <Lock className="h-3 w-3" />
                          Sudah Disubmit
                        </span>
                      )}
                    </div>
                    <h1 className="mt-2.5 text-lg leading-snug font-extrabold text-white sm:text-xl">
                      {selectedBlock?.name || 'Blok Lahan'}
                    </h1>
                    <p className="mt-1 text-xs text-white/75 sm:text-[13px]">
                      {currentModeMeta.desc}
                    </p>
                  </div>

                  {!isSubmitted && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handleMarkAllClear}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/14 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/22"
                      >
                        <CheckCheck className="h-4 w-4 text-[#F3DF7C]" />
                        <span>Semua Tidak Ada Tanda</span>
                      </motion.button>
                      {checkedCount > 0 && (
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={handleResetAll}
                          title="Ulangi pemeriksaan"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white/85 transition-colors hover:bg-white/12 hover:text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Ulangi</span>
                        </motion.button>
                      )}
                    </div>
                  )}
                </div>

                {/* Live Animated Progress Bar inside Hero */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white/90">
                      Progres Pemeriksaan: {checkedCount}/{activeItems.length} Poin
                    </span>
                    <span className="text-[#F3DF7C]">
                      {findingsCount > 0
                        ? `${findingsCount} temuan dicatat`
                        : allChecked
                          ? 'Siap disubmit ✓'
                          : `${progressPct}%`}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                    <motion.div
                      initial={false}
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#F3DF7C] to-[#8FD17A]"
                    />
                  </div>
                </div>
              </div>

              {/* Checklist Content Body */}
              <div className="p-5 sm:p-7">
                {/* Submitted / Locked Banner */}
                {isSubmitted && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 flex items-start gap-2.5 rounded-2xl border border-[#CFE0C9] bg-[#F2F8F0] px-4 py-3 text-xs text-[#1F261E]"
                  >
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#4E6642]" />
                    <div>
                      <p className="font-bold">
                        Daftar Periksa Pekan {selectedWeek} ({cal.monthYearLabel}) Sudah Disubmit
                      </p>
                      <p className="mt-0.5 text-neutral-600">
                        Terkunci{submittedTimeLabel ? ` pada ${submittedTimeLabel}` : ''} dan tidak
                        dapat diubah lagi hingga berganti pekan berikutnya.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* Friendly 2-Choice Animated Checklist Items */}
                <div className="space-y-3">
                  {activeItems.map((item, idx) => {
                    const status = itemStates[item.kode];
                    const hasFinding = status === 'ada_temuan';
                    const isClear = status === 'tidak_ditemukan';
                    const ItemIcon = ITEM_ICONS[item.kode] || Mountain;

                    return (
                      <motion.div
                        key={`${checkMode}-${item.kode}`}
                        layout="position"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.25,
                          delay: idx * 0.04,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`relative overflow-hidden rounded-2xl border p-4 transition-colors sm:p-5 ${
                          hasFinding
                            ? 'border-amber-300 bg-[#FFFDF2] shadow-2xs'
                            : isClear
                              ? 'border-[#C8DCC0] bg-[#F5FAF3]'
                              : 'border-[#E5E8E2] bg-white hover:border-[#CFD8CA]'
                        }`}
                      >
                        {/* Subtle left state bar */}
                        <span
                          className={`absolute top-3 bottom-3 left-0 w-1 rounded-r-full transition-colors ${
                            hasFinding
                              ? 'bg-amber-400'
                              : isClear
                                ? 'bg-[#4E6642]'
                                : 'bg-transparent'
                          }`}
                        />

                        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
                          <div className="flex min-w-0 flex-1 items-start gap-3.5">
                            {/* Domain Icon Badge */}
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors ${
                                hasFinding
                                  ? 'bg-[#F3DF7C] text-[#1F261E]'
                                  : isClear
                                    ? 'bg-[#4E6642] text-white'
                                    : 'bg-[#F2F5F0] text-[#4E6642]'
                              }`}
                            >
                              {isClear ? (
                                <Check className="h-5 w-5" strokeWidth={2.6} />
                              ) : (
                                <ItemIcon className="h-5 w-5" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-extrabold tracking-wide text-[#6B855D] uppercase">
                                  Poin {idx + 1}
                                </span>
                                {!isClear && !hasFinding && (
                                  <span className="rounded-full bg-[#F3F5F1] px-2 py-0.5 text-[10px] font-semibold text-neutral-500">
                                    Belum diperiksa
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[15px] font-bold leading-snug text-[#1F261E]">
                                {item.judul}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                                {ITEM_HINTS[item.kode]}
                              </p>
                            </div>
                          </div>

                          {/* Crisp 2-Choice Tactile Buttons (color-cued + subtle elevation so unmistakably clickable) */}
                          <div className="flex shrink-0 flex-wrap items-center gap-2.5 pl-13 xl:pl-0">
                            <motion.button
                              type="button"
                              disabled={isSubmitted}
                              whileHover={isSubmitted ? undefined : { y: -1 }}
                              whileTap={isSubmitted ? undefined : { scale: 0.96, y: 0.5 }}
                              onClick={() =>
                                handleStatusChange(
                                  item.kode,
                                  isClear ? 'belum_dicek' : 'tidak_ditemukan'
                                )
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-all ${
                                isSubmitted ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                              } ${
                                isClear
                                  ? 'border-[#246622] bg-[#2E7D2B] text-white shadow-[0_4px_12px_-3px_rgba(46,125,43,0.5)]'
                                  : 'border-[#B6D3AE] bg-[#EFF7ED] text-[#1F4A1E] shadow-[0_2px_0_0_rgba(46,125,43,0.16)] hover:border-[#6B855D] hover:bg-[#E2F1DE]'
                              }`}
                            >
                              <CheckCircle2
                                className={`h-4 w-4 ${isClear ? 'text-[#D8F5D4]' : 'text-[#2E7D2B]'}`}
                              />
                              <span>Tidak Ada Tanda</span>
                            </motion.button>

                            <motion.button
                              type="button"
                              disabled={isSubmitted}
                              whileHover={isSubmitted ? undefined : { y: -1 }}
                              whileTap={isSubmitted ? undefined : { scale: 0.96, y: 0.5 }}
                              onClick={() =>
                                handleStatusChange(
                                  item.kode,
                                  hasFinding ? 'belum_dicek' : 'ada_temuan'
                                )
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition-all ${
                                isSubmitted ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                              } ${
                                hasFinding
                                  ? 'border-amber-500 bg-[#F3DF7C] text-[#1F261E] shadow-[0_4px_12px_-3px_rgba(202,138,4,0.45)]'
                                  : 'border-[#E6CC74] bg-[#FFF9E6] text-[#6B4E00] shadow-[0_2px_0_0_rgba(180,130,0,0.18)] hover:border-amber-400 hover:bg-[#FDF0C4]'
                              }`}
                            >
                              <AlertCircle
                                className={`h-4 w-4 ${hasFinding ? 'text-[#1F261E]' : 'text-amber-600'}`}
                              />
                              <span>Ada Temuan</span>
                            </motion.button>
                          </div>
                        </div>

                        {/* Smooth Inline Action Prompt when "Ada Temuan" is selected */}
                        <AnimatePresence initial={false}>
                          {hasFinding && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs">
                                <span className="font-medium text-amber-950">
                                  Dokumentasikan foto &amp; detail temuan agar masuk ke saran mitigasi.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => goToAddNote(item.kode)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#263024] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1B231A]"
                                >
                                  <Plus className="h-3.5 w-3.5 text-[#F3DF7C]" />
                                  <span>Catat Temuan</span>
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Submit Bar (when not yet submitted) OR Post-Submit Next Actions */}
                {!isSubmitted ? (
                  <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#DCE2D8] bg-[#F7F9F5] p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-bold text-[#1F261E]">
                        {allChecked
                          ? 'Semua poin sudah diperiksa — siap disubmit!'
                          : `Lengkapi pemeriksaan (${checkedCount}/${activeItems.length} poin) sebelum submit.`}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-600">
                        Setelah disubmit, jadwal <strong>Pekan {selectedWeek}</strong> akan ditandai
                        centang (&checkmark;) dan terkunci hingga berganti pekan.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!allChecked}
                      onClick={() => setConfirmSubmitOpen(true)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#6B855D] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#5A724E] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500"
                  >
                    <Send className="h-4 w-4" />
                    <span>Submit Daftar Periksa</span>
                  </button>
                </div>
              ) : (
                <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#CFE0C9] bg-[#F2F8F0] p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-bold text-[#1F261E]">
                      Pemeriksaan Pekan {selectedWeek} telah disubmit &amp; ditandai selesai!
                    </p>
                    <p className="text-xs text-neutral-600">
                      {findingsCount > 0
                        ? `Ada ${findingsCount} temuan — dokumentasikan foto di Catatan lalu bagikan Ringkasan ke WhatsApp.`
                        : 'Anda dapat langsung melihat atau membagikan Ringkasan Fakta ke penyuluh/desa.'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {findingsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => navigate(`/catatan?block=${selectedBlock?.id || ''}`)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F3DF7C] px-4 py-2.5 text-xs font-bold text-[#1F261E] hover:bg-[#E7D065]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Buka Catatan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('/ringkasan')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#263024] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B231A]"
                    >
                      <span>Lihat Ringkasan</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#F3DF7C]" />
                    </button>
                  </div>
                </div>
              )}

                <p className="mt-4 text-xs text-neutral-500">
                  Catatan pemeriksaan pengguna, belum diverifikasi, bukan status resmi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </PageTransition>

      {/* Submit Confirmation Alert Modal */}
      <AnimatePresence>
        {confirmSubmitOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmSubmitOpen(false)}
            className="fixed inset-0 z-[1250] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1F261E]">
                    Submit &amp; Kunci Daftar Periksa?
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                    Setelah disubmit, isi pemeriksaan untuk{' '}
                    <strong className="text-[#1F261E]">
                      Pekan {selectedWeek} ({cal.monthYearLabel})
                    </strong>{' '}
                    pada blok ini <strong>tidak dapat diubah lagi</strong> hingga berganti pekan
                    berikutnya.
                  </p>
                  <p className="mt-2 rounded-xl bg-[#F8F9F7] px-3 py-2 text-xs text-neutral-600">
                    Hasil saat ini: <strong>{checkedCount}/{activeItems.length} poin</strong>
                    {findingsCount > 0
                      ? ` (${findingsCount} poin ada temuan)`
                      : ' (tidak ditemukan tanda)'}
                    .
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="cursor-pointer rounded-xl border border-neutral-300 bg-white py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
                >
                  Periksa Lagi
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  className="cursor-pointer rounded-xl bg-[#6B855D] py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#5A724E]"
                >
                  Ya, Submit Sekarang
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Official Sources Modal */}
      <AnimatePresence>
        {sourcesOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSourcesOpen(false)}
            className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-[#E5E7E3] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-[#1F261E]">
                  <BookOpen className="h-5 w-5" />
                  <h3>Sumber Pedoman Daftar Periksa</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSourcesOpen(false)}
                  className="cursor-pointer rounded-lg p-1 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-neutral-600">
                <li>
                  <strong>1. PVMBG — Badan Geologi, Kementerian ESDM:</strong> Pengenalan Gerakan
                  Tanah &amp; Tanda-tanda Awal Lereng (retakan tanah, tiang/pohon miring, perubahan
                  lereng atas).
                </li>
                <li>
                  <strong>2. BNPB:</strong> Buku Saku Tanggap Tangkas Tangguh Menghadapi Bencana
                  (pemantauan rembesan air keruh dan rekahan permukaan tanah pasca hujan lebat).
                </li>
                <li>
                  <strong>3. Kementerian Pertanian:</strong> Pedoman Konservasi Tanah dan Air pada
                  Lahan Pertanian Berlereng (pemeliharaan saluran drainase dan parit terasering).
                </li>
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
