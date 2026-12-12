import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Check,
  CheckCircle2,
} from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';
import AuthBackdrop from '../components/AuthBackdrop.jsx';
import TermsModal from '../components/TermsModal.jsx';
import AttributionBadge from '../components/AttributionBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { REGION_PRESETS } from '../data/regionPresets.js';
import { searchIndonesiaLocations } from '../services/api.js';

const QUICK_REGIONS = REGION_PRESETS.map((p) => ({
  key: p.key,
  shortName: p.shortName,
  name: p.name,
  district: p.district,
  city: p.city,
  province: p.province,
  lat: p.lat,
  lng: p.lng,
}));

const PENDING_REGION_KEY = 'tanilereng_pending_initial_region';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    farmLocation: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [termsOpen, setTermsOpen] = useState(false);

  // Region autocomplete state (same dataset & live search as LocationSwitcherModal)
  const regionBoxRef = useRef(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [regionDropdownOpen, setRegionDropdownOpen] = useState(false);
  const [regionSuggestions, setRegionSuggestions] = useState(QUICK_REGIONS);
  const [searchingRegion, setSearchingRegion] = useState(false);

  // Close region suggestion dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(event) {
      if (regionBoxRef.current && !regionBoxRef.current.contains(event.target)) {
        setRegionDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Live autocomplete per keystroke: instant preset match + 300ms debounced Indonesia search
  useEffect(() => {
    if (!regionDropdownOpen) return;

    const trimmed = form.farmLocation.trim();
    if (!trimmed) {
      setRegionSuggestions(QUICK_REGIONS);
      setSearchingRegion(false);
      return;
    }

    const lower = trimmed.toLowerCase();
    const localMatches = QUICK_REGIONS.filter(
      (a) =>
        a.name.toLowerCase().includes(lower) ||
        a.district.toLowerCase().includes(lower) ||
        a.city.toLowerCase().includes(lower) ||
        a.province.toLowerCase().includes(lower)
    );

    setRegionSuggestions(localMatches);

    if (trimmed.length < 2) {
      setSearchingRegion(false);
      return;
    }

    let cancelled = false;
    setSearchingRegion(true);

    const timer = setTimeout(async () => {
      try {
        const res = await searchIndonesiaLocations(trimmed);
        if (cancelled) return;
        const remote = Array.isArray(res?.results) ? res.results : [];
        const seen = new Set(localMatches.map((m) => `${m.lat.toFixed(2)},${m.lng.toFixed(2)}`));
        const uniqueRemote = remote.filter((r) => {
          const k = `${Number(r.lat).toFixed(2)},${Number(r.lng).toFixed(2)}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        setRegionSuggestions([...localMatches, ...uniqueRemote].slice(0, 7));
      } catch {
        if (!cancelled) setRegionSuggestions(localMatches);
      } finally {
        if (!cancelled) setSearchingRegion(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.farmLocation, regionDropdownOpen]);

  function handleSelectRegion(item) {
    const label = [item.district || item.name, item.city, item.province]
      .filter(Boolean)
      .join(', ');
    setSelectedRegion(item);
    setForm((prev) => ({ ...prev, farmLocation: label || item.name }));
    setRegionDropdownOpen(false);
  }

  const passwordChecks = useMemo(() => {
    const pwd = form.password;
    return {
      minLength: pwd.length >= 8,
      hasLetter: /[A-Za-z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
    };
  }, [form.password]);

  const strengthScore =
    Number(passwordChecks.minLength) +
    Number(passwordChecks.hasLetter) +
    Number(passwordChecks.hasNumber);

  const passwordsMatch =
    form.confirmPassword.length > 0 && form.password === form.confirmPassword;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (!form.acceptTerms) {
      setError('Silakan setujui Syarat dan Ketentuan terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      // Resolve initial region from suggestion pick or typed text before entering /beranda
      let initialRegion = selectedRegion;
      const typedLocation = form.farmLocation.trim();
      if (!initialRegion && typedLocation) {
        const lower = typedLocation.toLowerCase();
        initialRegion =
          QUICK_REGIONS.find(
            (a) =>
              a.name.toLowerCase().includes(lower) ||
              a.district.toLowerCase().includes(lower) ||
              a.city.toLowerCase().includes(lower)
          ) || null;
        if (!initialRegion) {
          try {
            const res = await searchIndonesiaLocations(typedLocation);
            if (Array.isArray(res?.results) && res.results.length > 0) {
              initialRegion = res.results[0];
            }
          } catch {
            // Proceed gracefully if offline
          }
        }
      }

      if (initialRegion) {
        localStorage.setItem(PENDING_REGION_KEY, JSON.stringify(initialRegion));
      } else {
        localStorage.removeItem(PENDING_REGION_KEY);
      }

      await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        farmLocation: typedLocation,
        password: form.password,
        acceptTerms: true,
      });
      // Trigger one-time Guide Book popup right after first account registration
      localStorage.setItem('tanilereng_show_guide_after_register', '1');
      navigate('/beranda', { replace: true });
    } catch (err) {
      localStorage.removeItem(PENDING_REGION_KEY);
      setError(err.message || 'Registrasi gagal. Mohon periksa kembali data Anda.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3 pr-4 pl-11 text-sm text-[#1F261E] placeholder:text-neutral-400 transition-all focus:border-[#6B855D] focus:bg-white focus:ring-4 focus:ring-[#6B855D]/15 focus:outline-none';

  return (
    <PageTransition className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <AuthBackdrop />

      <div className="relative z-10 flex w-full max-w-[560px] flex-col items-center">
        {/* Centered Logo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-5"
        >
          <Link to="/" className="inline-block focus:outline-none">
            <img
              src="/assets/logo-tanilereng.png"
              alt="TaniLereng"
              className="h-11 w-auto object-contain drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)] sm:h-12"
            />
          </Link>
        </motion.div>

        {/* Frosted Elevated Register Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="w-full overflow-visible rounded-[28px] border border-white/85 bg-white/94 shadow-[0_24px_60px_-18px_rgba(28,42,26,0.22)] ring-1 ring-[#263024]/8 backdrop-blur-xl"
        >
          <div className="px-6 py-7 sm:px-10 sm:py-8">
            <div className="text-center">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#1F261E] sm:text-[32px]">
                Register
              </h1>
              <p className="mt-1.5 text-xs text-neutral-500 sm:text-sm">
                Buat akun TaniLereng untuk memantau informasi gerakan tanah &amp; kesiapsiagaan
                kebun Anda.
              </p>
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Full Name */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Nama Lengkap <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    name="fullName"
                    autoComplete="name"
                    required
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Responsive 2-column Row: Phone & Farm Location */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                    No. HP / WhatsApp{' '}
                    <span className="font-normal text-neutral-400">(Opsional)</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div ref={regionBoxRef} className="relative">
                  <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                    Wilayah Lereng <span className="font-normal text-neutral-400">(Opsional)</span>
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      name="farmLocation"
                      autoComplete="off"
                      value={form.farmLocation}
                      onFocus={() => setRegionDropdownOpen(true)}
                      onChange={(e) => {
                        setSelectedRegion(null);
                        updateField('farmLocation', e.target.value);
                        setRegionDropdownOpen(true);
                      }}
                      placeholder="Ketik kec./kab. (cth: Lembang)"
                      className={`${inputClass} ${selectedRegion ? 'pr-9' : ''}`}
                    />
                    {selectedRegion && (
                      <CheckCircle2
                        title="Wilayah lereng terpilih"
                        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#4E6642]"
                      />
                    )}
                  </div>

                  {/* Live Region Suggestion Dropdown */}
                  <AnimatePresence>
                    {regionDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 left-0 z-50 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-[#DCE2D8] bg-white p-1.5 shadow-xl"
                      >
                        <div className="flex items-center justify-between px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-neutral-400">
                          <span>
                            {form.farmLocation.trim()
                              ? 'Hasil Pencarian Wilayah'
                              : 'Wilayah Lereng Populer'}
                          </span>
                          {searchingRegion && (
                            <Loader2 className="h-3 w-3 animate-spin text-[#6B855D]" />
                          )}
                        </div>

                        {regionSuggestions.length === 0 && !searchingRegion ? (
                          <p className="px-3 py-2.5 text-xs text-neutral-500">
                            Wilayah tidak ditemukan. Coba ketik nama kecamatan atau kabupaten lain.
                          </p>
                        ) : (
                          <div className="space-y-0.5">
                            {regionSuggestions.map((item, idx) => (
                              <button
                                key={item.key || `${item.lat}-${item.lng}-${idx}`}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleSelectRegion(item);
                                }}
                                className="flex w-full cursor-pointer items-start gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#F3F6F1]"
                              >
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-bold text-[#1F261E]">
                                    {item.district || item.shortName || item.name}
                                  </p>
                                  <p className="truncate text-[11px] text-neutral-500">
                                    {[item.city, item.province].filter(Boolean).join(', ') ||
                                      item.name}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Kata Sandi <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="new-password"
                    required
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Minimal 8 karakter (huruf & angka)"
                    className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3 pr-11 pl-11 text-sm text-[#1F261E] placeholder:text-neutral-400 transition-all focus:border-[#6B855D] focus:bg-white focus:ring-4 focus:ring-[#6B855D]/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-400 hover:text-neutral-600"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {form.password.length > 0 && (
                  <div className="mt-2.5 space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 rounded-full transition-colors duration-300 ${
                            strengthScore >= level
                              ? strengthScore === 3
                                ? 'bg-[#6B855D]'
                                : strengthScore === 2
                                  ? 'bg-amber-400'
                                  : 'bg-red-400'
                              : 'bg-neutral-200'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px]">
                      <RequirementPill met={passwordChecks.minLength} label="Min. 8 karakter" />
                      <RequirementPill met={passwordChecks.hasLetter} label="Huruf" />
                      <RequirementPill met={passwordChecks.hasNumber} label="Angka" />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Konfirmasi Kata Sandi <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className={`w-full rounded-xl border bg-[#FAFBF9] py-3 pr-11 pl-11 text-sm text-[#1F261E] placeholder:text-neutral-400 transition-all focus:bg-white focus:ring-4 focus:outline-none ${
                      form.confirmPassword.length > 0 && !passwordsMatch
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                        : 'border-[#D8DFD4] focus:border-[#6B855D] focus:ring-[#6B855D]/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-400 hover:text-neutral-600"
                    aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Lihat konfirmasi'}
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
                {form.confirmPassword.length > 0 && !passwordsMatch && (
                  <p className="mt-1 text-[11px] text-red-600">Kata sandi belum cocok.</p>
                )}
              </div>

              {/* Terms Checkbox */}
              <label className="flex cursor-pointer items-start gap-2.5 pt-1 select-none">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={(e) => updateField('acceptTerms', e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#6B855D] focus:ring-[#6B855D]"
                />
                <span className="text-xs leading-relaxed text-neutral-600">
                  Saya menyetujui{' '}
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="cursor-pointer font-semibold text-[#5A724E] underline-offset-2 hover:text-[#3E5235] hover:underline"
                  >
                    Syarat dan Ketentuan
                  </button>{' '}
                  serta memahami bahwa TaniLereng bukan kanal peringatan resmi PVMBG.
                </span>
              </label>

              {/* Primary CTA */}
              <motion.button
                type="submit"
                disabled={submitting}
                whileHover={{ scale: submitting ? 1 : 1.01, y: submitting ? 0 : -1 }}
                whileTap={{ scale: submitting ? 1 : 0.985 }}
                className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B855D] py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(90,114,78,0.65)] transition-colors hover:bg-[#5A724E] disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Mendaftarkan Akun...</span>
                  </>
                ) : (
                  <span>Daftar Sekarang</span>
                )}
              </motion.button>

              {/* Secondary CTA: Back to Login */}
              <Link to="/login" className="block">
                <motion.span
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  className="flex w-full items-center justify-center rounded-xl border-2 border-[#F4D03F] bg-[#FFFDF2] py-3.5 text-sm font-bold text-[#1F261E] transition-colors hover:bg-[#FEF7CF] sm:text-base"
                >
                  Sudah Memiliki Akun? Masuk
                </motion.span>
              </Link>
            </form>
          </div>
        </motion.div>

        {/* Refined Hackathon Attribution Pill Below Card */}
        <div className="mt-5 flex justify-center">
          <AttributionBadge variant="overlay" />
        </div>
      </div>

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
    </PageTransition>
  );
}

function RequirementPill({ met, label }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition-colors ${
        met ? 'bg-[#F0F4EE] text-[#5A724E]' : 'bg-neutral-100 text-neutral-500'
      }`}
    >
      <Check className={`h-3 w-3 ${met ? 'opacity-100' : 'opacity-40'}`} />
      {label}
    </span>
  );
}
