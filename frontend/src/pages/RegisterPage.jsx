import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';
import TermsModal from '../components/TermsModal.jsx';
import AttributionBadge from '../components/AttributionBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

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
      await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        farmLocation: form.farmLocation,
        password: form.password,
        acceptTerms: true,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registrasi gagal. Mohon periksa kembali data Anda.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageTransition className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-4 py-10 sm:px-6">
      {/* Subtle Ambient Background Accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#2E7D2B]/6 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#EAE08D]/25 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-[560px] flex-col items-center">
        {/* Centered Logo */}
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6"
        >
          <Link to="/" className="inline-block focus:outline-none">
            <img
              src="/assets/logo-tanilereng.png"
              alt="TaniLereng"
              className="h-11 w-auto object-contain sm:h-12"
            />
          </Link>
        </motion.div>

        {/* Register Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="w-full rounded-[24px] border border-neutral-300/90 bg-white px-6 py-8 shadow-[0_14px_40px_-18px_rgba(0,0,0,0.08)] sm:px-10 sm:py-9"
        >
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-[#242624] sm:text-[32px]">
              Register
            </h1>
            <p className="mt-1.5 text-xs text-neutral-500 sm:text-sm">
              Buat akun TaniLereng untuk memantau peringatan longsor &amp; kesiapsiagaan kebun Anda.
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
                  className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-4 pl-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#2E7D2B] focus:ring-3 focus:ring-[#2E7D2B]/15 focus:outline-none"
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
                  className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-4 pl-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#2E7D2B] focus:ring-3 focus:ring-[#2E7D2B]/15 focus:outline-none"
                />
              </div>
            </div>

            {/* Responsive 2-column Row: Phone & Farm Location */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  No. HP / WhatsApp <span className="font-normal text-neutral-400">(Opsional)</span>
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
                    className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-4 pl-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#2E7D2B] focus:ring-3 focus:ring-[#2E7D2B]/15 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Wilayah Lereng <span className="font-normal text-neutral-400">(Opsional)</span>
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    name="farmLocation"
                    value={form.farmLocation}
                    onChange={(e) => updateField('farmLocation', e.target.value)}
                    placeholder="cth: Lembang, Bandung"
                    className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-4 pl-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#2E7D2B] focus:ring-3 focus:ring-[#2E7D2B]/15 focus:outline-none"
                  />
                </div>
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
                  className="w-full rounded-xl border border-neutral-300 bg-white py-3 pr-11 pl-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#2E7D2B] focus:ring-3 focus:ring-[#2E7D2B]/15 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-lg p-1 text-neutral-400 hover:text-neutral-600"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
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
                              ? 'bg-[#2E7D2B]'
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
                  className={`w-full rounded-xl border bg-white py-3 pr-11 pl-11 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:ring-3 focus:outline-none ${
                    form.confirmPassword.length > 0 && !passwordsMatch
                      ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                      : 'border-neutral-300 focus:border-[#2E7D2B] focus:ring-[#2E7D2B]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-lg p-1 text-neutral-400 hover:text-neutral-600"
                  aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Lihat konfirmasi'}
                >
                  {showConfirm ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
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
                className="mt-0.5 h-4 w-4 rounded border-neutral-300 accent-[#2E7D2B] focus:ring-[#2E7D2B]"
              />
              <span className="text-xs leading-relaxed text-neutral-600">
                Saya menyetujui{' '}
                <button
                  type="button"
                  onClick={() => setTermsOpen(true)}
                  className="cursor-pointer font-semibold text-[#C8B838] underline-offset-2 hover:text-[#9E8F20] hover:underline"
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
              whileHover={{ scale: submitting ? 1 : 1.01 }}
              whileTap={{ scale: submitting ? 1 : 0.985 }}
              className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2E7D2B] py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#236120] disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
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
                className="flex w-full items-center justify-center rounded-xl border-2 border-[#EAE08D] bg-white py-3.5 text-sm font-semibold text-[#242624] transition-colors hover:bg-[#FDFBED] sm:text-base"
              >
                Sudah Memiliki Akun? Masuk
              </motion.span>
            </Link>
          </form>
        </motion.div>

        {/* Refined Hackathon Attribution Pill Below Card */}
        <div className="mt-6 flex justify-center">
          <AttributionBadge variant="subtle" />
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
        met ? 'bg-emerald-50 text-[#2E7D2B]' : 'bg-neutral-100 text-neutral-500'
      }`}
    >
      <Check className={`h-3 w-3 ${met ? 'opacity-100' : 'opacity-40'}`} />
      {label}
    </span>
  );
}
