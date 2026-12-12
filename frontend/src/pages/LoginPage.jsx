import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';
import AuthBackdrop from '../components/AuthBackdrop.jsx';
import TermsModal from '../components/TermsModal.jsx';
import AttributionBadge from '../components/AttributionBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [termsOpen, setTermsOpen] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password, rememberMe });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageTransition className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <AuthBackdrop />

      {/* Back to Landing Pill (Top-Left) */}
      <div className="fixed top-4 left-4 z-20 sm:top-6 sm:left-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/75 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#1F261E] shadow-xs backdrop-blur-md transition-colors hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Beranda</span>
        </Link>
      </div>

      <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center">
        {/* Centered TaniLereng Logo */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6"
        >
          <Link to="/" className="inline-block focus:outline-none">
            <img
              src="/assets/logo-tanilereng.png"
              alt="TaniLereng"
              className="h-11 w-auto object-contain drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)] sm:h-12"
            />
          </Link>
        </motion.div>

        {/* Frosted Elevated Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="w-full overflow-hidden rounded-[28px] border border-white/85 bg-white/94 shadow-[0_24px_60px_-18px_rgba(28,42,26,0.22)] ring-1 ring-[#263024]/8 backdrop-blur-xl"
        >
          {/* Subtle Signature Top Accent Strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#6B855D] via-[#89A579] to-[#F4D03F]" />

          <div className="px-6 py-8 sm:px-10 sm:py-9">
            <div className="text-center">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#1F261E] sm:text-[32px]">
                Login
              </h1>
              <p className="mt-1.5 text-xs text-neutral-500 sm:text-sm">
                Masuk untuk memantau zona gerakan tanah &amp; kesiapsiagaan kebun Anda.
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
              {/* Email Field */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3.5 pr-4 pl-11 text-sm text-[#1F261E] placeholder:text-neutral-400 transition-all focus:border-[#6B855D] focus:bg-white focus:ring-4 focus:ring-[#6B855D]/15 focus:outline-none"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl border border-[#D8DFD4] bg-[#FAFBF9] py-3.5 pr-12 pl-11 text-sm text-[#1F261E] placeholder:text-neutral-400 transition-all focus:border-[#6B855D] focus:bg-white focus:ring-4 focus:ring-[#6B855D]/15 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-400 transition-colors hover:text-neutral-600"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-neutral-300 accent-[#6B855D] focus:ring-[#6B855D]"
                  />
                  <span className="text-xs font-medium text-neutral-700 sm:text-sm">
                    Ingat saya di perangkat ini
                  </span>
                </label>
              </div>

              {/* Primary CTA: Masuk */}
              <motion.button
                type="submit"
                disabled={submitting}
                whileHover={{ scale: submitting ? 1 : 1.01, y: submitting ? 0 : -1 }}
                whileTap={{ scale: submitting ? 1 : 0.985 }}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B855D] py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(90,114,78,0.65)] transition-colors hover:bg-[#5A724E] disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <span>Masuk</span>
                )}
              </motion.button>

              {/* Secondary CTA: Saya Belum Memiliki Akun */}
              <Link to="/register" className="block">
                <motion.span
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.985 }}
                  className="flex w-full items-center justify-center rounded-xl border-2 border-[#F4D03F] bg-[#FFFDF2] py-3.5 text-sm font-bold text-[#1F261E] transition-colors hover:bg-[#FEF7CF] sm:text-base"
                >
                  Saya Belum Memiliki Akun
                </motion.span>
              </Link>
            </form>

            {/* Terms Footer Inside Card */}
            <p className="mt-5 text-center text-[11px] leading-relaxed text-neutral-500 sm:text-xs">
              Dengan masuk, Anda menyetujui{' '}
              <button
                type="button"
                onClick={() => setTermsOpen(true)}
                className="cursor-pointer font-semibold text-[#5A724E] underline-offset-2 transition-colors hover:text-[#3E5235] hover:underline"
              >
                Syarat dan Ketentuan
              </button>{' '}
              kami.
            </p>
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
