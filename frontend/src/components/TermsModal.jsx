import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, Lock, AlertTriangle, FileText } from 'lucide-react';

export default function TermsModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-neutral-100 px-6 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#2E7D2B]">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-neutral-900 sm:text-lg">
                    Syarat &amp; Ketentuan Penggunaan
                  </h3>
                  <p className="text-xs text-neutral-500">
                    TaniLereng — Pertanggungjawaban Situs &amp; Keamanan Akun
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-neutral-600 sm:px-7 sm:text-sm">
              <section className="rounded-2xl border border-neutral-200/80 bg-neutral-50/70 p-4">
                <div className="flex items-center gap-2 font-semibold text-neutral-900">
                  <ShieldCheck className="h-4 w-4 text-[#2E7D2B]" />
                  <h4>1. Pertanggungjawaban Penggunaan Situs</h4>
                </div>
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  <li>
                    Pengguna bertanggung jawab penuh atas kebenaran informasi yang didaftarkan serta
                    seluruh aktivitas, catatan kesiapsiagaan kebun, maupun interaksi yang dilakukan
                    melalui akun masing-masing.
                  </li>
                  <li>
                    Situs <strong>TaniLereng</strong> hanya diperuntukkan bagi pemantauan informasi
                    kebencanaan geologi dan kesiapsiagaan pertanian lereng secara wajar dan
                    bertanggung jawab.
                  </li>
                  <li>
                    Pengguna dilarang menyalahgunakan situs, menyebarkan informasi kebencanaan yang
                    menyesatkan, mencoba mengakses data milik pengguna lain, atau melakukan tindakan
                    yang mengganggu stabilitas dan keamanan sistem.
                  </li>
                </ul>
              </section>

              <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                <div className="flex items-center gap-2 font-semibold text-neutral-900">
                  <Lock className="h-4 w-4 text-[#2E7D2B]" />
                  <h4>2. Keamanan &amp; Kerahasiaan Akun</h4>
                </div>
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  <li>
                    Kata sandi Anda diamankan dengan enkripsi satu arah (<code>bcrypt</code>)
                    sebelum disimpan di basis data yang dilindungi <em>Row Level Security (RLS)</em>
                    , sehingga tidak tersimpan dalam bentuk teks asli dan tidak dapat dibaca oleh
                    pihak lain.
                  </li>
                  <li>
                    Pengguna wajib menjaga kerahasiaan email, kata sandi, dan sesi login akun,
                    serta disarankan tidak mengaktifkan fitur <em>Remember me</em> pada perangkat
                    umum atau bersama.
                  </li>
                  <li>
                    Data akun dan profil pengguna dikelola sesuai prinsip pelindungan data pribadi
                    (UU No. 27 Tahun 2022) dan hanya digunakan untuk kebutuhan operasional layanan
                    TaniLereng.
                  </li>
                </ul>
              </section>

              <section className="rounded-2xl border border-amber-200/90 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 font-semibold text-amber-950">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  <h4>3. Batasan Tanggung Jawab &amp; Sumber Data Resmi</h4>
                </div>
                <p className="mt-2 text-amber-900/90">
                  Seluruh data kebencanaan geologi yang ditampilkan bersumber dari{' '}
                  <strong>MAGMA Indonesia, PVMBG</strong>.{' '}
                  <strong>
                    Aplikasi TaniLereng bukan merupakan kanal peringatan resmi PVMBG.
                  </strong>{' '}
                  Untuk informasi resmi dan keputusan evakuasi darurat, pengguna wajib selalu
                  mengacu langsung pada{' '}
                  <a
                    href="https://magma.esdm.go.id"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#2E7D2B] underline"
                  >
                    magma.esdm.go.id
                  </a>{' '}
                  dan arahan instansi kebencanaan berwenang setempat.
                </p>
              </section>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end border-t border-neutral-100 bg-neutral-50/50 px-6 py-4 sm:px-7">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl bg-[#2E7D2B] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#236120]"
              >
                Saya Mengerti &amp; Setuju
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
