import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  LayoutDashboard,
  Map as MapIcon,
  ClipboardCheck,
  NotebookPen,
  FileSpreadsheet,
  BookOpen,
  Info,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';

const GUIDE_STEPS = [
  {
    step: 'Langkah 1',
    icon: LayoutDashboard,
    title: 'Pantau Info Resmi di Beranda',
    summary: 'Lihat informasi zona kerentanan gerakan tanah resmi PVMBG dan laporan kejadian sekitar.',
    tips: [
      'Pilih salah satu blok kebun di sebelah kiri untuk melihat data zonanya.',
      'Pastikan kontak BPBD, penyuluh (PPL), dan titik kumpul sudah diisi di Kartu Kebun.',
    ],
  },
  {
    step: 'Langkah 2',
    icon: MapIcon,
    title: 'Tandai Lokasi Blok di Peta',
    summary: 'Simpan nama dan batas petak kebun agar mudah dipantau bersama kelompok tani.',
    tips: [
      'Tekan "+ Tambah Blok" lalu ketuk titik-titik batas lahan di peta.',
      'Gunakan tombol tumpukan peta di pojok kanan bawah untuk melihat peta zona resmi PVMBG.',
    ],
  },
  {
    step: 'Langkah 3',
    icon: ClipboardCheck,
    title: 'Lakukan Cek Lahan Rutin',
    summary: 'Periksa 5 tanda lapangan setiap pekan, atau segera setelah hujan lebat.',
    tips: [
      'Pilih "Tidak ditemukan" atau "Ada temuan" pada setiap poin pemeriksaan.',
      'Jika ada tanda di lapangan, tekan "+ Catat Temuan" agar langsung tersimpan ke jurnal.',
    ],
  },
  {
    step: 'Langkah 4',
    icon: NotebookPen,
    title: 'Simpan Catatan & Bagikan Ringkasan',
    summary: 'Tetap bisa mencatat beserta foto walau sedang tanpa sinyal internet (luring).',
    tips: [
      'Di menu Catatan, ambil foto langsung dari kamera atau pilih foto kiriman WhatsApp dari galeri.',
      'Buka menu Ringkasan untuk mengirim laporan fakta ke WhatsApp penyuluh/desa atau cetak PDF.',
    ],
  },
];

export default function GuideModal({ open, onClose }) {
  const [tab, setTab] = useState('panduan');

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
            className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#ECEEE9] px-6 py-4">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/logo-tanilereng.png"
                  alt="TaniLereng"
                  className="h-7 w-auto object-contain"
                />
                <span className="rounded-full bg-[#F3DF7C] px-3 py-0.5 text-[11px] font-bold text-[#1F261E]">
                  Buku Panduan
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup buku panduan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-[#ECEEE9] bg-[#F8F9F7] px-6 py-2.5">
              <button
                type="button"
                onClick={() => setTab('panduan')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'panduan'
                    ? 'bg-[#263024] text-white'
                    : 'bg-white text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Cara Menggunakan
              </button>
              <button
                type="button"
                onClick={() => setTab('tentang')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  tab === 'tentang'
                    ? 'bg-[#263024] text-white'
                    : 'bg-white text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                <Info className="h-3.5 w-3.5" />
                Tentang &amp; Sumber Resmi
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-neutral-600 sm:text-sm">
              {tab === 'panduan' ? (
                <>
                  <div className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <p className="text-xs font-semibold text-[#1F261E] sm:text-sm">
                      Selamat datang di TaniLereng!
                    </p>
                    <p className="mt-1 text-xs text-neutral-600">
                      Aplikasi ini membantu kelompok tani lereng memantau informasi resmi gerakan
                      tanah dari <strong>MAGMA Indonesia (PVMBG)</strong>, memeriksa kondisi kebun
                      secara rutin, dan menyusun ringkasan fakta untuk penyuluh, perangkat desa,
                      atau BPBD.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {GUIDE_STEPS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.step}
                          className="rounded-2xl border border-[#E5E7E3] bg-white p-4 shadow-2xs"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#263024] text-[#F3DF7C]">
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className="inline-block rounded-full bg-[#FAF2C3] px-2.5 py-0.5 text-[10px] font-bold text-[#1F261E]">
                                {item.step}
                              </span>
                              <h4 className="mt-1 text-sm font-bold text-[#1F261E]">
                                {item.title}
                              </h4>
                              <p className="mt-0.5 text-xs text-neutral-600">{item.summary}</p>
                              <ul className="mt-2.5 space-y-1.5">
                                {item.tips.map((tip) => (
                                  <li
                                    key={tip}
                                    className="flex items-start gap-1.5 text-xs text-neutral-700"
                                  >
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E7D2B]" />
                                    <span>{tip}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                    <div className="flex items-center gap-2 font-bold">
                      <ShieldAlert className="h-4 w-4 text-amber-700" />
                      <span>Hal Penting untuk Diketahui</span>
                    </div>
                    <p className="mt-1.5 text-amber-900">
                      TaniLereng <strong>bukan kanal peringatan resmi PVMBG</strong> dan tidak
                      memberikan penilaian atau skor kondisi lahan. Catatan yang dibuat di aplikasi
                      merupakan catatan fakta lapangan pengguna untuk memudahkan koordinasi.
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <section className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="text-sm font-bold text-[#1F261E]">Tentang TaniLereng</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                      <strong>TaniLereng</strong> adalah alat bantu kesiapsiagaan kelompok tani di
                      kawasan lereng. Aplikasi ini memudahkan koordinator menerjemahkan informasi
                      resmi gerakan tanah menjadi jadwal pemeriksaan rutin per blok, pencatatan
                      temuan di lapangan (bisa digunakan tanpa sinyal), serta penyusunan ringkasan
                      fakta yang rapi untuk diteruskan ke penyuluh (PPL), perangkat desa, atau BPBD.
                    </p>
                  </section>

                  <section className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="text-sm font-bold text-[#1F261E]">
                      Sumber Informasi &amp; Pedoman Resmi
                    </h4>
                    <ul className="mt-2 space-y-2 text-xs text-neutral-600">
                      <li className="flex items-start gap-2">
                        <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-[#263024]" />
                        <span>
                          <strong>Data Kebencanaan Geologi:</strong> MAGMA Indonesia, Pusat
                          Vulkanologi dan Mitigasi Bencana Geologi (PVMBG) —{' '}
                          <a
                            href="https://magma.esdm.go.id"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#2E7D2B] underline"
                          >
                            magma.esdm.go.id
                          </a>
                          .
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-[#263024]" />
                        <span>
                          <strong>Daftar Periksa Lahan:</strong> Merujuk pada panduan pengenalan
                          tanda awal gerakan tanah PVMBG, Buku Saku Tanggap Tangkas Tangguh BNPB,
                          dan pedoman pemeliharaan saluran lahan lereng Kementerian Pertanian.
                        </span>
                      </li>
                    </ul>
                  </section>

                  <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                    <h4 className="font-bold">Batasan Layanan</h4>
                    <p className="mt-1 text-amber-900">
                      Aplikasi ini <strong>bukan kanal peringatan resmi PVMBG</strong>. Untuk
                      keputusan evakuasi dan informasi kedaruratan resmi, selalu ikuti arahan PVMBG,
                      BPBD, dan pemerintah daerah setempat.
                    </p>
                  </section>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#ECEEE9] bg-white px-6 py-3.5">
              <span className="text-[11px] text-neutral-400">
                Sumber data: MAGMA Indonesia, PVMBG
              </span>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl bg-[#263024] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1A2218]"
              >
                Mengerti, Mulai Gunakan
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
