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
} from 'lucide-react';

/**
 * Clean Editorial Digital Flipbook Guide for TaniLereng.
 * Warm storybook illustrations + plain everyday Indonesian + 3D page-turn across center spine.
 */
const BOOK_CHAPTERS = [
  {
    id: 1,
    chapterCode: 'BAB 01',
    menuLabel: 'Menu Beranda',
    route: '/beranda',
    routeLabel: 'Buka Beranda',
    image: '/assets/guide-1.jpg',
    imageAlt: 'Ilustrasi petani mengecek peta zona tanah dan cuaca kebun',
    caption: 'Warna zona tanah (Hijau: Rendah, Kuning: Menengah, Merah: Tinggi) & info hujan.',
    title: 'Lihat Kondisi & Cuaca Kebun',
    steps: [
      'Pilih nama blok kebun Anda di daftar sebelah kiri.',
      'Lihat warna zona tanah PVMBG (Hijau, Kuning, atau Merah) dan curah hujan hari ini.',
      'Catat nomor BPBD & Penyuluh di bagian Kontak Setempat untuk koordinasi cepat.',
    ],
    tip: 'Ingin pindah ke wilayah lain? Klik tombol "Pindah" di pojok kiri atas.',
  },
  {
    id: 2,
    chapterCode: 'BAB 02',
    menuLabel: 'Menu Atur Lahan',
    route: '/peta',
    routeLabel: 'Buka Atur Lahan',
    image: '/assets/guide-2.jpg',
    imageAlt: 'Ilustrasi menandai batas sudut kebun lereng di atas peta',
    caption: 'Ketuk 3–4 sudut batas kebun di atas peta untuk membuat blok lahan.',
    title: 'Tandai Batas Kebun di Peta',
    steps: [
      'Buka menu Atur Lahan, lalu klik tombol "+ Tambah Blok".',
      'Ketuk 3 sampai 4 titik sudut kebun Anda langsung di atas peta.',
      'Isi nama blok dan jenis tanaman, lalu klik Simpan.',
    ],
    tip: 'Zona tanah PVMBG dan curah hujan otomatis menyesuaikan titik kebun yang Anda tandai.',
  },
  {
    id: 3,
    chapterCode: 'BAB 03',
    menuLabel: 'Menu Cek Lahan',
    route: '/cek-lahan',
    routeLabel: 'Buka Cek Lahan',
    image: '/assets/guide-3.jpg',
    imageAlt: 'Ilustrasi petani memeriksa saluran air, tanah, dan pohon di lereng kebun',
    caption: 'Cek 5 tanda alam: parit, retakan tanah, air keruh, pohon miring, dan tebing atas.',
    title: 'Cek 5 Tanda Setiap Pekan',
    steps: [
      'Lakukan pemeriksaan seminggu sekali, terutama setelah hujan deras.',
      'Pilih "Tidak ditemukan" atau "Ada temuan" pada 5 poin tanda alam.',
      'Klik "Submit Daftar Periksa" agar jadwal pekan ini tercatat selesai (✓).',
    ],
    tip: 'Jadwal cek otomatis berganti saat masuk pekan dan bulan baru.',
  },
  {
    id: 4,
    chapterCode: 'BAB 04',
    menuLabel: 'Catatan & Ringkasan',
    route: '/catatan',
    routeLabel: 'Buka Catatan',
    image: '/assets/guide-4.jpg',
    imageAlt: 'Ilustrasi petani memfoto kondisi lahan dan mengirim laporan ke penyuluh desa',
    caption: 'Foto temuan tetap tersimpan walau tanpa sinyal, lalu siap dikirim ke WA atau PDF.',
    title: 'Foto Temuan & Kirim ke Desa',
    steps: [
      'Jika melihat retakan atau parit tersumbat, langsung ambil foto di menu Catatan.',
      'Tidak ada sinyal di kebun? Tenang, foto tetap tersimpan otomatis di perangkat Anda.',
      'Buka menu Ringkasan untuk mengirim laporan ke WhatsApp atau mencetak PDF untuk desa.',
    ],
    tip: 'Saran mitigasi di Beranda otomatis membaca foto dan catatan lapangan terbaru Anda.',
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
            {/* Clean Header (No redundant subtitle) */}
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
                  {/* SLEEK EDITORIAL DIGITAL OPEN BOOK (Thin refined edges, no bulky dark bezel) */}
                  <div className="relative mx-auto" style={{ perspective: '1600px' }}>
                    {/* Delicate 2-layer stacked paper base underneath the open book */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 -bottom-1.5 h-3 rounded-b-2xl border border-t-0 border-[#DDD9CC] bg-[#EFECE2]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-1.5 -bottom-0.5 h-3 rounded-b-2xl border border-t-0 border-[#E3DFD3] bg-[#F6F4EC]"
                    />

                    {/* Main Two-Page Open Spread */}
                    <div
                      className="relative grid grid-cols-1 overflow-hidden rounded-2xl border border-[#DFDBD0] bg-[#FFFDF9] shadow-[0_14px_34px_-14px_rgba(31,38,30,0.18)] md:grid-cols-2"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {/* Realistic soft center spine crease (Desktop 2-Page Spread) */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#263024]/[0.08] to-transparent md:block"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 hidden w-[1px] -translate-x-1/2 bg-[#263024]/12 md:block"
                      />

                      {/* LEFT PAGE: Clean Editorial Illustration */}
                      <div className="relative flex flex-col justify-between border-b border-[#ECE8DC] bg-gradient-to-br from-[#FFFDF9] to-[#FAF7EE] p-4 sm:p-5 md:min-h-[345px] md:border-r md:border-b-0">
                        <div>
                          <div className="mb-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                            <span>{chapter.chapterCode}</span>
                            <span>{chapter.menuLabel}</span>
                          </div>

                          <div className="overflow-hidden rounded-xl border border-[#E7E3D7] bg-[#F5F2E8] shadow-2xs">
                            <img
                              src={chapter.image}
                              alt={chapter.imageAlt}
                              className="aspect-[4/3] w-full object-cover"
                            />
                          </div>

                          <p className="mt-3 text-center text-xs leading-relaxed text-neutral-600">
                            {chapter.caption}
                          </p>
                        </div>

                        <div className="mt-4 hidden items-center justify-between border-t border-[#EEEAE0] pt-2.5 text-[11px] font-medium text-neutral-400 md:flex">
                          <span>TaniLereng</span>
                          <span>Hal. {chapter.id * 2 - 1}</span>
                        </div>
                      </div>

                      {/* RIGHT PAGE: Crisp, Easy-to-Read Steps */}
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

                      {/* 3D TURNING PAGE LEAF ANIMATION */}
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
