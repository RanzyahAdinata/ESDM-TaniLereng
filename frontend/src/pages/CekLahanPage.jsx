import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CloudRain, Eye, Plus, Check, BookOpen, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { DEFAULT_CHECKLIST_ITEMS } from '../services/localStore.js';
import { getActualCalendarInfo } from '../utils/calendarUtils.js';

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

  const monthKey = cal.monthKey;
  const selectedWeekInfo = cal.weeks.find((w) => w.week === selectedWeek) || cal.weeks[0];

  // Find existing check record for this block + mode + week
  const activeCheckRecord = useMemo(() => {
    return checks.find(
      (c) =>
        c.block_id === selectedBlock?.id &&
        c.check_type === checkMode &&
        (checkMode !== 'rutin' || (c.week_number === selectedWeek && c.month_key === monthKey))
    );
  }, [checks, selectedBlock?.id, checkMode, selectedWeek, monthKey]);

  const itemStates = useMemo(() => {
    const map = {};
    DEFAULT_CHECKLIST_ITEMS.forEach((it) => {
      const existing = activeCheckRecord?.items?.find((x) => x.kode === it.kode);
      map[it.kode] = existing?.status || 'belum_dicek';
    });
    return map;
  }, [activeCheckRecord]);

  const checkedCount = Object.values(itemStates).filter((s) => s !== 'belum_dicek').length;

  const completedWeeks = useMemo(() => {
    const set = new Set();
    checks.forEach((c) => {
      if (c.block_id === selectedBlock?.id && c.check_type === 'rutin' && c.month_key === monthKey) {
        set.add(c.week_number);
      }
    });
    return set;
  }, [checks, selectedBlock?.id, monthKey]);

  async function handleStatusChange(kode, newStatus) {
    if (!selectedBlock) return;
    const today = new Date().toISOString().slice(0, 10);
    const updatedItems = DEFAULT_CHECKLIST_ITEMS.map((it) => ({
      kode: it.kode,
      status: it.kode === kode ? newStatus : itemStates[it.kode],
      tanggal: it.kode === kode && newStatus !== 'belum_dicek' ? today : null,
    }));

    await saveCheck({
      id: activeCheckRecord?.id,
      block_id: selectedBlock.id,
      check_type: checkMode,
      week_number: selectedWeek,
      month_key: monthKey,
      inspector: 'Koordinator',
      items: updatedItems,
    });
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
                <h2 className="text-sm font-bold text-[#1F261E]">Blok &amp; Jadwal Rutin</h2>
                <span className="rounded-full border border-[#E5E7E3] px-2.5 py-0.5 text-[11px] text-neutral-500">
                  {checkMode === 'rutin' ? 'Mingguan' : 'Tambahan'}
                </span>
              </div>

              <select
                value={selectedBlock?.id || ''}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className="mt-3 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#1F261E] focus:border-[#263024] focus:outline-none"
              >
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <div className="mt-4 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-[#1F261E]">{cal.monthYearLabel}</span>
                  <span className="block text-[11px] text-neutral-500">{cal.todayFull}</span>
                </div>
                <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-bold text-[#1F261E]">
                  {completedWeeks.size}/4 Selesai
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2">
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
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl py-2 text-xs font-bold transition-all ${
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
                        className={`mt-0.5 text-[10px] font-medium ${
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
              <h2 className="text-sm font-bold text-[#1F261E]">Pemeriksaan Tambahan</h2>
              <p className="mt-1 text-xs text-neutral-500">
                Aktifkan pemeriksaan di luar jadwal rutin bila diperlukan.
              </p>

              {selectedWeather?.data && (
                <div className="mt-3 rounded-2xl border border-sky-200/80 bg-sky-50/60 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-[#1F261E]">
                    <span>Curah Hujan 24 Jam</span>
                    <span>{selectedWeather.data.last24hMm} mm</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-neutral-600">
                    Hari ini: {selectedWeather.data.todayMm} mm ({selectedWeather.data.todayProbPct}
                    %) &bull; Sumber: Open-Meteo
                  </p>
                  {selectedWeather.data.heavyRainTrigger && (
                    <p className="mt-1.5 rounded-lg bg-[#FAF2C3] px-2.5 py-1 text-[11px] font-semibold text-[#1F261E]">
                      Hujan lebat tercatat (&ge;20 mm). Disarankan cek &ldquo;Habis hujan lebat&rdquo;.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-3.5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setCheckMode('hujan_lebat')}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full py-3 text-xs font-bold transition-colors ${
                    checkMode === 'hujan_lebat'
                      ? 'bg-[#263024] text-[#F3DF7C]'
                      : 'bg-[#263024] text-white hover:bg-[#1B231A]'
                  }`}
                >
                  <CloudRain className="h-4 w-4" />
                  <span>Habis hujan lebat</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCheckMode('tanda_baru')}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border py-3 text-xs font-bold transition-colors ${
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
                <h2 className="text-sm font-bold text-[#1F261E]">Pedoman Resmi</h2>
                <button
                  type="button"
                  onClick={() => setSourcesOpen(true)}
                  className="cursor-pointer rounded-full border border-[#E5E7E3] px-3 py-1 text-[11px] font-semibold text-[#263024] hover:bg-[#F3F5F1]"
                >
                  Sumber Pedoman
                </button>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-neutral-600">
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

          {/* Right Column: Daftar Periksa (matches TaniLereng — Cek Lahan.png) */}
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="rounded-3xl border border-[#E5E7E3] bg-white p-5 shadow-2xs sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-bold text-[#1F261E] sm:text-xl">
                    Daftar Periksa {selectedBlock?.name?.split('(')[0]?.trim() || 'Blok'}
                  </h1>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {checkMode === 'rutin'
                      ? `Pemeriksaan Rutin Pekan ${selectedWeek} (${selectedWeekInfo.rangeShort} ${cal.year}) — tersimpan otomatis secara luring`
                      : checkMode === 'hujan_lebat'
                        ? `Mode Pemeriksaan Tambahan: Habis hujan lebat (${cal.todayFull})`
                        : `Mode Pemeriksaan Tambahan: Ada tanda baru (${cal.todayFull})`}
                  </p>
                </div>
                <span className="rounded-full border border-[#E5E7E3] bg-[#F8F9F7] px-3.5 py-1.5 text-xs font-bold text-[#1F261E]">
                  {checkedCount}/{DEFAULT_CHECKLIST_ITEMS.length} Diperiksa
                </span>
              </div>

              <div className="mt-6 space-y-3.5">
                {DEFAULT_CHECKLIST_ITEMS.map((item, idx) => {
                  const status = itemStates[item.kode];
                  const hasFinding = status === 'ada_temuan';

                  return (
                    <div
                      key={item.kode}
                      className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors sm:p-5 xl:flex-row xl:items-center ${
                        hasFinding
                          ? 'border-dashed border-[#D8C563] bg-[#FFFDF4]'
                          : 'border-[#E5E7E3] bg-[#FBFBF9]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[15px] font-bold text-[#1F261E] sm:text-base">
                          {idx + 1}. {item.judul}
                        </p>
                        <p className="mt-0.5 text-xs font-medium text-neutral-600">{item.sumber}</p>
                      </div>

                      {/* 3 Neutral Status Buttons (NO green/red risk colors!) */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-full border border-[#E2E5DF] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => handleStatusChange(item.kode, 'belum_dicek')}
                            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                              status === 'belum_dicek'
                                ? 'bg-[#ECEEE9] text-[#1F261E]'
                                : 'text-neutral-500 hover:text-[#1F261E]'
                            }`}
                          >
                            Belum dicek
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(item.kode, 'tidak_ditemukan')}
                            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                              status === 'tidak_ditemukan'
                                ? 'bg-[#263024] text-white'
                                : 'text-neutral-600 hover:text-[#1F261E]'
                            }`}
                          >
                            Tidak ditemukan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(item.kode, 'ada_temuan')}
                            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                              status === 'ada_temuan'
                                ? 'bg-[#F3DF7C] text-[#1F261E] ring-1 ring-[#263024]/25'
                                : 'text-neutral-600 hover:text-[#1F261E]'
                            }`}
                          >
                            Ada temuan
                          </button>
                        </div>

                        {hasFinding && (
                          <button
                            type="button"
                            onClick={() => goToAddNote(item.kode)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#263024] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1B231A]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Catat Temuan
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 text-xs text-neutral-500">
                Catatan pemeriksaan pengguna — belum diverifikasi, bukan status resmi PVMBG.
              </p>
            </div>
          </div>
        </div>
      </PageTransition>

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
              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-neutral-600">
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
