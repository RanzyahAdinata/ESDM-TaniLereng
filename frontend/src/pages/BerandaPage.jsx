import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Check,
  CloudRain,
  Eye,
  Edit3,
  ExternalLink,
  X,
  Loader2,
  MapPin,
  ArrowRightLeft,
} from 'lucide-react';
import AppShell from '../components/AppShell.jsx';
import PageTransition from '../components/PageTransition.jsx';
import SlopeMap from '../components/SlopeMap.jsx';
import MagmaStatusCards, { extractZoneLabel } from '../components/MagmaStatusCards.jsx';
import FarmCardModal from '../components/FarmCardModal.jsx';
import LocationSwitcherModal from '../components/LocationSwitcherModal.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { fetchMagmaReportDetail } from '../services/api.js';

function daysSince(isoDate) {
  if (!isoDate) return null;
  const diffMs = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export default function BerandaPage() {
  const navigate = useNavigate();
  const {
    farmCard,
    blocks,
    checks,
    notes,
    selectedBlockId,
    selectedBlock,
    selectedZone,
    zoneByBlock,
    reports,
    reportsMeta,
    magmaLoading,
    setSelectedBlockId,
    saveFarmCard,
    loadZoneForBlock,
    loadMagmaReports,
    relocateArea,
  } = useWorkspace();

  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState(null);
  const [reportDetailLoading, setReportDetailLoading] = useState(false);

  // Weekly progress for selected block in current month
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const selectedBlockChecks = useMemo(
    () =>
      checks.filter(
        (c) => c.block_id === selectedBlock?.id && c.month_key === currentMonthKey
      ),
    [checks, selectedBlock?.id, currentMonthKey]
  );

  const completedWeeks = useMemo(() => {
    const set = new Set();
    selectedBlockChecks.forEach((c) => {
      if (c.check_type === 'rutin') set.add(c.week_number);
    });
    return set;
  }, [selectedBlockChecks]);

  const selectedFieldSummary = useMemo(() => {
    const latestCheck = checks.find((c) => c.block_id === selectedBlock?.id);
    const items = latestCheck?.items || [];
    const checkedPoints = items.filter((i) => i.status !== 'belum_dicek').length;
    const findingsCount = items.filter((i) => i.status === 'ada_temuan').length;
    return { checkedPoints, findingsCount };
  }, [checks, selectedBlock?.id]);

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

  const displayedReports = reports.slice(0, 3);

  return (
    <AppShell fullBleed>
      <PageTransition className="flex flex-col lg:h-[calc(100vh-64px)] lg:flex-row">
        {/* Left Sidebar: Daftar Lahan / Blok + Laporan Sekitar + Kontak Setempat */}
        <aside className="flex w-full flex-col justify-between border-b border-[#E5E7E3] bg-white p-4 sm:p-5 lg:w-[320px] lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0 xl:w-[340px]">
          <div className="space-y-4">
            {/* Wilayah Aktif + Tombol Pindah Wilayah */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-neutral-500">Wilayah Lahan Aktif</p>
                <p className="flex items-center gap-1 truncate text-sm font-bold text-[#1F261E]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2E7D2B]" />
                  <span className="truncate">
                    {farmCard.district_name || farmCard.city_name || 'Pilih Wilayah'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#263024] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B231A]"
              >
                <ArrowRightLeft className="h-3 w-3" />
                Pindah
              </button>
            </div>

            {/* Daftar Lahan / Blok */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1F261E]">
                  Daftar Lahan / Blok ({blocks.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/peta')}
                  className="cursor-pointer text-xs font-semibold text-[#263024] underline-offset-2 hover:underline"
                >
                  Atur Blok
                </button>
              </div>

              <div className="space-y-2.5">
                {blocks.map((block) => {
                  const isSelected = block.id === selectedBlock?.id;
                  const blockNotesCount = notes.filter((n) => n.block_id === block.id).length;
                  const lastCheck = checks.find((c) => c.block_id === block.id);
                  const days = daysSince(lastCheck?.checked_at);
                  const overdue = days === null || days > 7;
                  const zLabel = extractZoneLabel(zoneByBlock[block.id]);

                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() => setSelectedBlockId(block.id)}
                      className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                        isSelected
                          ? 'border-[#1F261E] bg-white shadow-xs ring-1 ring-[#1F261E]'
                          : 'border-[#E5E7E3] bg-white hover:border-neutral-400'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block truncate text-xs font-bold text-[#1F261E] sm:text-sm">
                            {block.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-neutral-500">
                            {block.land_type || 'Pertanian Lereng'}
                          </span>
                        </div>
                        {zLabel && (
                          <span className="shrink-0 rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-bold text-[#1F261E] uppercase">
                            {zLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
                        {overdue ? (
                          <span className="rounded-full bg-[#FAF2C3] px-2 py-0.5 font-semibold text-[#1F261E]">
                            Belum dicek &gt; 7 hari
                          </span>
                        ) : (
                          <span>Cek rutin: {days === 0 ? 'hari ini' : `${days} hari lalu`}</span>
                        )}
                        <span className="text-neutral-300">|</span>
                        <span>{blockNotesCount} Catatan</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Laporan Sekitar Pill */}
            <div className="flex items-center justify-between rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] px-4 py-3">
              <span className="text-xs font-semibold text-neutral-700">Laporan PVMBG</span>
              <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-bold text-[#1F261E]">
                {magmaLoading ? 'Memuat...' : `${reports.length} Kejadian`}
              </span>
            </div>

            {/* Kontak Setempat (Kartu Kebun) */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#1F261E] sm:text-sm">Kontak Setempat</h3>
                <button
                  type="button"
                  onClick={() => setCardModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#263024] hover:bg-[#F3F5F1]"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
              </div>

              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">BPBD</dt>
                  <dd className="font-semibold text-[#1F261E]">{farmCard.bpbd_contact || '-'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">PPL</dt>
                  <dd className="font-semibold text-[#1F261E]">{farmCard.ppl_contact || '-'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-neutral-500">Titik Kumpul</dt>
                  <dd className="font-semibold text-[#1F261E]">
                    {farmCard.assembly_point || '-'}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 border-t border-[#ECEEE9] pt-2 text-[11px] text-neutral-400">
                Diisi oleh pengelola setempat
              </p>
            </div>
          </div>

          {/* Mandatory Attribution at Sidebar Bottom */}
          <p className="mt-5 hidden text-[11px] leading-relaxed text-neutral-400 lg:block">
            MAGMA Indonesia, PVMBG | Bukan kanal peringatan resmi PVMBG
          </p>
        </aside>

        {/* Right Interactive Map Canvas + Floating Overlays */}
        <section className="relative flex-1 bg-[#E7ECE5]">
          {/* Map Container */}
          <div className="relative isolate h-[420px] w-full sm:h-[500px] lg:h-full">
            <SlopeMap
              blocks={blocks}
              selectedBlockId={selectedBlock?.id}
              onSelectBlock={setSelectedBlockId}
              controlsPositionClass="right-4 bottom-4 lg:bottom-[238px]"
            />

            {/* Floating Top-Right: Info Geologis Resmi + Fakta Blok (Desktop) */}
            <div className="pointer-events-auto absolute top-4 right-4 z-20 hidden w-[310px] lg:block">
              <MagmaStatusCards
                zoneEntry={selectedZone}
                block={selectedBlock}
                fieldSummary={selectedFieldSummary}
                onRefresh={() => selectedBlock && loadZoneForBlock(selectedBlock)}
              />
            </div>

            {/* Floating Bottom-Left: Laporan PVMBG Terbaru (Desktop) */}
            <div className="pointer-events-auto absolute right-[340px] bottom-4 left-4 z-20 hidden max-w-2xl rounded-2xl border border-[#E5E7E3] bg-white/95 p-4 shadow-md backdrop-blur-sm lg:block">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#1F261E] sm:text-sm">
                  Laporan PVMBG Terbaru ({farmCard.city_name || 'Indonesia'})
                </h3>
                <button
                  type="button"
                  onClick={loadMagmaReports}
                  className="cursor-pointer text-[11px] font-semibold text-neutral-500 hover:text-[#1F261E]"
                >
                  MAGMA Indonesia
                </button>
              </div>

              <div className="mt-2.5 divide-y divide-[#ECEEE9]">
                {magmaLoading && displayedReports.length === 0 ? (
                  <p className="py-2 text-xs text-neutral-500">Memuat laporan resmi PVMBG...</p>
                ) : displayedReports.length === 0 ? (
                  <p className="py-2 text-xs text-neutral-500">
                    Belum ada laporan terbaru termuat. Tekan &ldquo;MAGMA Indonesia&rdquo; untuk
                    memuat ulang saat daring.
                  </p>
                ) : (
                  displayedReports.slice(0, 2).map((rep, idx) => (
                    <div
                      key={rep.id || idx}
                      className="flex items-center justify-between gap-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#1F261E]">
                          {rep.title || rep.judul || rep.location || 'Laporan Gerakan Tanah PVMBG'}
                        </p>
                        <p className="truncate text-[11px] text-neutral-500">
                          {rep.district || rep.kecamatan || rep.city || rep.kabupaten || 'PVMBG'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-[11px] text-neutral-400">
                          {rep.date || rep.tanggal || rep.created_at?.slice(0, 10) || ''}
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
            </div>

            {/* Floating Bottom-Right: Kalender Cek Pekanan (Desktop) */}
            <div className="pointer-events-auto absolute right-4 bottom-4 z-20 hidden w-[310px] rounded-2xl border border-[#E5E7E3] bg-white/95 p-4 shadow-md backdrop-blur-sm lg:block">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F261E]">
                  <Calendar className="h-3.5 w-3.5" />
                  Kalender Cek Pekanan
                </h3>
                <span className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-bold text-[#1F261E]">
                  {completedWeeks.size}/4 Selesai
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                {[1, 2, 3, 4].map((wk) => {
                  const done = completedWeeks.has(wk);
                  return (
                    <button
                      key={wk}
                      type="button"
                      onClick={() => navigate(`/cek-lahan?week=${wk}`)}
                      className="flex cursor-pointer flex-col items-center gap-1"
                    >
                      <span className="text-[10px] text-neutral-500">Pekan {wk}</span>
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                          done
                            ? 'bg-[#263024] text-white'
                            : 'border border-dashed border-[#D8C563] bg-[#FDFBED] text-[#1F261E]'
                        }`}
                      >
                        {done ? <Check className="h-4 w-4" /> : wk}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/cek-lahan?mode=hujan_lebat')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-[#263024]/25 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F261E] hover:bg-[#F3F5F1]"
                >
                  <CloudRain className="h-3.5 w-3.5" />
                  Habis hujan lebat
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/cek-lahan?mode=tanda_baru')}
                  className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-[#263024]/25 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#1F261E] hover:bg-[#F3F5F1]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Ada tanda baru
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('/cek-lahan')}
                className="mt-2.5 w-full cursor-pointer rounded-full bg-[#F3DF7C] py-2.5 text-xs font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#E7D065]"
              >
                Mulai Cek {selectedBlock?.name?.split('(')[0]?.trim() || 'Blok'}
              </button>
            </div>
          </div>

          {/* Mobile/Tablet Stacked Cards Below Map (so zero overlap on small screens!) */}
          <div className="space-y-4 bg-[#F8F9F7] p-4 pb-24 lg:hidden">
            <MagmaStatusCards
              zoneEntry={selectedZone}
              block={selectedBlock}
              fieldSummary={selectedFieldSummary}
              onRefresh={() => selectedBlock && loadZoneForBlock(selectedBlock)}
            />

            {/* Mobile Weekly Check Card */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F261E]">
                  <Calendar className="h-4 w-4" />
                  Kalender Cek Pekanan
                </h3>
                <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-bold text-[#1F261E]">
                  {completedWeeks.size}/4 Selesai
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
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
                Mulai Cek {selectedBlock?.name?.split('(')[0]?.trim() || 'Blok'}
              </button>
            </div>

            {/* Mobile Reports List */}
            <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4">
              <h3 className="text-sm font-bold text-[#1F261E]">
                Laporan PVMBG Terbaru ({farmCard.city_name || 'Indonesia'})
              </h3>
              <div className="mt-2 divide-y divide-[#ECEEE9]">
                {displayedReports.length === 0 ? (
                  <p className="py-2 text-xs text-neutral-500">
                    Belum ada laporan PVMBG termuat.
                  </p>
                ) : (
                  displayedReports.map((rep, idx) => (
                    <div key={rep.id || idx} className="flex items-center justify-between py-2.5 text-xs">
                      <div className="min-w-0 pr-3">
                        <p className="truncate font-semibold text-[#1F261E]">
                          {rep.title || rep.judul || 'Laporan Gerakan Tanah PVMBG'}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          {rep.date || rep.tanggal || ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenReportDetail(rep)}
                        className="shrink-0 font-bold text-[#263024]"
                      >
                        Detail
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <p className="text-center text-[11px] text-neutral-400">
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

      {/* Official PVMBG Report Detail Modal */}
      <AnimatePresence>
        {activeReport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveReport(null)}
            className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-[#ECEEE9] px-6 py-4">
                <div>
                  <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[10px] font-bold text-[#1F261E]">
                    Laporan Resmi MAGMA Indonesia, PVMBG
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-[#1F261E]">
                    {activeReport.title || activeReport.judul || 'Detail Laporan Gerakan Tanah'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveReport(null)}
                  className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-neutral-700 sm:text-sm">
                {reportDetailLoading && (
                  <p className="inline-flex items-center gap-2 text-xs text-neutral-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat detail lengkap dari MAGMA Indonesia...
                  </p>
                )}
                {activeReport.description || activeReport.deskripsi || activeReport.summary ? (
                  <p className="whitespace-pre-line">
                    {activeReport.description || activeReport.deskripsi || activeReport.summary}
                  </p>
                ) : (
                  <p className="text-neutral-500">
                    Informasi ringkas sesuai sumber resmi MAGMA Indonesia, PVMBG.
                  </p>
                )}

                {activeReport.recommendation || activeReport.rekomendasi ? (
                  <div className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="font-bold text-[#1F261E]">Rekomendasi Resmi PVMBG</h4>
                    <p className="mt-1 whitespace-pre-line text-xs">
                      {activeReport.recommendation || activeReport.rekomendasi}
                    </p>
                  </div>
                ) : null}

                {activeReport?.share?.url && (
                  <a
                    href={activeReport.share.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#263024] underline"
                  >
                    Buka halaman asli di MAGMA Indonesia
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <p className="border-t border-[#ECEEE9] pt-3 text-[11px] text-neutral-400">
                  Sumber: MAGMA Indonesia, PVMBG &bull; Diambil pada:{' '}
                  {reportsMeta?.diambil_pada
                    ? new Date(reportsMeta.diambil_pada).toLocaleString('id-ID')
                    : '-'}
                  {' '}&bull; Aplikasi ini bukan kanal peringatan resmi PVMBG.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
