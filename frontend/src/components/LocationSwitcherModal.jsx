import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, MapPin, Crosshair, Loader2, ArrowRightLeft, Plus } from 'lucide-react';
import { searchIndonesiaLocations } from '../services/api.js';

const QUICK_AREAS = [
  {
    name: 'Lembang, Bandung Barat',
    district: 'Kec. Lembang',
    city: 'Kab. Bandung Barat',
    province: 'Jawa Barat',
    lat: -6.8115,
    lng: 107.6175,
  },
  {
    name: 'Wonosobo, Jawa Tengah',
    district: 'Kec. Wonosobo',
    city: 'Kab. Wonosobo',
    province: 'Jawa Tengah',
    lat: -7.3632,
    lng: 109.9001,
  },
  {
    name: 'Dieng, Wonosobo',
    district: 'Kec. Kejajar (Dieng)',
    city: 'Kab. Wonosobo',
    province: 'Jawa Tengah',
    lat: -7.2055,
    lng: 109.9073,
  },
  {
    name: 'Pangalengan, Bandung',
    district: 'Kec. Pangalengan',
    city: 'Kab. Bandung',
    province: 'Jawa Barat',
    lat: -7.1765,
    lng: 107.5812,
  },
  {
    name: 'Argosari, Lumajang',
    district: 'Kec. Senduro (Argosari)',
    city: 'Kab. Lumajang',
    province: 'Jawa Timur',
    lat: -8.0328,
    lng: 112.9922,
  },
  {
    name: 'Batu, Jawa Timur',
    district: 'Kec. Bumiaji',
    city: 'Kota Batu',
    province: 'Jawa Timur',
    lat: -7.8671,
    lng: 112.5239,
  },
];

export default function LocationSwitcherModal({ open, onClose, currentAreaLabel, onSelectLocation }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(QUICK_AREAS);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState(null);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    if (!open) {
      setPicked(null);
      setQuery('');
      setResults(QUICK_AREAS);
      setGpsError('');
    }
  }, [open]);

  async function handleSearch(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(QUICK_AREAS);
      return;
    }
    setSearching(true);
    try {
      const res = await searchIndonesiaLocations(trimmed);
      if (Array.isArray(res?.results) && res.results.length > 0) {
        setResults(res.results);
      } else {
        setResults([]);
      }
    } catch {
      const lower = trimmed.toLowerCase();
      setResults(QUICK_AREAS.filter((a) => a.name.toLowerCase().includes(lower)));
    } finally {
      setSearching(false);
    }
  }

  function handleUseGps() {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Perangkat ini tidak mendukung GPS.');
      return;
    }
    setSearching(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSearching(false);
        setPicked({
          name: 'Lokasi GPS Saya Saat Ini',
          district: 'Lokasi GPS',
          city: 'Koordinat Perangkat',
          province: '',
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => {
        setSearching(false);
        setGpsError('Izin lokasi ditolak. Silakan cari nama kota/kecamatan di kolom pencarian.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function handleConfirm(mode) {
    if (!picked) return;
    onSelectLocation(picked, mode); // mode: 'move' | 'add_new'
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
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEE9] px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-[#1F261E] sm:text-lg">
                  Pindah atau Tambah Wilayah Lahan
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500 sm:text-sm">
                  Wilayah saat ini: <strong className="text-[#1F261E]">{currentAreaLabel}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {/* Search Form */}
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ketik kecamatan / kota (cth: Wonosobo, Lembang)..."
                    className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-4 pl-10 text-sm text-[#1F261E] placeholder:text-neutral-400 focus:border-[#263024] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="cursor-pointer rounded-xl bg-[#263024] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B231A] disabled:opacity-60"
                >
                  {searching ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : 'Cari'}
                </button>
              </form>

              <button
                type="button"
                onClick={handleUseGps}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D9DDD7] bg-[#F8F9F7] py-2.5 text-sm font-semibold text-[#1F261E] transition-colors hover:bg-[#EFEFE9]"
              >
                <Crosshair className="h-4 w-4 text-[#2E7D2B]" />
                <span>Pakai Lokasi GPS HP / Laptop Saya</span>
              </button>

              {gpsError && <p className="text-xs text-red-600">{gpsError}</p>}

              {/* Results List */}
              <div>
                <p className="mb-2 text-xs font-semibold text-neutral-500 uppercase">
                  {query.trim() ? 'Hasil Pencarian Wilayah' : 'Pilihan Cepat Wilayah Lereng'}
                </p>
                <div className="space-y-2">
                  {results.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-neutral-300 p-4 text-center text-sm text-neutral-500">
                      Wilayah tidak ditemukan. Coba ketik nama kabupaten/kecamatan lain.
                    </p>
                  ) : (
                    results.map((loc, idx) => {
                      const isPicked =
                        picked && picked.lat === loc.lat && picked.lng === loc.lng;
                      return (
                        <button
                          key={`${loc.lat}-${loc.lng}-${idx}`}
                          type="button"
                          onClick={() => setPicked(loc)}
                          className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                            isPicked
                              ? 'border-[#263024] bg-[#FDFBED] ring-1 ring-[#263024]'
                              : 'border-[#E5E7E3] bg-white hover:border-neutral-400'
                          }`}
                        >
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F3DF7C] text-[#1F261E]">
                            <MapPin className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-[#1F261E]">{loc.name}</p>
                            <p className="mt-0.5 text-xs text-neutral-500">
                              Koordinat: {loc.lat}, {loc.lng}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Action Choice once user picks a location */}
              {picked && (
                <div className="rounded-2xl border border-[#263024]/20 bg-[#F8F9F7] p-4">
                  <p className="text-xs font-bold text-[#1F261E] sm:text-sm">
                    Lokasi dipilih: {picked.district || picked.city || picked.name}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    Pilih cara menerapkan lokasi baru ini:
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleConfirm('move')}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F3DF7C] px-4 py-3 text-xs font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065] sm:text-sm"
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                      <span>Pindah Lahan ke Sini</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleConfirm('add_new')}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#263024] px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-[#1A2218] sm:text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Tambah Blok Baru</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
