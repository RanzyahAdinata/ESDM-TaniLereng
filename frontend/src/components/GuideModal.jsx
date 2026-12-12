import { useEffect, useState } from 'react';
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
  CloudRain,
  Phone,
  MapPin,
  Check,
  Droplets,
  Mountain,
  Trees,
  Camera,
  FileText,
  Share2,
  WifiOff,
  Lightbulb,
} from 'lucide-react';

/**
 * Illustrated Open-Book Guide for farmers & everyday users.
 * Clear Indonesian, zero technical jargon, and realistic 3D book page-flip animation.
 */
const BOOK_CHAPTERS = [
  {
    id: 1,
    chapter: 'Bab 1',
    menuLabel: 'Menu Beranda',
    route: '/beranda',
    routeLabel: 'Coba Buka Beranda',
    title: 'Lihat Kondisi & Cuaca Kebun',
    steps: [
      'Pilih nama blok kebun Anda di daftar.',
      'Perhatikan warna zona tanah (Hijau, Kuning, atau Merah) dan curah hujan hari ini.',
      'Lihat nomor BPBD & Penyuluh di bagian Kontak Setempat untuk koordinasi cepat.',
    ],
    tip: 'Mau ganti ke daerah lain? Klik tombol "Pindah" di pojok kiri atas.',
    visualTitle: 'Arti Warna Zona Tanah PVMBG',
    visual: (
      <div className="space-y-2.5">
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-extrabold text-white">
            1
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-emerald-950">Hijau — Kerentanan Rendah</p>
            <p className="text-[11px] leading-snug text-emerald-800">
              Tetap cek rutin kebun seminggu sekali.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-xs font-extrabold text-white">
            2
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-950">Kuning — Kerentanan Menengah</p>
            <p className="text-[11px] leading-snug text-amber-900">
              Periksa parit &amp; lereng lebih sering saat hujan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50/90 px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-600 text-xs font-extrabold text-white">
            3
          </span>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-red-950">Merah — Kerentanan Tinggi</p>
            <p className="text-[11px] leading-snug text-red-900">
              Waspada ekstra saat hujan deras &amp; ikuti saran mitigasi.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="flex items-center gap-2 rounded-xl border border-[#DCE2D8] bg-white px-2.5 py-2">
            <CloudRain className="h-4 w-4 shrink-0 text-sky-600" />
            <span className="text-[11px] font-bold text-[#1F261E]">Curah Hujan</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#DCE2D8] bg-white px-2.5 py-2">
            <Phone className="h-4 w-4 shrink-0 text-[#4E6642]" />
            <span className="text-[11px] font-bold text-[#1F261E]">Kontak Desa</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 2,
    chapter: 'Bab 2',
    menuLabel: 'Menu Atur Lahan',
    route: '/peta',
    routeLabel: 'Coba Atur Lahan',
    title: 'Gambar Batas Kebun Anda',
    steps: [
      'Buka menu Atur Lahan lalu klik tombol "+ Tambah Blok".',
      'Ketuk 3 sampai 4 titik sudut kebun Anda langsung di atas peta.',
      'Isi nama blok dan jenis tanaman, lalu klik Simpan.',
    ],
    tip: 'Data zona tanah dan cuaca otomatis menyesuaikan lokasi kebun yang Anda tandai.',
    visualTitle: 'Contoh Menandai Sudut Kebun',
    visual: (
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-2xl border border-[#D4DDD0] bg-[#E8F0E4] p-3">
          {/* Subtle map road & contour lines */}
          <svg viewBox="0 0 240 135" className="h-32 w-full" fill="none">
            <path d="M0 32 Q65 18 125 36 T240 24" stroke="#D2DEC9" strokeWidth="5" />
            <path d="M0 105 Q90 88 160 110 T240 94" stroke="#D2DEC9" strokeWidth="4" />
            <path d="M195 0 Q175 65 205 135" stroke="#FFFFFF" strokeWidth="6" opacity="0.7" />
            {/* Farm Polygon */}
            <polygon
              points="52,32 152,24 176,92 68,108"
              fill="#6B855D"
              fillOpacity="0.28"
              stroke="#263024"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
            {/* Numbered corner pins */}
            {[
              { x: 52, y: 32, n: '1' },
              { x: 152, y: 24, n: '2' },
              { x: 176, y: 92, n: '3' },
              { x: 68, y: 108, n: '4' },
            ].map((pt) => (
              <g key={pt.n}>
                <circle cx={pt.x} cy={pt.y} r="10" fill="#F3DF7C" stroke="#263024" strokeWidth="2.2" />
                <text
                  x={pt.x}
                  y={pt.y + 3.5}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="800"
                  fill="#1F261E"
                >
                  {pt.n}
                </text>
              </g>
            ))}
            {/* Center label pill */}
            <rect x="74" y="55" width="84" height="22" rx="11" fill="#263024" />
            <text x="116" y="69" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#F3DF7C">
              Blok A • Kebun
            </text>
          </svg>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#DCE2D8] bg-white px-3 py-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#1F261E]">
            <MapPin className="h-3.5 w-3.5 text-[#6B855D]" />
            Ketuk sudut 1 → 2 → 3 → 4
          </span>
          <span className="rounded-full bg-[#F3DF7C] px-2 py-0.5 text-[10px] font-extrabold text-[#1F261E]">
            Simpan
          </span>
        </div>
      </div>
    ),
  },
  {
    id: 3,
    chapter: 'Bab 3',
    menuLabel: 'Menu Cek Lahan',
    route: '/cek-lahan',
    routeLabel: 'Coba Cek Lahan',
    title: 'Cek 5 Tanda Setiap Pekan',
    steps: [
      'Lakukan pengecekan seminggu sekali, terutama setelah hujan deras.',
      'Pilih "Tidak ada" atau "Ada temuan" pada 5 tanda alam di halaman sebelah.',
      'Klik "Submit Daftar Periksa" agar pekan ini tercatat centang (✓).',
    ],
    tip: 'Pengecekan otomatis mulai dari awal lagi saat berganti pekan dan bulan baru.',
    visualTitle: '5 Tanda yang Perlu Dilihat di Kebun',
    visual: (
      <div className="space-y-1.5">
        {[
          { icon: Droplets, text: 'Parit / saluran air tersumbat', color: 'text-sky-600 bg-sky-50' },
          { icon: Mountain, text: 'Muncul retakan tanah baru', color: 'text-amber-700 bg-amber-50' },
          { icon: CloudRain, text: 'Air keruh merembes dari tebing', color: 'text-blue-600 bg-blue-50' },
          { icon: Trees, text: 'Pohon atau tiang mulai miring', color: 'text-emerald-700 bg-emerald-50' },
          { icon: ShieldAlert, text: 'Tanah gugur di lereng atas', color: 'text-red-600 bg-red-50' },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <div
              key={item.text}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E6DF] bg-white px-2.5 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${item.color}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="truncate text-[11.5px] font-semibold text-[#1F261E]">
                  {i + 1}. {item.text}
                </span>
              </div>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#263024] text-[#F3DF7C]">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            </div>
          );
        })}
      </div>
    ),
  },
  {
    id: 4,
    chapter: 'Bab 4',
    menuLabel: 'Catatan & Ringkasan',
    route: '/catatan',
    routeLabel: 'Coba Buka Catatan',
    title: 'Foto Temuan & Kirim ke Desa',
    steps: [
      'Jika melihat retakan atau parit tersumbat, langsung ambil foto di menu Catatan.',
      'Tidak ada sinyal di kebun? Jangan khawatir, foto tetap tersimpan di HP.',
      'Buka menu Ringkasan untuk kirim laporan ke WhatsApp atau cetak PDF ke desa.',
    ],
    tip: 'Saran mitigasi di Beranda otomatis membaca foto dan catatan lapangan Anda.',
    visualTitle: 'Alur Simpan & Bagikan Laporan',
    visual: (
      <div className="space-y-2.5">
        <div className="flex items-center gap-3 rounded-xl border border-[#DCE2D8] bg-white px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#263024] text-[#F3DF7C]">
            <Camera className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#1F261E]">1. Foto &amp; Tulis Singkat</p>
            <p className="text-[11px] text-neutral-600">Pakai kamera atau pilih dari Galeri.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#DCE2D8] bg-white px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <WifiOff className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#1F261E]">2. Tetap Bisa Tanpa Sinyal</p>
            <p className="text-[11px] text-neutral-600">
              Tersimpan otomatis dan terkirim saat ada sinyal.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#CFE0C9] bg-[#F2F8F0] px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6B855D] text-white">
            <Share2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#1F261E]">3. Kirim WA atau Cetak PDF</p>
            <p className="inline-flex items-center gap-1 text-[11px] text-[#2E6B2B]">
              <FileText className="h-3 w-3" />
              Siap dibagikan ke penyuluh &amp; perangkat desa.
            </p>
          </div>
        </div>
      </div>
    ),
  },
];

