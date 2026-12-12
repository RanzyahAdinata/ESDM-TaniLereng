import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldAlert } from 'lucide-react';

export default function TermsModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-neutral-200 bg-white p-6 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#2E7D2B]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900">Syarat &amp; Ketentuan</h3>
                  <p className="text-xs text-neutral-500">TaniLereng — MAGMA API Hackathon 2026</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-neutral-600 sm:text-sm">
              <p>
                1. <strong>Sumber Data Resmi:</strong> Informasi kebencanaan geologi pada TaniLereng
                bersumber dari <strong>MAGMA Indonesia, PVMBG</strong>.
              </p>
              <p>
                2. <strong>Bukan Kanal Peringatan Resmi:</strong> Aplikasi ini bukan merupakan kanal
                peringatan resmi PVMBG. Untuk keputusan darurat resmi, selalu rujuk langsung ke{' '}
                <a
                  href="https://magma.esdm.go.id"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#2E7D2B] underline"
                >
                  magma.esdm.go.id
                </a>
                .
              </p>
              <p>
                3. <strong>Keamanan Data Pengguna:</strong> Kata sandi Anda dienkripsi menggunakan
                hashing <code>bcrypt</code> sebelum disimpan di basis data dan tidak pernah
                dibagikan ke pihak lain.
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#2E7D2B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#236120]"
              >
                Saya Mengerti
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
