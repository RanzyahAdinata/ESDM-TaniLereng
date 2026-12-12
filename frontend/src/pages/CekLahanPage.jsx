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
  CircleDashed,
  CheckCircle2,
  AlertCircle,
  Lock,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import SlopeTerrain3D from '../components/SlopeTerrain3D.jsx';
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
    farmCard,
    blocks,
    checks,
    selectedBlock,
    selectedZone,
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
          {/* Left Column: Blok & Jadwal Rutin, Pemeriksaan Tambahan, Pedoman Resmi */}
          <div className="space-y-4 lg:col-span-4 xl:col-span-3">
            {/* Blok & Jadwal Rutin */}
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-extrabold text-[#1F261E]">Blok &amp; Jadwal</h2>
                <span className="rounded-full bg-[#F3F5F1] px-2.5 py-0.5 text-xs font-bold text-[#263024]">
                  {checkMode === 'rutin' ? 'Rutin' : 'Tambahan'}
                </span>
              </div>

              <label className="mt-3 block text-xs font-semibold text-neutral-500">
                Pilih Blok yang Diperiksa
              </label>
              <select
                value={selectedBlock?.id || ''}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1F261E] focus:border-[#263024] focus:outline-none"
              >
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <div className="mt-4 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-[#1F261E]">{cal.monthYearLabel}</span>
                  <span className="block text-xs text-neutral-500">{cal.todayFull}</span>
                </div>
                <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-xs font-bold text-[#1F261E]">
                  {completedWeeks.size}/4 Selesai
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {cal.weeks.map((w) => {
                  const isActive = checkMode === 'rutin' && selectedWeek === w.week;
                  const isDone = completedWeeks.has(w.week);
                  const isCurrent = w.week === cal.currentWeek;
                  return (
                    <button
                      key={w.week}
                      type="button"
                      onClick={() => {
                        setCheckMode('rutin');
                        setSelectedWeek(w.week);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl py-2.5 text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-[#263024] text-white shadow-xs'
                          : isDone
                            ? 'border border-[#263024]/30 bg-[#F3F5F1] text-[#1F261E]'
                            : isCurrent
                              ? 'border-2 border-[#263024] bg-[#F3DF7C]/70 text-[#1F261E]'
                              : 'border border-dashed border-[#D8C563] bg-[#FDFBED] text-[#1F261E]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {isDone && <Check className="h-3 w-3" />}
                        <span>P{w.week}</span>
                      </span>
                      <span
                        className={`mt-0.5 text-[11px] font-medium ${
                          isActive ? 'text-[#F3DF7C]' : 'text-neutral-500'
                        }`}
                      >
                        {w.rangeCompact}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pemeriksaan Tambahan */}
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <h2 className="text-[15px] font-extrabold text-[#1F261E]">Pemeriksaan Tambahan</h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                Gunakan saat hujan lebat atau terlihat perubahan baru di lereng.
              </p>

              {selectedWeather?.data && (
                <div className="mt-3 rounded-2xl border border-sky-200/80 bg-sky-50/60 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#1F261E]">
                    <span>Curah Hujan 24 Jam</span>
                    <span>{selectedWeather.data.last24hMm} mm</span>
                  </div>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    Hari ini: {selectedWeather.data.todayMm} mm ({selectedWeather.data.todayProbPct}
                    %) &bull; Open-Meteo
                  </p>
                  {selectedWeather.data.heavyRainTrigger && (
                    <p className="mt-2 rounded-lg bg-[#FAF2C3] px-2.5 py-1.5 text-xs font-semibold text-[#1F261E]">
                      Hujan lebat (&ge;20 mm) tercatat. Disarankan cek &ldquo;Habis hujan lebat&rdquo;.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3.5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setCheckMode('hujan_lebat')}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-colors ${
                    checkMode === 'hujan_lebat'
                      ? 'bg-[#263024] text-[#F3DF7C] ring-2 ring-[#F3DF7C]'
                      : 'bg-[#263024] text-white hover:bg-[#1B231A]'
                  }`}
                >
                  <CloudRain className="h-4 w-4" />
                  <span>Habis hujan lebat</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCheckMode('tanda_baru')}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition-colors ${
                    checkMode === 'tanda_baru'
                      ? 'border-[#1F261E] bg-[#F3DF7C] text-[#1F261E]'
                      : 'border-[#D9DDD7] bg-white text-[#1F261E] hover:bg-[#F3F5F1]'
                  }`}
                >
                  <Eye className="h-4 w-4" />
                  <span>Ada tanda baru</span>
                </button>
              </div>
            </div>

            {/* Pedoman Resmi */}
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-extrabold text-[#1F261E]">Pedoman Resmi</h2>
                <button
                  type="button"
                  onClick={() => setSourcesOpen(true)}
                  className="cursor-pointer rounded-full border border-[#E5E7E3] px-3 py-1 text-xs font-semibold text-[#263024] hover:bg-[#F3F5F1]"
                >
                  Sumber
                </button>
              </div>
              <ul className="mt-3 space-y-2 text-xs font-medium text-neutral-700">
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#263024]" />
                  <span>PVMBG &amp; Kementerian Pertanian</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F3DF7C] ring-1 ring-[#263024]/30" />
                  <span>Buku Saku Tanggap BNPB</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Interactive 3D Satellite Terrain + Guided Checklist */}
          <div className="lg:col-span-8 xl:col-span-9">
            <SlopeTerrain3D
              block={selectedBlock}
              zoneEntry={selectedZone}
              farmCard={farmCard}
            />

            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs sm:p-7">
              {/* Top Header + Quick Actions */}
              <div className="flex flex-col justify-between gap-4 border-b border-[#ECEEE9] pb-5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F3F5F1] px-3 py-1 text-xs font-bold text-[#263024]">
                      {checkMode === 'rutin'
                        ? `Rutin Pekan ${selectedWeek} (${selectedWeekInfo.rangeShort} ${cal.year})`
                        : checkMode === 'hujan_lebat'
                          ? `Tambahan: Habis Hujan Lebat (${cal.todayFull})`
                          : `Tambahan: Ada Tanda Baru (${cal.todayFull})`}
                    </span>
                  </div>
                  <h1 className="mt-2 text-lg font-extrabold text-[#1F261E] sm:text-xl">
                    Daftar Periksa {selectedBlock?.name || 'Blok Lahan'}
                  </h1>
                  <p className="mt-0.5 text-xs text-neutral-600 sm:text-sm">
                    Ketuk kondisi setiap poin di bawah ini — semua perubahan tersimpan otomatis
                    meski tanpa sinyal.
                  </p>
                </div>

                {!isSubmitted && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleMarkAllClear}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F3F5F1] px-3.5 py-2.5 text-xs font-bold text-[#263024] transition-colors hover:bg-[#E4EAE0]"
                    >
                      <CheckCheck className="h-4 w-4 text-[#6B855D]" />
                      <span>Tandai Semua Tidak Ada Tanda</span>
                    </button>
                    {checkedCount > 0 && (
                      <button
                        type="button"
                        onClick={handleResetAll}
                        title="Ulangi pemeriksaan"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#E2E5DF] px-3 py-2.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Ulangi</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Submitted / Locked Banner */}
              {isSubmitted && (
                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#CFE0C9] bg-[#F2F8F0] px-4 py-3 text-xs text-[#1F261E]">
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
                </div>
              )}

              {/* Mode Context Banner (makes Rutin vs Tambahan purpose crystal clear) */}
              <div
                className={`mt-4 flex flex-col justify-between gap-2 rounded-2xl border px-4 py-3 text-xs sm:flex-row sm:items-center ${currentModeMeta.bannerClass}`}
              >
                <div>
                  <p className="font-bold">{currentModeMeta.badge}</p>
                  <p className="mt-0.5 opacity-90">{currentModeMeta.desc}</p>
                </div>
                {checkMode !== 'rutin' && (
                  <button
                    type="button"
                    onClick={() => setCheckMode('rutin')}
                    className="shrink-0 cursor-pointer rounded-full border border-[#263024]/25 bg-white px-3 py-1.5 text-xs font-bold text-[#1F261E] hover:bg-[#F3F5F1]"
                  >
                    Kembali ke Cek Rutin (5 Poin)
                  </button>
                )}
              </div>

              {/* Animated Progress Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#1F261E]">
                    Progres Pemeriksaan: {checkedCount}/{activeItems.length} Poin
                  </span>
                  <span className="text-neutral-600">
                    {findingsCount > 0
                      ? `${findingsCount} temuan perlu dicatat`
                      : allChecked
                        ? 'Semua poin sudah diperiksa'
                        : `${progressPct}%`}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ECEEE9]">
                  <motion.div
                    initial={false}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-[#6B855D]"
                  />
                </div>
              </div>

              {/* Dynamic Checklist Items (5 for Rutin, 3 priority for Tambahan) */}
              <div className="mt-5 space-y-3">
                {activeItems.map((item, idx) => {
                  const status = itemStates[item.kode];
                  const hasFinding = status === 'ada_temuan';
                  const isClear = status === 'tidak_ditemukan';

                  return (
                    <div
                      key={item.kode}
                      className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-all sm:p-5 xl:flex-row xl:items-center ${
                        hasFinding
                          ? 'border-[#D8C563] bg-[#FFFDF2] shadow-2xs'
                          : isClear
                            ? 'border-[#DDE4D9] bg-[#F8FAF6]'
                            : 'border-[#E5E7E3] bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                              hasFinding
                                ? 'bg-[#F3DF7C] text-[#1F261E]'
                                : isClear
                                  ? 'bg-[#263024] text-white'
                                  : 'bg-[#ECEEE9] text-neutral-600'
                            }`}
                          >
                            {isClear ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                          </span>
                          <div>
                            <p className="text-[15px] font-bold leading-snug text-[#1F261E]">
                              {item.judul}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">
                              {ITEM_HINTS[item.kode]}
                            </p>
                            <span className="mt-1 inline-block text-[11px] font-semibold text-neutral-400">
                              Pedoman: {item.sumber}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 3 Neutral Status Buttons with Icons */}
                      <div className="flex flex-wrap items-center gap-2 pl-8 xl:pl-0">
                        <div
                          className={`inline-flex rounded-xl border border-[#DCE0D9] bg-white p-1 ${
                            isSubmitted ? 'opacity-70' : ''
                          }`}
                        >
                          <button
                            type="button"
                            disabled={isSubmitted}
                            onClick={() => handleStatusChange(item.kode, 'belum_dicek')}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              isSubmitted ? 'cursor-not-allowed' : 'cursor-pointer'
                            } ${
                              status === 'belum_dicek'
                                ? 'bg-[#ECEEE9] text-[#1F261E]'
                                : 'text-neutral-500 hover:text-[#1F261E]'
                            }`}
                          >
                            <CircleDashed className="h-3.5 w-3.5" />
                            <span>Belum dicek</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSubmitted}
                            onClick={() => handleStatusChange(item.kode, 'tidak_ditemukan')}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              isSubmitted ? 'cursor-not-allowed' : 'cursor-pointer'
                            } ${
                              isClear
                                ? 'bg-[#263024] text-white'
                                : 'text-neutral-600 hover:text-[#1F261E]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Tidak ditemukan</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSubmitted}
                            onClick={() => handleStatusChange(item.kode, 'ada_temuan')}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                              isSubmitted ? 'cursor-not-allowed' : 'cursor-pointer'
                            } ${
                              hasFinding
                                ? 'bg-[#F3DF7C] text-[#1F261E] ring-1 ring-[#263024]/25'
                                : 'text-neutral-600 hover:text-[#1F261E]'
                            }`}
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>Ada temuan</span>
                          </button>
                        </div>

                        {hasFinding && (
                          <button
                            type="button"
                            onClick={() => goToAddNote(item.kode)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#263024] px-3.5 py-2.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#1B231A]"
                          >
                            <Plus className="h-3.5 w-3.5 text-[#F3DF7C]" />
                            <span>Catat Temuan</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Submit Bar (when not yet submitted) OR Post-Submit Next Actions */}
              {!isSubmitted ? (
                <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#DCE2D8] bg-[#F7F9F5] p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-bold text-[#1F261E]">
                      {allChecked
                        ? 'Semua poin sudah diisi — siap disubmit!'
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
