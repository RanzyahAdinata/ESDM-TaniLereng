import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  LayoutDashboard,
  Map as MapIcon,
  ClipboardCheck,
  NotebookPen,
  FileSpreadsheet,
  Info,
  BookOpen,
  ShieldAlert,
} from 'lucide-react';

const STEPS = [
  {
    icon: LayoutDashboard,
    title: '1. Beranda — Pantau Data Resmi MAGMA',
    desc: 'Lihat zona kerentanan gerakan tanah resmi PVMBG di titik blok kebun Anda, laporan kejadian terbaru di kabupaten, dan jadwal cek pekanan.',
  },
  {
    icon: MapIcon,
    title: '2. Peta — Atur Blok Lahan & Overlay PVMBG',
    desc: 'Tambahkan blok kebun, gambar batas petak di peta OpenStreetMap, dan aktifkan layer resmi Zona Kerentanan atau Prakiraan Gerakan Tanah.',
  },
  {
    icon: ClipboardCheck,
    title: '3. Cek Lahan — Pemeriksaan Rutin & Pasca Hujan',
    desc: 'Periksa 5 poin lapangan mingguan (saluran air, retakan, rembesan, pohon miring, lereng atas) atau aktifkan cek tambahan saat "Habis hujan lebat".',
  },
  {
    icon: NotebookPen,
    title: '4. Catatan & Ringkasan — Luring & Bagikan ke WA',
    desc: 'Foto temuan lewat kamera/galeri (tetap bisa saat luring), lalu susun Ringkasan Fakta untuk dikirim ke grup WhatsApp, penyuluh, desa, atau dicetak PDF.',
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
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
                <span className="rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[11px] font-bold text-[#1F261E]">
                  Panduan &amp; Info
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup panduan"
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
                Panduan Cepat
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
                Tentang &amp; Sumber
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-neutral-600 sm:text-sm">
              {tab === 'panduan' ? (
                <>
                  <p className="text-neutral-700">
                    <strong>TaniLereng</strong> membantu koordinator kelompok tani menerjemahkan
                    informasi resmi gerakan tanah dari <strong>MAGMA Indonesia (PVMBG)</strong>{' '}
                    menjadi pemeriksaan rutin kebun dan ringkasan fakta terstruktur.
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {STEPS.map((s) => {
                      const Icon = s.icon;
                      return (
                        <div
                          key={s.title}
                          className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4"
                        >
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#263024] text-[#F3DF7C]">
                            <Icon className="h-4 w-4" />
                          </div>
                          <h4 className="mt-2.5 text-xs font-bold text-[#1F261E] sm:text-sm">
                            {s.title}
                          </h4>
                          <p className="mt-1 text-xs text-neutral-600">{s.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                    <div className="flex items-center gap-2 font-bold">
                      <ShieldAlert className="h-4 w-4 text-amber-700" />
                      <span>Batasan Penting TaniLereng</span>
                    </div>
                    <p className="mt-1.5 text-amber-900">
                      Aplikasi ini <strong>bukan kanal peringatan resmi PVMBG</strong>, bukan alat
                      deteksi, dan <strong>tidak membuat skor atau penilaian kondisi lahan</strong>.
                      Seluruh catatan lapangan berstatus{' '}
                      <em>&ldquo;Catatan pengguna, belum diverifikasi, bukan status resmi&rdquo;</em>.
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <section className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="font-bold text-[#1F261E]">Sumber Resmi Data &amp; Pedoman</h4>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                      <li>
                        <strong>Data Kebencanaan:</strong> MAGMA Indonesia, PVMBG — Badan Geologi,
                        Kementerian ESDM (<code>https://magma.esdm.go.id</code>).
                      </li>
                      <li>
                        <strong>Daftar Periksa Lahan:</strong> Pedoman Mitigasi Gerakan Tanah PVMBG,
                        Buku Saku Tanggap Tangkas Tangguh BNPB, dan Pedoman Konservasi Lahan Lereng
                        Kementerian Pertanian.
                      </li>
                      <li>
                        <strong>Peta Dasar:</strong> OpenStreetMap Contributors (Lisensi ODbL) via
                        Leaflet (BSD-2-Clause).
                      </li>
                    </ul>
                  </section>

                  <section className="rounded-2xl border border-[#E5E7E3] bg-[#F8F9F7] p-4">
                    <h4 className="font-bold text-[#1F261E]">
                      Komponen Open Source &amp; Transparansi AI
                    </h4>
                    <p className="mt-1.5 text-xs">
                      Seluruh komponen runtime bersifat open source: React (MIT), Vite (MIT),
                      Tailwind CSS (MIT), Framer Motion (MIT), Leaflet (BSD-2-Clause), idb (ISC),
                      Express (MIT), Helmet (MIT), Zod (MIT), Bcryptjs (MIT), PostgreSQL/Supabase
                      (Apache-2.0 / PostgreSQL License).
                    </p>
                    <p className="mt-2 text-xs">
                      <strong>Asisten AI:</strong> Antigravity (Google DeepMind) digunakan untuk
                      membantu perancangan arsitektur, implementasi UI responsif, dan dokumentasi;
                      seluruh kode ditinjau dan dipertanggungjawabkan oleh Tim Lihat Kebunku Telyu.
                    </p>
                  </section>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#ECEEE9] bg-white px-6 py-3.5">
              <span className="text-[11px] text-neutral-400">
                Tim Lihat Kebunku Telyu &bull; MAGMA API Hackathon 2026
              </span>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl bg-[#263024] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1A2218]"
              >
                Mulai Gunakan
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
