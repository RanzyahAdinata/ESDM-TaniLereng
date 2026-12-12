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
  Lightbulb,
  MapPin,
  Camera,
  Image as ImageIcon,
  Printer,
  MessageCircle,
  Check,
  Plus,
  MousePointerClick,
} from 'lucide-react';

function CalloutPin({ n, className = '' }) {
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#263024] text-[10.5px] font-extrabold text-[#F3DF7C] ring-2 ring-white shadow-sm ${className}`}
    >
      {n}
    </span>
  );
}

function MiniAppFrame({ activeMenu, children }) {
  const menus = ['Beranda', 'Atur Lahan', 'Cek Lahan', 'Catatan', 'Ringkasan'];
  return (
    <div className="overflow-hidden rounded-xl border border-[#DCE1D8] bg-[#F5F7F3] shadow-2xs select-none">
      {/* Mini App Top Bar */}
      <div className="flex items-center justify-between gap-1 border-b border-[#E3E7E0] bg-white px-2.5 py-1.5">
        <div className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#6B855D]" />
          <span className="text-[8.5px] font-extrabold tracking-tight text-[#263024]">
            TaniLereng
          </span>
        </div>
        <div className="flex items-center gap-0.5 rounded-full bg-[#263024] px-1 py-0.5">
          {menus.map((m) => {
            const isActive = activeMenu.includes(m);
            return (
              <span
                key={m}
                className={`rounded-full px-1.5 py-0.5 text-[7px] font-bold ${
                  isActive ? 'bg-[#F3DF7C] text-[#1F261E]' : 'text-white/70'
                }`}
              >
                {m}
              </span>
            );
          })}
        </div>
      </div>
      {/* Mini Screen Body */}
      <div className="p-2.5">{children}</div>
    </div>
  );
}

/**
 * Annotated Visual Walkthroughs:
 * Numbered pins (1, 2, 3) on each mini-screen match steps 1, 2, 3 on the right page
 * so non-technical users immediately know WHERE to click.
 */
