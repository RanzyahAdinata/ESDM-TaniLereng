import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, MapPin, Crosshair, Loader2, ArrowRightLeft, Plus } from 'lucide-react';
import { searchIndonesiaLocations, reverseGeocodeLocation } from '../services/api.js';
import { REGION_PRESETS } from '../data/regionPresets.js';

const QUICK_AREAS = REGION_PRESETS.map((p) => ({
  key: p.key,
  shortName: p.shortName,
  name: p.name,
  district: p.district,
  city: p.city,
  province: p.province,
  lat: p.lat,
  lng: p.lng,
}));

export default function LocationSwitcherModal({ open, onClose, currentAreaLabel, onSelectLocation }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(QUICK_AREAS);
  const [searching, setSearching] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [applying, setApplying] = useState(false);
  const [picked, setPicked] = useState(null);
  const [gpsError, setGpsError] = useState('');

  useEffect(() => {
    if (!open) {
      setPicked(null);
      setQuery('');
      setResults(QUICK_AREAS);
      setGpsError('');
      setSearching(false);
      setLocatingGps(false);
      setApplying(false);
    }
  }, [open]);

  // Live autocomplete per keystroke: instant preset filter + 350ms debounced Indonesia search
  useEffect(() => {
    if (!open) return;

    const trimmed = query.trim();
    if (!trimmed) {
      setResults(QUICK_AREAS);
      setSearching(false);
      return;
    }

    const lower = trimmed.toLowerCase();
    const localMatches = QUICK_AREAS.filter(
      (a) =>
        a.name.toLowerCase().includes(lower) ||
        a.district.toLowerCase().includes(lower) ||
        a.city.toLowerCase().includes(lower) ||
        a.province.toLowerCase().includes(lower)
    );

    // Immediately show matching presets as user types each letter
    setResults(localMatches);

    if (trimmed.length < 2) {
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);

    const timer = setTimeout(async () => {
      try {
        const res = await searchIndonesiaLocations(trimmed);
        if (cancelled) return;
        const remote = Array.isArray(res?.results) ? res.results : [];
        // Deduplicate by approximate lat/lng while keeping preset matches on top
        const seen = new Set(localMatches.map((m) => `${m.lat.toFixed(2)},${m.lng.toFixed(2)}`));
        const uniqueRemote = remote.filter((r) => {
          const k = `${Number(r.lat).toFixed(2)},${Number(r.lng).toFixed(2)}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        setResults([...localMatches, ...uniqueRemote].slice(0, 8));
      } catch {
        if (!cancelled) setResults(localMatches);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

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
      }
    } catch {
      // Keep current filtered results
    } finally {
      setSearching(false);
    }
  }

  function requestPosition(options) {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  }

  async function handleUseGps() {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Perangkat atau browser ini tidak mendukung fitur GPS.');
      return;
    }

    setLocatingGps(true);
    try {
      let pos;
      try {
        pos = await requestPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      } catch (firstErr) {
        // If user explicitly denied permission, don't retry
        if (firstErr?.code === 1) throw firstErr;
        // Fallback for laptop/desktop Wi-Fi positioning
        pos = await requestPosition({
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 60000,
        });
      }

      const lat = Number(pos.coords.latitude.toFixed(5));
      const lng = Number(pos.coords.longitude.toFixed(5));
      const accuracyM = Math.round(pos.coords.accuracy || 0);

      // Validate Indonesia bounds
      if (lat < -11.5 || lat > 6.5 || lng < 94.5 || lng > 141.5) {
        setGpsError(
          `Titik GPS (${lat}, ${lng}) terdeteksi di luar wilayah Indonesia. Silakan cari nama daerah secara manual.`
        );
        return;
      }

      // Reverse geocode via backend (OpenStreetMap Nominatim) to get actual Kecamatan/Kabupaten
      let resolved = {
        name: `Lokasi GPS (${lat}, ${lng})`,
        district: 'Lokasi GPS',
        city: '',
        province: '',
        lat,
        lng,
      };
      try {
        const res = await reverseGeocodeLocation(lat, lng);
        if (res?.location) {
          resolved = res.location;
        }
      } catch {
        // Keep coordinate fallback if reverse geocode fails
      }

      const pickedLoc = { ...resolved, accuracy_m: accuracyM, fromGps: true };
      setPicked(pickedLoc);
      setResults((prev) => {
        const filtered = prev.filter((item) => !item.fromGps);
        return [pickedLoc, ...filtered];
      });
    } catch (err) {
      if (err?.code === 1) {
        setGpsError(
          'Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan browser Anda, atau cari nama kecamatan di kolom atas.'
        );
      } else if (err?.code === 3) {
        setGpsError('Waktu pencarian sinyal GPS habis. Coba lagi atau ketik nama wilayah di atas.');
      } else {
        setGpsError(
          'Sinyal lokasi perangkat belum tersedia. Pastikan GPS/Lokasi aktif atau cari nama wilayah secara manual.'
        );
      }
    } finally {
      setLocatingGps(false);
    }
  }

  async function handleConfirm(mode) {
    if (!picked || applying) return;
    setApplying(true);
    try {
      await onSelectLocation(picked, mode); // mode: 'move' | 'add_new'
      onClose();
    } finally {
      setApplying(false);
    }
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
              {/* Search Form with Live Autocomplete */}
              <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ketik kecamatan / kota (cth: Wonosobo, Lembang)..."
                    className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-9 pl-10 text-sm text-[#1F261E] placeholder:text-neutral-400 focus:border-[#263024] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-full p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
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
                disabled={locatingGps || applying}
                onClick={handleUseGps}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D9DDD7] bg-[#F8F9F7] py-2.5 text-sm font-semibold text-[#1F261E] transition-colors hover:bg-[#EFEFE9] disabled:opacity-60"
              >
                {locatingGps ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#2E7D2B]" />
                ) : (
                  <Crosshair className="h-4 w-4 text-[#2E7D2B]" />
                )}
                <span>
                  {locatingGps
                    ? 'Mendeteksi lokasi GPS akurat...'
                    : 'Pakai Lokasi GPS HP / Laptop Saya'}
                </span>
              </button>

              {gpsError && <p className="text-xs text-red-600">{gpsError}</p>}

              {/* Action Confirmation Card — Appears smoothly right below GPS button when a location is selected */}
              <AnimatePresence initial={false}>
                {picked && (
                  <motion.div
                    key="picked-location-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-2xl border border-[#263024]/25 bg-[#F7F9F4] p-4 shadow-2xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1F261E] sm:text-sm">
                            Lokasi dipilih: {picked.district || picked.city || picked.name}
                          </p>
                          {(picked.city || picked.province || picked.accuracy_m) && (
                            <p className="mt-0.5 text-xs font-medium text-[#4E6642]">
                              {[picked.city, picked.province].filter(Boolean).join(', ')}
                              {picked.accuracy_m ? ` • Akurasi GPS ±${picked.accuracy_m} m` : ''}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setPicked(null)}
                          aria-label="Batalkan pilihan lokasi"
                          className="cursor-pointer rounded-full p-1 text-neutral-400 hover:bg-neutral-200/70 hover:text-neutral-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-neutral-600">
                        <strong>Pindah Wilayah</strong> akan memperbarui daftar blok lahan pertanian
                        dan kontak setempat (BPBD, PPL, desa) ke daerah ini.
                      </p>
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={applying}
                          onClick={() => handleConfirm('move')}
                          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#F3DF7C] px-4 py-3 text-xs font-bold text-[#1F261E] transition-colors hover:bg-[#E7D065] disabled:opacity-60 sm:text-sm"
                        >
                          {applying ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ArrowRightLeft className="h-4 w-4" />
                          )}
                          <span>{applying ? 'Mencari Lahan...' : 'Pindah Wilayah ke Sini'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={applying}
                          onClick={() => handleConfirm('add_new')}
                          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#263024] px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-[#1A2218] disabled:opacity-60 sm:text-sm"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Tambah 1 Blok Saja</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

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
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
