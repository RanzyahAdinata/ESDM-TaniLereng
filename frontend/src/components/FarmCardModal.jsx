import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';

export default function FarmCardModal({ open, onClose, farmCard, onSave }) {
  const [form, setForm] = useState(farmCard);

  useEffect(() => {
    if (open && farmCard) setForm(farmCard);
  }, [open, farmCard]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSave(form);
    onClose();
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
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#ECEEE9] px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-[#1F261E]">Kartu Kebun &amp; Kontak Setempat</h3>
                <p className="text-xs text-neutral-500">
                  Diisi oleh pengelola setempat — tersimpan luring di perangkat.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 space-y-3.5 overflow-y-auto px-6 py-5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-neutral-700">Nama Kelompok Tani</label>
                <input
                  type="text"
                  required
                  value={form?.group_name || ''}
                  onChange={(e) => update('group_name', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-neutral-700">Kabupaten / Kota</label>
                  <input
                    type="text"
                    value={form?.city_name || ''}
                    onChange={(e) => update('city_name', e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-neutral-700">Kecamatan</label>
                  <input
                    type="text"
                    value={form?.district_name || ''}
                    onChange={(e) => update('district_name', e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-neutral-700">Kontak BPBD</label>
                  <input
                    type="text"
                    value={form?.bpbd_contact || ''}
                    onChange={(e) => update('bpbd_contact', e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-neutral-700">Penyuluh (PPL)</label>
                  <input
                    type="text"
                    value={form?.ppl_contact || ''}
                    onChange={(e) => update('ppl_contact', e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-neutral-700">
                  Titik Kumpul (diisi pengelola setempat)
                </label>
                <input
                  type="text"
                  value={form?.assembly_point || ''}
                  onChange={(e) => update('assembly_point', e.target.value)}
                  placeholder="cth: Balai Dusun 2"
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-neutral-700">Diisi Oleh</label>
                  <input
                    type="text"
                    value={form?.filled_by || ''}
                    onChange={(e) => update('filled_by', e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-neutral-700">Tanggal Diverifikasi</label>
                  <input
                    type="date"
                    value={form?.verified_date || ''}
                    onChange={(e) => update('verified_date', e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#263024] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl border border-neutral-300 px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F3DF7C] px-5 py-2.5 text-xs font-bold text-[#1F261E] hover:bg-[#E7D065]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Kartu Kebun
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
