import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Info,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

/**
 * Visual, low-text Illustrated Guide designed for farmers & non-technical users.
 * Zero developer/technical jargon.
 */
const VISUAL_SLIDES = [
  {
    step: 1,
    badge: 'Langkah 1 • Menu Beranda',
    route: '/beranda',
    routeLabel: 'Buka Beranda',
    title: 'Lihat Info Geologis & Kontak Desa',
    shortDesc: 'Ketuk blok kebun Anda di sisi kiri untuk melihat zona kerentanan resmi PVMBG dan kontak darurat setempat.',
    actionHint: 'Ingin pindah ke Wonosobo atau Lembang? Ketuk tombol "Pindah" di kiri atas.',
    illustration: (
      <svg viewBox="0 0 280 140" className="h-36 w-full" fill="none">
        <rect x="10" y="10" width="260" height="120" rx="18" fill="#F3F5F1" />
        {/* Stylized terraced hill */}
        <path d="M10 102 Q80 65 150 88 T270 76 L270 130 L10 130 Z" fill="#C98A63" opacity="0.45" />
        <path d="M10 112 Q95 85 180 104 T270 96 L270 130 L10 130 Z" fill="#8C5335" opacity="0.55" />
        {/* Map pin */}
        <circle cx="115" cy="70" r="16" fill="#F3DF7C" stroke="#263024" strokeWidth="3" />
        <circle cx="115" cy="70" r="5" fill="#263024" />
        {/* Info card */}
        <rect x="152" y="26" width="102" height="58" rx="12" fill="#FFFFFF" stroke="#D5DBD2" strokeWidth="2" />
        <rect x="162" y="36" width="46" height="8" rx="4" fill="#263024" />
        <rect x="214" y="35" width="30" height="10" rx="5" fill="#F3DF7C" />
        <rect x="162" y="52" width="76" height="6" rx="3" fill="#CBD2C8" />
        <rect x="162" y="64" width="58" height="6" rx="3" fill="#CBD2C8" />
      </svg>
    ),
  },
  {
    step: 2,
    badge: 'Langkah 2 • Menu Atur Lahan',
    route: '/peta',
    routeLabel: 'Buka Atur Lahan',
    title: 'Pindah Wilayah & Tandai Lahan',
    shortDesc: 'Cari nama wilayah pertanian Anda (misal Wonosobo atau Lembang), lalu ketuk peta untuk menandai batas blok kebun.',
    actionHint: 'Semua daftar blok dan kontak BPBD/PPL otomatis ikut berpindah ke wilayah baru.',
    illustration: (
      <svg viewBox="0 0 280 140" className="h-36 w-full" fill="none">
        <rect x="10" y="10" width="260" height="120" rx="18" fill="#F3F5F1" />
        {/* Search pill */}
        <rect x="34" y="24" width="212" height="28" rx="14" fill="#FFFFFF" stroke="#263024" strokeWidth="2" />
        <circle cx="52" cy="38" r="5" stroke="#263024" strokeWidth="2" />
        <rect x="66" y="34" width="96" height="8" rx="4" fill="#CBD2C8" />
        <rect x="196" y="29" width="44" height="18" rx="9" fill="#F3DF7C" />
        {/* Polygon plot on map */}
        <polygon points="88,72 152,64 186,90 160,118 96,112" fill="#FFFFFF" fillOpacity="0.8" stroke="#263024" strokeWidth="2.5" strokeDasharray="5 3" />
        <rect x="83" y="67" width="10" height="10" rx="3" fill="#F3DF7C" stroke="#263024" strokeWidth="2" />
        <rect x="147" y="59" width="10" height="10" rx="3" fill="#F3DF7C" stroke="#263024" strokeWidth="2" />
        <rect x="181" y="85" width="10" height="10" rx="3" fill="#F3DF7C" stroke="#263024" strokeWidth="2" />
        <rect x="155" y="113" width="10" height="10" rx="3" fill="#F3DF7C" stroke="#263024" strokeWidth="2" />
        <rect x="91" y="107" width="10" height="10" rx="3" fill="#F3DF7C" stroke="#263024" strokeWidth="2" />
      </svg>
    ),
  },
  {
    step: 3,
    badge: 'Langkah 3 • Menu Cek Lahan',
    route: '/cek-lahan',
    routeLabel: 'Buka Cek Lahan',
    title: 'Periksa 5 Tanda di Lahan',
    shortDesc: 'Seminggu sekali atau habis hujan lebat, periksa 5 tanda: parit, retakan, rembesan air, pohon miring, dan lereng atas.',
    actionHint: 'Cukup ketuk "Tidak ditemukan" atau "Ada temuan" — selesai dalam 5 menit.',
    illustration: (
      <svg viewBox="0 0 280 140" className="h-36 w-full" fill="none">
        <rect x="10" y="10" width="260" height="120" rx="18" fill="#F3F5F1" />
        <rect x="44" y="22" width="192" height="96" rx="14" fill="#FFFFFF" stroke="#D5DBD2" strokeWidth="2" />
        {/* Row 1 checked */}
        <rect x="58" y="36" width="18" height="18" rx="6" fill="#263024" />
        <path d="M63 45 L66 48 L72 41" stroke="#F3DF7C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="86" y="41" width="90" height="8" rx="4" fill="#263024" />
        <rect x="186" y="38" width="38" height="14" rx="7" fill="#263024" />
        {/* Row 2 finding */}
        <rect x="58" y="63" width="18" height="18" rx="6" fill="#F3DF7C" stroke="#263024" strokeWidth="2" />
        <rect x="86" y="68" width="78" height="8" rx="4" fill="#263024" />
        <rect x="176" y="65" width="48" height="14" rx="7" fill="#F3DF7C" />
        {/* Row 3 unchecked */}
        <rect x="58" y="90" width="18" height="18" rx="6" fill="#ECEEE9" />
        <rect x="86" y="95" width="102" height="8" rx="4" fill="#CBD2C8" />
      </svg>
    ),
  },
  {
    step: 4,
    badge: 'Langkah 4 • Catatan & Ringkasan',
    route: '/catatan',
    routeLabel: 'Buka Catatan',
    title: 'Foto Temuan & Kirim ke WhatsApp',
    shortDesc: 'Foto retakan atau parit tersumbat (tetap bisa tanpa sinyal), lalu buka Ringkasan untuk langsung kirim ke WhatsApp penyuluh atau desa.',
    actionHint: 'Bisa ambil foto kamera langsung atau pilih foto kiriman WhatsApp dari galeri.',
    illustration: (
      <svg viewBox="0 0 280 140" className="h-36 w-full" fill="none">
        <rect x="10" y="10" width="260" height="120" rx="18" fill="#F3F5F1" />
        {/* Camera card */}
        <rect x="36" y="30" width="84" height="80" rx="14" fill="#263024" />
        <rect x="54" y="50" width="48" height="36" rx="8" fill="#F3DF7C" />
        <circle cx="78" cy="68" r="10" fill="#263024" />
        <circle cx="78" cy="68" r="4" fill="#FFFFFF" />
        {/* Arrow */}
        <path d="M130 70 H152 M146 63 L153 70 L146 77" stroke="#263024" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {/* Share summary card */}
        <rect x="164" y="28" width="82" height="84" rx="14" fill="#FFFFFF" stroke="#D5DBD2" strokeWidth="2" />
        <rect x="176" y="40" width="54" height="8" rx="4" fill="#263024" />
        <rect x="176" y="55" width="58" height="6" rx="3" fill="#CBD2C8" />
        <rect x="176" y="67" width="46" height="6" rx="3" fill="#CBD2C8" />
        <rect x="176" y="84" width="58" height="18" rx="9" fill="#F3DF7C" />
      </svg>
    ),
  },
];