export default function GuideModal({ open, onClose }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('panduan');
  const [pageIdx, setPageIdx] = useState(0);
  const [flipping, setFlipping] = useState(null); // { dir: 1 | -1, id: number }

  const chapter = BOOK_CHAPTERS[pageIdx];
  const isFirst = pageIdx === 0;
  const isLast = pageIdx === BOOK_CHAPTERS.length - 1;

  function turnPage(nextIdx) {
    const clamped = Math.max(0, Math.min(BOOK_CHAPTERS.length - 1, nextIdx));
    if (clamped === pageIdx || flipping) return;
    const dir = clamped > pageIdx ? 1 : -1;
    setFlipping({ dir, id: Date.now() });
    // Swap visible spread halfway through the 3D leaf turn for authentic book feel
    setTimeout(() => {
      setPageIdx(clamped);
    }, 210);
    setTimeout(() => {
      setFlipping(null);
    }, 520);
  }

  // Keyboard arrow navigation when book is open
  useEffect(() => {
    if (!open || tab !== 'panduan') return;
    function onKeyDown(e) {
      if (e.key === 'ArrowRight') turnPage(pageIdx + 1);
      if (e.key === 'ArrowLeft') turnPage(pageIdx - 1);
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, pageIdx, flipping]);

  function handleJumpToFeature() {
    onClose();
    if (chapter.route) navigate(chapter.route);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#D8DFD4] bg-[#FAF9F5] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E5E3DA] bg-white px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/favicon.png"
                  alt="Logo TaniLereng"
                  className="h-10 w-10 rounded-2xl border border-[#E5E7E3] bg-[#F8FAF6] object-contain p-1.5"
                />
                <div>
                  <h3 className="text-sm font-extrabold text-[#1F261E] sm:text-base">
                    Buku Panduan TaniLereng
                  </h3>
                  <p className="text-[11px] text-neutral-500 sm:text-xs">
                    4 langkah singkat &amp; mudah untuk menjaga kebun lereng
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup buku panduan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 2-Tab Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E5E3DA] bg-[#F4F2EA] px-4 py-2 sm:px-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTab('panduan')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:px-4 ${
                    tab === 'panduan'
                      ? 'bg-[#263024] text-white'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Buku Panduan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('tentang')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:px-4 ${
                    tab === 'tentang'
                      ? 'bg-[#263024] text-white'
                      : 'bg-white text-neutral-600 hover:bg-neutral-100'
                  }`}
                >
                  <Info className="h-3.5 w-3.5" />
                  <span>Sumber Resmi</span>
                </button>
              </div>

              {tab === 'panduan' && (
                <span className="hidden text-xs font-semibold text-neutral-500 sm:inline">
                  Bab {chapter.id} dari {BOOK_CHAPTERS.length}
                </span>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5">
              {tab === 'panduan' ? (
                <div className="space-y-4">
                  {/* REALISTIC HARDCOVER OPEN BOOK STAGE */}
                  <div
                    className="relative mx-auto rounded-[22px] bg-[#263024] p-2 shadow-[0_18px_40px_-14px_rgba(24,33,23,0.45)] sm:p-2.5"
                    style={{ perspective: '1600px' }}
                  >
                    {/* Subtle gold inner cover trim */}
                    <div className="relative rounded-[16px] border border-[#F3DF7C]/25 bg-[#EAE5D6] px-1.5 pb-1.5 pt-1 sm:px-2 sm:pb-2">
                      {/* Stacked paper sheets edge effect (left & right on desktop) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-2 left-0.5 hidden w-1.5 rounded-l-lg bg-gradient-to-r from-[#D5CEBC] via-[#F2EFE5] to-[#DFD9C7] md:block"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-2 right-0.5 hidden w-1.5 rounded-r-lg bg-gradient-to-l from-[#D5CEBC] via-[#F2EFE5] to-[#DFD9C7] md:block"
                      />

                      {/* Open Book Spread Container */}
                      <div
                        className="relative grid grid-cols-1 overflow-hidden rounded-[13px] border border-[#DDD7C5] bg-[#FFFDF8] shadow-inner md:grid-cols-2"
                        style={{ transformStyle: 'preserve-3d' }}
                      >
                        {/* Center Book Spine Shadow (Desktop 2-Page Spread) */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-8 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#263024]/[0.12] to-transparent md:block"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-[1px] -translate-x-1/2 bg-[#263024]/15 md:block"
                        />

                        {/* LEFT PAGE: Visual Illustration */}
                        <div className="relative flex flex-col justify-between border-b border-[#EAE5D6] bg-gradient-to-br from-[#FFFDF8] to-[#F9F6EC] p-4 md:min-h-[340px] md:border-r md:border-b-0 md:p-5">
                          <div>
                            <div className="mb-3 flex items-center justify-between text-[11px] font-bold text-[#6B855D]">
                              <span>{chapter.chapter} • Ilustrasi</span>
                              <span className="rounded-full bg-[#EFECE1] px-2 py-0.5 text-[10px] text-[#263024]">
                                {chapter.menuLabel}
                              </span>
                            </div>
                            <p className="mb-2.5 text-xs font-extrabold text-[#1F261E]">
                              {chapter.visualTitle}
                            </p>
                            {chapter.visual}
                          </div>

                          <div className="mt-4 hidden items-center justify-between border-t border-[#ECE7D9] pt-2 text-[10.5px] font-semibold text-neutral-400 md:flex">
                            <span>Panduan TaniLereng</span>
                            <span>Hal. {chapter.id * 2 - 1}</span>
                          </div>
                        </div>

                        {/* RIGHT PAGE: Plain-Language Steps */}
                        <div className="relative flex flex-col justify-between bg-gradient-to-bl from-[#FFFDF8] to-[#F9F6EC] p-4 md:min-h-[340px] md:p-5">
                          <div>
                            <div className="mb-2 flex items-center justify-between">
                              <span className="inline-block rounded-full bg-[#F3DF7C] px-3 py-0.5 text-[11px] font-extrabold text-[#1F261E]">
                                {chapter.chapter} • {chapter.menuLabel}
                              </span>
                              <span className="text-[11px] font-bold text-neutral-400 md:hidden">
                                {chapter.id}/{BOOK_CHAPTERS.length}
                              </span>
                            </div>

                            <h4 className="mt-1 text-lg font-extrabold leading-snug text-[#1F261E]">
                              {chapter.title}
                            </h4>

                            <ol className="mt-3 space-y-2.5">
                              {chapter.steps.map((text, idx) => (
                                <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-700 sm:text-[13px]">
                                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#263024] text-[11px] font-extrabold text-[#F3DF7C]">
                                    {idx + 1}
                                  </span>
                                  <span>{text}</span>
                                </li>
                              ))}
                            </ol>

                            <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-[#E5E0CE] bg-[#F5F1E3] px-3 py-2.5 text-xs text-[#263024]">
                              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                              <span className="leading-snug font-medium">{chapter.tip}</span>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#ECE7D9] pt-2.5">
                            <button
                              type="button"
                              onClick={handleJumpToFeature}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#263024]/20 bg-white px-3.5 py-1.5 text-xs font-bold text-[#263024] shadow-2xs transition-colors hover:bg-[#F3DF7C]/40"
                            >
                              <span>{chapter.routeLabel}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                            <span className="hidden text-[10.5px] font-semibold text-neutral-400 md:inline">
                              Hal. {chapter.id * 2}
                            </span>
                          </div>
                        </div>

                        {/* REALISTIC 3D FLIPPING PAPER LEAF OVERLAY */}
                        <AnimatePresence>
                          {flipping && (
                            <motion.div
                              key={flipping.id}
                              aria-hidden="true"
                              initial={{
                                rotateY: flipping.dir > 0 ? 0 : -180,
                                opacity: 0.96,
                              }}
                              animate={{
                                rotateY: flipping.dir > 0 ? -180 : 0,
                                opacity: [0.96, 1, 0.96],
                              }}
                              exit={{ opacity: 0 }}
                              transition={{
                                duration: 0.5,
                                ease: [0.45, 0.05, 0.25, 1],
                              }}
                              style={{
                                transformOrigin: 'left center',
                                transformStyle: 'preserve-3d',
                              }}
                              className="pointer-events-none absolute inset-y-0 right-0 z-30 w-full rounded-r-[13px] border-l border-[#D8D1BE] bg-gradient-to-r from-[#F3EEE0] via-[#FFFDF8] to-[#F7F3E6] shadow-[-10px_0_26px_rgba(31,38,30,0.22)] md:w-1/2"
                            >
                              {/* Soft moving highlight sheen across turning paper */}
                              <div className="h-full w-full bg-gradient-to-r from-black/[0.06] via-white/40 to-black/[0.04]" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Chapter Selector Dots */}
                  <div className="flex items-center justify-center gap-2">
                    {BOOK_CHAPTERS.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => turnPage(idx)}
                        aria-label={`Buka Bab ${item.id}`}
                        className={`h-2.5 cursor-pointer rounded-full transition-all ${
                          idx === pageIdx
                            ? 'w-8 bg-[#263024]'
                            : 'w-2.5 bg-[#CFD5CC] hover:bg-[#9BA597]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-sm leading-relaxed text-neutral-600">
                  <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4">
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

                  <div className="rounded-2xl border border-[#E5E7E3] bg-white p-4">
                    <h4 className="font-bold text-[#1F261E]">Pedoman Daftar Periksa</h4>
                    <p className="mt-1 text-xs sm:text-sm">
                      Poin pemeriksaan lahan disusun berdasarkan panduan tanda awal gerakan tanah
                      dari <strong>PVMBG</strong>, Buku Saku Tanggap Bencana <strong>BNPB</strong>,
                      dan pedoman konservasi lahan lereng <strong>Kementerian Pertanian</strong>.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950 sm:text-sm">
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

            {/* Footer Controls */}
            <div className="flex items-center justify-between border-t border-[#E5E3DA] bg-white px-4 py-3.5 sm:px-6">
              {tab === 'panduan' ? (
                <>
                  <button
                    type="button"
                    disabled={isFirst || Boolean(flipping)}
                    onClick={() => turnPage(pageIdx - 1)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40 sm:px-4 sm:text-sm"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Halaman Sebelumnya</span>
                  </button>

                  {isLast ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="cursor-pointer rounded-xl bg-[#F3DF7C] px-5 py-2.5 text-xs font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#E7D065] sm:px-6 sm:text-sm"
                    >
                      Siap, Mulai Pakai!
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(flipping)}
                      onClick={() => turnPage(pageIdx + 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#263024] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1A2218] disabled:opacity-60 sm:px-5 sm:text-sm"
                    >
                      <span>Balik Halaman</span>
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
