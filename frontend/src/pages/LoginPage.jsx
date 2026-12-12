import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';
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
    <PageTransition className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-4 py-10 sm:px-6">
      {/* Subtle Ambient Background Accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#2E7D2B]/6 blur-3xl" />
        <div className="absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-[#EAE08D]/25 blur-3xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-[460px] flex-col items-center">
        {/* Centered TaniLereng Logo */}
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-7"
        >
          <Link to="/" className="inline-block focus:outline-none">
            <img
              src="/assets/logo-tanilereng.png"
              alt="TaniLereng"
              className="h-11 w-auto object-contain sm:h-12"
            />
          </Link>
        </motion.div>

        {/* Login Card (faithful to mockup) */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="w-full rounded-[24px] border border-neutral-300/90 bg-white px-6 py-8 shadow-[0_14px_40px_-18px_rgba(0,0,0,0.08)] sm:px-10 sm:py-10"
        >
          <h1 className="text-center text-3xl font-bold tracking-tight text-[#242624] sm:text-[34px]">
            Login
          </h1>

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

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {/* Email Field */}
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-neutral-400" />
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-xl border border-neutral-300 bg-white py-3.5 pr-4 pl-12 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#6B855D] focus:ring-3 focus:ring-[#6B855D]/20 focus:outline-none"
              />
            </div>

            {/* Password Field */}
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-neutral-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-neutral-300 bg-white py-3.5 pr-12 pl-12 text-sm text-neutral-900 placeholder:text-neutral-400 transition-all focus:border-[#6B855D] focus:ring-3 focus:ring-[#6B855D]/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-3.5 -translate-y-1/2 rounded-lg p-1 text-neutral-400 transition-colors hover:text-neutral-600"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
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
                  Remember me
                </span>
              </label>
            </div>

            {/* Primary CTA: Masuk */}
            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{ scale: submitting ? 1 : 1.01 }}
              whileTap={{ scale: submitting ? 1 : 0.985 }}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6B855D] py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#5A724E] disabled:cursor-not-allowed disabled:opacity-65 sm:text-base"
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
                className="flex w-full items-center justify-center rounded-xl border-2 border-[#EAE08D] bg-white py-3.5 text-sm font-semibold text-[#242624] transition-colors hover:bg-[#FDFBED] sm:text-base"
              >
                Saya Belum Memiliki Akun
              </motion.span>
            </Link>
          </form>

          {/* Terms Footer Inside Card */}
          <p className="mt-5 text-center text-[11px] leading-relaxed text-neutral-500 sm:text-xs">
            Dengan mendaftar, Anda menyetujui{' '}
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="cursor-pointer font-semibold text-[#C8B838] underline-offset-2 transition-colors hover:text-[#9E8F20] hover:underline"
            >
              Syarat dan Ketentuan
            </button>{' '}
            kami.
          </p>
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