const bookPageVariants = {
  enter: (direction) => ({
    rotateY: direction > 0 ? 52 : -52,
    opacity: 0,
    scale: 0.96,
    x: direction > 0 ? 28 : -28,
    transformOrigin: direction > 0 ? 'left center' : 'right center',
  }),
  center: {
    rotateY: 0,
    opacity: 1,
    scale: 1,
    x: 0,
    transformOrigin: 'left center',
    transition: {
      duration: 0.44,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: (direction) => ({
    rotateY: direction > 0 ? -58 : 58,
    opacity: 0,
    scale: 0.96,
    x: direction > 0 ? -24 : 24,
    transformOrigin: direction > 0 ? 'left center' : 'right center',
    transition: {
      duration: 0.32,
      ease: [0.4, 0, 0.2, 1],
    },
  }),
};

export default function GuideModal({ open, onClose }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('panduan');
  const [[slideIdx, direction], setPage] = useState([0, 1]);

  const slide = VISUAL_SLIDES[slideIdx];
  const isFirst = slideIdx === 0;
  const isLast = slideIdx === VISUAL_SLIDES.length - 1;

  function goToPage(nextIdx) {
    const clamped = Math.max(0, Math.min(VISUAL_SLIDES.length - 1, nextIdx));
    if (clamped === slideIdx) return;
    setPage([clamped, clamped > slideIdx ? 1 : -1]);
  }

  function handleJumpToFeature() {
    onClose();
    if (slide.route) navigate(slide.route);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
          >
            {/* Friendly Header with Pak Tani */}
            <div className="flex items-center justify-between border-b border-[#ECEEE9] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/maskot-petani.png"
                  alt="Pak Tani"
                  className="h-11 w-11 rounded-2xl border border-[#E5E7E3] bg-[#FDFBED] object-cover object-top"
                />
                <div>
                  <h3 className="text-base font-bold text-[#1F261E]">Panduan Singkat TaniLereng</h3>
                  <p className="text-xs text-neutral-500">4 langkah mudah menjaga kesiapsiagaan kebun</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup buku panduan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Clean 2-Tab Bar */}
            <div className="flex gap-2 border-b border-[#ECEEE9] bg-[#F8F9F7] px-5 py-2.5 sm:px-6">
              <button
                type="button"
                onClick={() => setTab('panduan')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  tab === 'panduan'
                    ? 'bg-[#263024] text-white'
                    : 'bg-white text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Cara Pakai
              </button>
              <button
                type="button"
                onClick={() => setTab('tentang')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  tab === 'tentang'
                    ? 'bg-[#263024] text-white'
                    : 'bg-white text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <Info className="h-4 w-4" />
                Sumber Resmi
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {tab === 'panduan' ? (
                <div className="space-y-4">
                  {/* 3D Book Stage with Perspective & Subtle Stacked Paper Edges */}
                  <div className="relative" style={{ perspective: '1200px' }}>
                    {/* Decorative stacked paper edge behind active page */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2 -bottom-1.5 h-4 rounded-b-2xl border border-t-0 border-[#DDE2DA] bg-[#F3F5F0]"
                    />

                    <AnimatePresence mode="wait" custom={direction}>
                      <motion.div
                        key={slide.step}
                        custom={direction}
                        variants={bookPageVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        style={{ transformStyle: 'preserve-3d', backfaceVisibility: 'hidden' }}
                        className="relative overflow-hidden rounded-2xl border border-[#DCE2D8] bg-gradient-to-br from-[#FFFFFF] via-[#FCFDFB] to-[#F6F8F3] p-4 shadow-[0_10px_28px_-14px_rgba(31,38,30,0.22)] sm:p-5"
                      >
                        {/* Subtle book spine crease shadow on left edge */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-[#263024]/[0.07] to-transparent"
                        />

                        {/* Page Number Indicator */}
                        <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-neutral-400">
                          <span>Buku Panduan TaniLereng</span>
                          <span>
                            Halaman {slide.step} / {VISUAL_SLIDES.length}
                          </span>
                        </div>

                        <div className="space-y-4">
                          <div className="overflow-hidden rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-2">
                            {slide.illustration}
                          </div>

                          <div className="text-center">
                            <span className="inline-block rounded-full bg-[#F3DF7C] px-3 py-1 text-xs font-bold text-[#1F261E]">
                              {slide.badge}
                            </span>
                            <h4 className="mt-2 text-lg font-extrabold text-[#1F261E] sm:text-xl">
                              {slide.title}
                            </h4>
                            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-neutral-600">
                              {slide.shortDesc}
                            </p>
                            <p className="mt-3 inline-block rounded-xl bg-[#F3F5F1] px-4 py-2 text-xs font-semibold text-[#263024]">
                              Tip: {slide.actionHint}
                            </p>
                            {slide.route && (
                              <div className="mt-3">
                                <button
                                  type="button"
                                  onClick={handleJumpToFeature}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#263024]/25 bg-white px-4 py-1.5 text-xs font-bold text-[#263024] transition-colors hover:bg-[#F3F5F1]"
                                >
                                  <span>{slide.routeLabel}</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Step Indicator Dots */}
                  <div className="flex items-center justify-center gap-2 pt-2">
                    {VISUAL_SLIDES.map((s, idx) => (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => goToPage(idx)}
                        aria-label={`Halaman ${s.step}`}
                        className={`h-2.5 cursor-pointer rounded-full transition-all ${
                          idx === slideIdx ? 'w-8 bg-[#263024]' : 'w-2.5 bg-neutral-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-sm leading-relaxed text-neutral-600">
                  <div className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="font-bold text-[#1F261E]">Sumber Data Kebencanaan</h4>
                    <p className="mt-1 text-xs sm:text-sm">
                      Seluruh zona kerentanan dan laporan gerakan tanah berasal langsung dari{' '}
                      <strong>MAGMA Indonesia, PVMBG</strong> (
                      <a
                        href="https://magma.esdm.go.id"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#2E7D2B] underline"
                      >
                        magma.esdm.go.id
                      </a>
                      ).
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="font-bold text-[#1F261E]">Pedoman Daftar Periksa</h4>
                    <p className="mt-1 text-xs sm:text-sm">
                      Poin pemeriksaan lahan disusun berdasarkan panduan tanda awal gerakan tanah
                      dari <strong>PVMBG</strong>, Buku Saku Tanggap Bencana <strong>BNPB</strong>,
                      dan pedoman konservasi lahan lereng <strong>Kementerian Pertanian</strong>.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 sm:text-sm">
                    <div className="flex items-center gap-2 font-bold">
                      <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
                      <span>Bukan Kanal Peringatan Resmi</span>
                    </div>
                    <p className="mt-1 text-amber-900">
                      TaniLereng hanya membantu pencatatan dan kesiapsiagaan kelompok tani. Untuk
                      peringatan dan keputusan evakuasi resmi, selalu ikuti arahan PVMBG, BPBD, dan
                      perangkat desa setempat.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Footer */}
            <div className="flex items-center justify-between border-t border-[#ECEEE9] bg-white px-5 py-4 sm:px-6">
              {tab === 'panduan' ? (
                <>
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => goToPage(slideIdx - 1)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Sebelumnya
                  </button>

                  {isLast ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="cursor-pointer rounded-xl bg-[#F3DF7C] px-6 py-2.5 text-sm font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065]"
                    >
                      Siap, Mulai Pakai!
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => goToPage(slideIdx + 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#263024] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1A2218]"
                    >
                      Lanjut
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </>
              ) : (
                <div className="flex w-full justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-xl bg-[#263024] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1A2218]"
                  >
                    Tutup
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