const BOOK_CHAPTERS = [
  {
    id: 1,
    chapterCode: 'BAB 01',
    menuLabel: 'Menu Beranda',
    route: '/beranda',
    routeLabel: 'Buka Beranda',
    caption: 'Cocokkan angka 1, 2, 3 pada tampilan Beranda di atas dengan langkah di kanan.',
    title: 'Lihat Kondisi & Cuaca Kebun',
    steps: [
      'Klik nama blok kebun Anda di daftar sebelah kiri (atau klik titik di peta untuk lihat 3D).',
      'Lihat warna zona tanah PVMBG (Hijau, Kuning, Merah) & curah hujan di sisi kanan.',
      'Cek nomor BPBD & Penyuluh di bagian Kontak Setempat untuk koordinasi cepat.',
    ],
    tip: 'Ingin pindah ke wilayah lain? Klik tombol "Pindah Wilayah" di kiri atas.',
    mockup: (
      <MiniAppFrame activeMenu={['Beranda']}>
        <div className="grid grid-cols-12 gap-2">
          {/* Mini Left Sidebar */}
          <div className="col-span-5 space-y-1.5">
            <div className="rounded-lg border border-[#DCE2D8] bg-white p-1.5">
              <p className="text-[7px] font-bold text-neutral-400 uppercase">Wilayah Aktif</p>
              <p className="truncate text-[8.5px] font-extrabold text-[#1F261E]">Kec. Lembang</p>
              <div className="mt-1 rounded bg-[#263024] py-0.5 text-center text-[7px] font-bold text-[#F3DF7C]">
                Pindah Wilayah
              </div>
            </div>

            {/* Highlighted Block Card with Pin 1 */}
            <div className="relative rounded-lg border-2 border-[#263024] bg-[#FAFBF8] p-1.5">
              <CalloutPin n={1} className="absolute -top-2 -right-2" />
              <div className="flex items-center justify-between gap-1">
                <span className="text-[7.5px] font-extrabold text-[#6B855D]">BLOK A</span>
                <span className="rounded-full bg-[#F3DF7C] px-1.5 py-0.5 text-[6.5px] font-bold text-[#1F261E]">
                  MENENGAH
                </span>
              </div>
              <p className="mt-0.5 truncate text-[8px] font-bold text-[#1F261E]">Kebun Sayur</p>
            </div>

            {/* Kontak Setempat with Pin 3 */}
            <div className="relative rounded-lg border border-[#DCE2D8] bg-white p-1.5">
              <CalloutPin n={3} className="absolute -top-2 -right-2" />
              <p className="text-[7.5px] font-extrabold text-[#1F261E]">Kontak Setempat</p>
              <p className="text-[7px] text-neutral-500">BPBD &bull; PPL &bull; Titik Kumpul</p>
            </div>
          </div>

          {/* Mini Map + Right Info Widget */}
          <div className="col-span-7 flex flex-col gap-1.5">
            {/* Info Geologis with Pin 2 */}
            <div className="relative rounded-lg border-2 border-[#6B855D] bg-white p-2">
              <CalloutPin n={2} className="absolute -top-2 -right-2" />
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-extrabold text-[#1F261E]">Info Geologis</span>
                <span className="rounded-full bg-[#F3DF7C] px-1.5 py-0.5 text-[6.5px] font-bold text-[#1F261E]">
                  MENENGAH
                </span>
              </div>
              <div className="mt-1.5 flex gap-1">
                <span className="h-1.5 flex-1 rounded-full bg-emerald-500/40" />
                <span className="h-1.5 flex-1 rounded-full bg-amber-400" />
                <span className="h-1.5 flex-1 rounded-full bg-red-500/30" />
              </div>
              <div className="mt-1.5 rounded bg-sky-50 px-1.5 py-1 text-[7px] font-semibold text-sky-900">
                Hujan 24j: 12.5 mm &bull; Saran BNPB
              </div>
            </div>

            {/* Mini Map Preview */}
            <div className="relative flex flex-1 items-center justify-center rounded-lg border border-[#D4DDD0] bg-[#E6EFE2] p-2">
              <div className="relative flex h-12 w-20 items-center justify-center rounded border-2 border-amber-600 bg-amber-300/35">
                <span className="h-2.5 w-2.5 rounded-[3px] border border-[#1F261E] bg-[#FACC15]" />
              </div>
              <span className="absolute right-1.5 bottom-1 rounded bg-white/90 px-1.5 py-0.5 text-[6.5px] font-bold text-[#263024]">
                Klik titik = 3D
              </span>
            </div>
          </div>
        </div>
      </MiniAppFrame>
    ),
  },
  {
    id: 2,
    chapterCode: 'BAB 02',
    menuLabel: 'Menu Atur Lahan',
    route: '/peta',
    routeLabel: 'Buka Atur Lahan',
    caption: 'Klik "+ Tambah Blok", ketuk sudut kebun di peta, lalu klik Simpan.',
    title: 'Tandai Batas Kebun di Peta',
    steps: [
      'Buka menu Atur Lahan, lalu klik tombol "+ Tambah Blok" di panel kiri.',
      'Ketuk 3 sampai 4 titik sudut kebun Anda langsung di atas peta.',
      'Isi nama blok & jenis tanaman pada form di kiri, lalu klik "Simpan".',
    ],
    tip: 'Zona tanah PVMBG dan curah hujan otomatis menyesuaikan lokasi kebun yang Anda tandai.',
    mockup: (
      <MiniAppFrame activeMenu={['Atur Lahan']}>
        <div className="grid grid-cols-12 gap-2">
          {/* Left Panel */}
          <div className="col-span-5 space-y-1.5">
            <div className="relative rounded-lg border border-[#DCE2D8] bg-white p-1.5">
              <CalloutPin n={1} className="absolute -top-2 -right-2" />
              <div className="flex items-center justify-center gap-1 rounded-md bg-[#263024] py-1 text-[7.5px] font-bold text-[#F3DF7C]">
                <Plus className="h-2.5 w-2.5" />
                <span>Tambah Blok</span>
              </div>
            </div>

            <div className="relative space-y-1 rounded-lg border-2 border-[#6B855D] bg-white p-1.5">
              <CalloutPin n={3} className="absolute -right-2 -bottom-2" />
              <p className="text-[7px] font-bold text-neutral-500">Nama Blok</p>
              <div className="rounded border border-[#D8DFD4] bg-[#FAFBF9] px-1.5 py-1 text-[7.5px] font-semibold text-[#1F261E]">
                Blok A — Kentang
              </div>
              <p className="text-[7px] font-bold text-neutral-500">Jenis Lahan</p>
              <div className="rounded border border-[#D8DFD4] bg-[#FAFBF9] px-1.5 py-1 text-[7.5px] text-neutral-600">
                Terasering Kentang
              </div>
              <div className="mt-1 rounded-md bg-[#F3DF7C] py-1 text-center text-[7.5px] font-extrabold text-[#1F261E]">
                Simpan Blok
              </div>
            </div>
          </div>

          {/* Right Map Canvas with Pin 2 */}
          <div className="relative col-span-7 flex flex-col justify-between rounded-lg border-2 border-[#263024] bg-[#E6EFE2] p-2">
            <CalloutPin n={2} className="absolute -top-2 -right-2" />
            <span className="self-center rounded-full bg-[#263024] px-2 py-0.5 text-[7px] font-bold text-[#F3DF7C]">
              Ketuk peta untuk menandai batas
            </span>

            <div className="relative mx-auto my-2 h-20 w-28">
              <svg viewBox="0 0 120 80" className="h-full w-full" fill="none">
                <polygon
                  points="20,16 96,12 108,64 26,68"
                  fill="#6B855D"
                  fillOpacity="0.28"
                  stroke="#263024"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                {[
                  [20, 16],
                  [96, 12],
                  [108, 64],
                  [26, 68],
                ].map(([cx, cy], idx) => (
                  <circle
                    key={idx}
                    cx={cx}
                    cy={cy}
                    r="4.5"
                    fill="#F3DF7C"
                    stroke="#263024"
                    strokeWidth="1.5"
                  />
                ))}
              </svg>
              <MousePointerClick className="absolute right-1 bottom-1 h-4 w-4 text-[#263024]" />
            </div>

            <div className="flex items-center justify-between text-[7px] font-semibold text-[#263024]">
              <span className="inline-flex items-center gap-0.5">
                <MapPin className="h-2.5 w-2.5" /> 4 titik terpasang
              </span>
              <span>± 1.5 Ha</span>
            </div>
          </div>
        </div>
      </MiniAppFrame>
    ),
  },
  {
    id: 3,
    chapterCode: 'BAB 03',
    menuLabel: 'Menu Cek Lahan',
    route: '/cek-lahan',
    routeLabel: 'Buka Cek Lahan',
    caption: 'Pilih pekan, ketuk kondisi tiap tanda alam, lalu klik Submit Daftar Periksa.',
    title: 'Cek 5 Tanda Setiap Pekan',
    steps: [
      'Pilih blok dan pekan yang sedang berjalan di sisi kiri.',
      'Ketuk "Tidak ditemukan" atau "Ada temuan" pada 5 tanda alam di kebun.',
      'Klik tombol kuning "Submit Daftar Periksa" agar pekan ini tercatat selesai (✓).',
    ],
    tip: 'Pengecekan otomatis mulai dari awal saat berganti pekan dan bulan baru.',
    mockup: (
      <MiniAppFrame activeMenu={['Cek Lahan']}>
        <div className="grid grid-cols-12 gap-2">
          {/* Left Schedule Card with Pin 1 */}
          <div className="relative col-span-4 space-y-1.5 rounded-lg border-2 border-[#6B855D] bg-white p-1.5">
            <CalloutPin n={1} className="absolute -top-2 -right-2" />
            <p className="text-[7.5px] font-extrabold text-[#1F261E]">Jadwal Pekan</p>
            <div className="grid grid-cols-2 gap-1">
              <span className="rounded bg-[#F3F5F1] py-1 text-center text-[7px] font-bold text-neutral-500">
                P1
              </span>
              <span className="rounded bg-[#263024] py-1 text-center text-[7px] font-bold text-[#F3DF7C]">
                P2 ✓
              </span>
              <span className="rounded bg-[#F3F5F1] py-1 text-center text-[7px] font-bold text-neutral-500">
                P3
              </span>
              <span className="rounded bg-[#F3F5F1] py-1 text-center text-[7px] font-bold text-neutral-500">
                P4
              </span>
            </div>
            <div className="rounded bg-[#263024] py-1 text-center text-[6.5px] font-bold text-white">
              Habis hujan lebat
            </div>
          </div>

          {/* Right Checklist Rows with Pin 2 & Pin 3 */}
          <div className="col-span-8 space-y-1.5">
            <div className="relative space-y-1 rounded-lg border-2 border-[#263024] bg-white p-1.5">
              <CalloutPin n={2} className="absolute -top-2 -right-2" />
              {[
                { label: '1. Parit / saluran air', status: 'clear' },
                { label: '2. Retakan tanah baru', status: 'finding' },
                { label: '3. Rembesan air keruh', status: 'clear' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-1 rounded border border-[#ECEEE9] bg-[#FAFBF9] px-1.5 py-1"
                >
                  <span className="truncate text-[7.5px] font-bold text-[#1F261E]">
                    {row.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[6.5px] font-bold ${
                      row.status === 'finding'
                        ? 'bg-[#F3DF7C] text-[#1F261E]'
                        : 'bg-[#263024] text-white'
                    }`}
                  >
                    {row.status === 'finding' ? 'Ada temuan' : 'Tidak ada ✓'}
                  </span>
                </div>
              ))}
            </div>

            <div className="relative">
              <CalloutPin n={3} className="absolute -top-2 -right-1.5" />
              <div className="flex items-center justify-center gap-1 rounded-lg bg-[#F3DF7C] py-1.5 text-[8px] font-extrabold text-[#1F261E]">
                <Check className="h-3 w-3" />
                <span>Submit Daftar Periksa</span>
              </div>
            </div>
          </div>
        </div>
      </MiniAppFrame>
    ),
  },
  {
    id: 4,
    chapterCode: 'BAB 04',
    menuLabel: 'Catatan & Ringkasan',
    route: '/catatan',
    routeLabel: 'Buka Catatan',
    caption: 'Ambil foto & simpan di Catatan (bisa tanpa sinyal), lalu kirim via Ringkasan.',
    title: 'Foto Temuan & Kirim ke Desa',
    steps: [
      'Buka menu Catatan, lalu ambil foto temuan lewat tombol Kamera atau Galeri.',
      'Tulis keterangan singkat lalu klik "Simpan" (tetap tersimpan meski tanpa sinyal).',
      'Buka menu Ringkasan untuk kirim laporan ke WhatsApp atau cetak PDF ke desa.',
    ],
    tip: 'Saran mitigasi di Beranda otomatis membaca foto & catatan lapangan terbaru Anda.',
    mockup: (
      <MiniAppFrame activeMenu={['Catatan', 'Ringkasan']}>
        <div className="grid grid-cols-12 gap-2">
          {/* Left: Catatan Form with Pin 1 & 2 */}
          <div className="col-span-6 space-y-1.5 rounded-lg border border-[#DCE2D8] bg-white p-2">
            <p className="text-[8px] font-extrabold text-[#1F261E]">Menu Catatan</p>
            <div className="relative grid grid-cols-2 gap-1">
              <CalloutPin n={1} className="absolute -top-2.5 -right-2" />
              <span className="inline-flex items-center justify-center gap-0.5 rounded-md border border-[#263024] bg-[#FAFBF8] py-1 text-[7px] font-bold text-[#263024]">
                <Camera className="h-2.5 w-2.5" /> Kamera
              </span>
              <span className="inline-flex items-center justify-center gap-0.5 rounded-md border border-[#DCE2D8] bg-white py-1 text-[7px] font-bold text-neutral-600">
                <ImageIcon className="h-2.5 w-2.5" /> Galeri
              </span>
            </div>
            <div className="rounded border border-[#E5E7E3] bg-[#FAFBF9] px-1.5 py-1 text-[7px] text-neutral-500">
              Parit sisi barat tersumbat lumpur...
            </div>
            <div className="relative">
              <CalloutPin n={2} className="absolute -top-2 -right-1.5" />
              <div className="rounded-md bg-[#F3DF7C] py-1 text-center text-[7.5px] font-extrabold text-[#1F261E]">
                Simpan Catatan
              </div>
            </div>
          </div>

          {/* Right: Ringkasan Export with Pin 3 */}
          <div className="relative col-span-6 flex flex-col justify-between rounded-lg border-2 border-[#6B855D] bg-white p-2">
            <CalloutPin n={3} className="absolute -top-2 -right-2" />
            <div>
              <p className="text-[8px] font-extrabold text-[#1F261E]">Menu Ringkasan</p>
              <p className="mt-0.5 text-[7px] leading-snug text-neutral-500">
                Laporan siap dibagikan ke penyuluh (PPL) &amp; perangkat desa.
              </p>
            </div>
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-center gap-1 rounded-md bg-[#2E7D2B] py-1 text-[7.5px] font-bold text-white">
                <MessageCircle className="h-2.5 w-2.5" />
                <span>Kirim ke WhatsApp</span>
              </div>
              <div className="flex items-center justify-center gap-1 rounded-md border border-[#263024] bg-white py-1 text-[7.5px] font-bold text-[#263024]">
                <Printer className="h-2.5 w-2.5" />
                <span>Cetak / Unduh PDF</span>
              </div>
            </div>
          </div>
        </div>
      </MiniAppFrame>
    ),
  },
];

export default function GuideModal({ open, onClose }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('panduan');
  const [pageIdx, setPageIdx] = useState(0);
  const [flipping, setFlipping] = useState(null);

  const chapter = BOOK_CHAPTERS[pageIdx];
  const isFirst = pageIdx === 0;
  const isLast = pageIdx === BOOK_CHAPTERS.length - 1;

  function turnPage(nextIdx) {
    const clamped = Math.max(0, Math.min(BOOK_CHAPTERS.length - 1, nextIdx));
    if (clamped === pageIdx || flipping) return;
    const dir = clamped > pageIdx ? 1 : -1;
    setFlipping({ dir, id: Date.now() });
    setTimeout(() => {
      setPageIdx(clamped);
    }, 200);
    setTimeout(() => {
      setFlipping(null);
    }, 480);
  }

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
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#E3E6E0] bg-[#F7F6F1] shadow-2xl"
          >
            {/* Clean Header */}
            <div className="flex items-center justify-between border-b border-[#E7E5DC] bg-white px-5 py-3.5 sm:px-6">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/favicon.png"
                  alt="Logo TaniLereng"
                  className="h-9 w-9 rounded-xl border border-[#E5E7E3] bg-[#F8FAF6] object-contain p-1"
                />
                <h3 className="text-base font-extrabold tracking-tight text-[#1F261E]">
                  Buku Panduan TaniLereng
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup buku panduan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Minimal 2-Tab Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E7E5DC] bg-[#F3F2EC] px-5 py-2 sm:px-6">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTab('panduan')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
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
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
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
                <span className="text-xs font-semibold text-neutral-500">
                  {chapter.chapterCode} &bull; {chapter.id}/{BOOK_CHAPTERS.length}
                </span>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              {tab === 'panduan' ? (
                <div className="space-y-4">
                  {/* SLEEK EDITORIAL DIGITAL OPEN BOOK */}
                  <div className="relative mx-auto" style={{ perspective: '1600px' }}>
                    {/* Subtle stacked paper layers */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 -bottom-1.5 h-3 rounded-b-2xl border border-t-0 border-[#DDD9CC] bg-[#EFECE2]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-1.5 -bottom-0.5 h-3 rounded-b-2xl border border-t-0 border-[#E3DFD3] bg-[#F6F4EC]"
                    />

                    {/* Two-Page Open Spread */}
                    <div
                      className="relative grid grid-cols-1 overflow-hidden rounded-2xl border border-[#DFDBD0] bg-[#FFFDF9] shadow-[0_14px_34px_-14px_rgba(31,38,30,0.18)] md:grid-cols-2"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {/* Center Spine Crease */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#263024]/[0.08] to-transparent md:block"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-[1px] -translate-x-1/2 bg-[#263024]/12 md:block"
                      />

                      {/* LEFT PAGE: Annotated Mini-App Walkthrough (1, 2, 3 Callouts) */}
                      <div className="relative flex flex-col justify-between border-b border-[#ECE8DC] bg-gradient-to-br from-[#FFFDF9] to-[#FAF7EE] p-4 sm:p-5 md:min-h-[345px] md:border-r md:border-b-0">
                        <div>
                          <div className="mb-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                            <span>{chapter.chapterCode}</span>
                            <span>Tampilan Aplikasi</span>
                          </div>

                          {chapter.mockup}

                          <p className="mt-3 text-center text-xs leading-relaxed text-neutral-600">
                            {chapter.caption}
                          </p>
                        </div>

                        <div className="mt-4 hidden items-center justify-between border-t border-[#EEEAE0] pt-2.5 text-[11px] font-medium text-neutral-400 md:flex">
                          <span>TaniLereng</span>
                          <span>Hal. {chapter.id * 2 - 1}</span>
                        </div>
                      </div>

                      {/* RIGHT PAGE: Matching 1-2-3 Instructions */}
                      <div className="relative flex flex-col justify-between bg-gradient-to-bl from-[#FFFDF9] to-[#FAF7EE] p-4 sm:p-5 md:min-h-[345px]">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B855D]">
                            {chapter.menuLabel}
                          </p>
                          <h4 className="mt-1 text-lg font-extrabold leading-snug text-[#1F261E] sm:text-xl">
                            {chapter.title}
                          </h4>

                          <ol className="mt-4 space-y-3">
                            {chapter.steps.map((text, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-700 sm:text-[13.5px]"
                              >
                                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#263024] text-[11px] font-bold text-[#F3DF7C]">
                                  {idx + 1}
                                </span>
                                <span>{text}</span>
                              </li>
                            ))}
                          </ol>

                          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#EAE5D5] bg-[#F7F4E8] px-3.5 py-2.5 text-xs leading-relaxed text-[#263024]">
                            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <span>{chapter.tip}</span>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#EEEAE0] pt-3">
                          <button
                            type="button"
                            onClick={handleJumpToFeature}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#263024]/20 bg-white px-4 py-1.5 text-xs font-bold text-[#263024] transition-colors hover:bg-[#F3DF7C]/50"
                          >
                            <span>{chapter.routeLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <span className="hidden text-[11px] font-medium text-neutral-400 md:inline">
                            Hal. {chapter.id * 2}
                          </span>
                        </div>
                      </div>

                      {/* 3D Turning Page Leaf */}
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
                              duration: 0.46,
                              ease: [0.45, 0.05, 0.25, 1],
                            }}
                            style={{
                              transformOrigin: 'left center',
                              transformStyle: 'preserve-3d',
                            }}
                            className="pointer-events-none absolute inset-y-0 right-0 z-30 w-full rounded-r-2xl border-l border-[#DFDACB] bg-gradient-to-r from-[#F4F0E4] via-[#FFFDF9] to-[#F8F5EA] shadow-[-8px_0_24px_rgba(31,38,30,0.16)] md:w-1/2"
                          >
                            <div className="h-full w-full bg-gradient-to-r from-black/[0.04] via-white/35 to-black/[0.03]" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Page Dots */}
                  <div className="flex items-center justify-center gap-2 pt-1">
                    {BOOK_CHAPTERS.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => turnPage(idx)}
                        aria-label={`Buka Bab ${item.id}`}
                        className={`h-2 cursor-pointer rounded-full transition-all ${
                          idx === pageIdx
                            ? 'w-7 bg-[#263024]'
                            : 'w-2 bg-[#D1D6CE] hover:bg-[#9DA799]'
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

            {/* Footer Navigation */}
            <div className="flex items-center justify-between border-t border-[#E7E5DC] bg-white px-5 py-3.5 sm:px-6">
              {tab === 'panduan' ? (
                <>
                  <button
                    type="button"
                    disabled={isFirst || Boolean(flipping)}
                    onClick={() => turnPage(pageIdx - 1)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Sebelumnya</span>
                  </button>

                  {isLast ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className="cursor-pointer rounded-xl bg-[#F3DF7C] px-6 py-2.5 text-xs font-bold text-[#1F261E] shadow-xs transition-colors hover:bg-[#E7D065] sm:text-sm"
                    >
                      Siap, Mulai Pakai!
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(flipping)}
                      onClick={() => turnPage(pageIdx + 1)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#263024] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1A2218] disabled:opacity-60 sm:text-sm"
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
