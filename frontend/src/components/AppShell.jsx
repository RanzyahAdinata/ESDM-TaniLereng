import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Map as MapIcon,
  ClipboardCheck,
  NotebookPen,
  FileSpreadsheet,
  HelpCircle,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import GuideModal from './GuideModal.jsx';
import ProfileModal from './ProfileModal.jsx';

const NAV_ITEMS = [
  { path: '/beranda', label: 'Beranda', icon: LayoutDashboard },
  { path: '/peta', label: 'Atur Lahan', icon: MapIcon },
  { path: '/cek-lahan', label: 'Cek Lahan', icon: ClipboardCheck },
  { path: '/catatan', label: 'Catatan', icon: NotebookPen },
  { path: '/ringkasan', label: 'Ringkasan', icon: FileSpreadsheet },
];

const REGISTER_GUIDE_TRIGGER_KEY = 'tanilereng_show_guide_after_register';
const LARGE_TEXT_KEY = 'tanilereng_large_text_v1';

export default function AppShell({ children, fullBleed = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { isOnline, magmaLoading } = useWorkspace();

  const [guideOpen, setGuideOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [largeText, setLargeText] = useState(
    () => localStorage.getItem(LARGE_TEXT_KEY) === '1'
  );

  // Sync accessible Large Text mode (A+) on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('text-scale-large');
      localStorage.setItem(LARGE_TEXT_KEY, '1');
    } else {
      root.classList.remove('text-scale-large');
      localStorage.setItem(LARGE_TEXT_KEY, '0');
    }
  }, [largeText]);

  // Show page scrollbar ONLY while user is actively scrolling (auto-hide when idle)
  useEffect(() => {
    let scrollTimer = null;
    function handleWindowScroll() {
      document.documentElement.classList.add('is-scrolling');
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        document.documentElement.classList.remove('is-scrolling');
      }, 850);
    }
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleWindowScroll);
      if (scrollTimer) clearTimeout(scrollTimer);
      document.documentElement.classList.remove('is-scrolling');
    };
  }, []);

  // Auto-open Guide Book ONLY once right after first-time account registration
  useEffect(() => {
    if (localStorage.getItem(REGISTER_GUIDE_TRIGGER_KEY) === '1') {
      const timer = setTimeout(() => {
        setGuideOpen(true);
        localStorage.removeItem(REGISTER_GUIDE_TRIGGER_KEY);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, []);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div
      className={`flex w-full max-w-full flex-col overflow-x-clip bg-[#F8F9F7] text-[#1F261E] ${
        fullBleed ? 'min-h-dvh lg:h-dvh lg:overflow-hidden' : 'min-h-dvh'
      }`}
    >
      {/* Top Bar (matches all 5 UI reference screens) */}
      <header className="sticky top-0 z-[800] w-full border-b border-[#E5E7E3] bg-white/95 backdrop-blur print:hidden">
        {/* Non-intrusive 2.5px live refresh progress bar */}
        <AnimatePresence>
          {magmaLoading && (
            <motion.div
              key="top-refresh-bar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden bg-[#ECEEE9]"
            >
              <div className="animate-top-bar h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#6B855D] to-[#F3DF7C]" />
            </motion.div>
          )}
        </AnimatePresence>
        <div className="relative mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-2.5 sm:px-5 lg:px-6">
          {/* Left: TaniLereng Logo */}
          <Link to="/beranda" className="inline-flex shrink-0 items-center focus:outline-none">
            <img
              src="/assets/logo-tanilereng.png"
              alt="TaniLereng"
              className="h-6 w-auto object-contain sm:h-7.5 lg:h-9"
            />
          </Link>

          {/* Center: Dark Olive Pill Navigation (Tablet & A+ safe — never overlaps logo or right controls) */}
          <nav
            aria-label="Navigasi utama"
            className={`hidden items-center gap-0.5 rounded-full bg-[#263024] p-1 shadow-xs md:flex lg:gap-1 lg:p-1.5 ${
              largeText
                ? 'mx-auto shrink-0'
                : 'xl:absolute xl:left-1/2 xl:-translate-x-1/2'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path === '/beranda' && location.pathname === '/dashboard');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative whitespace-nowrap rounded-full font-semibold transition-colors ${
                    largeText
                      ? 'px-2.5 py-1.5 text-[11.5px] lg:px-3.5 lg:text-xs'
                      : 'px-2.5 py-1.5 text-[11.5px] lg:px-4 lg:text-sm'
                  } ${
                    isActive ? 'text-[#1F261E]' : 'text-neutral-200 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#F3DF7C]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Online/Offline Status, Panduan/Tentang, User */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div
              title={
                isOnline
                  ? 'Terhubung ke internet (data MAGMA & sinkronisasi aktif)'
                  : 'Mode luring — menggunakan data tersimpan di perangkat'
              }
              className={`inline-flex h-8 items-center gap-1 rounded-full border px-2 text-[11px] font-semibold sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs ${
                isOnline
                  ? 'border-[#E2E5DF] bg-white text-[#263024]'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {isOnline ? (
                <span className="h-2 w-2 shrink-0 rounded-xs bg-[#F3DF7C] ring-1 ring-[#263024]/50" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" />
              )}
              <span className="md:hidden lg:inline">{isOnline ? 'Online' : 'Luring'}</span>
            </div>

            <button
              type="button"
              onClick={() => setLargeText((prev) => !prev)}
              className={`inline-flex h-8 cursor-pointer items-center justify-center rounded-full border px-2 text-[11px] font-bold transition-colors sm:h-9 sm:px-3 sm:text-xs ${
                largeText
                  ? 'border-[#263024] bg-[#F3DF7C] text-[#1F261E]'
                  : 'border-[#E2E5DF] bg-white text-[#263024] hover:bg-[#F3F5F1]'
              }`}
              title={largeText ? 'Kembalikan ukuran huruf normal' : 'Perbesar ukuran huruf (ramah lansia)'}
            >
              <span>A+</span>
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E2E5DF] bg-white text-xs font-semibold text-[#263024] transition-colors hover:bg-[#F3F5F1] sm:h-9 sm:w-auto sm:px-3"
              title="Panduan Penggunaan & Tentang TaniLereng"
            >
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span className={largeText ? 'hidden 2xl:inline' : 'hidden xl:inline'}>Panduan</span>
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                title={`Pengaturan Profil (${user?.fullName || 'Akun'})`}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E2E5DF] bg-white p-0.5 text-xs font-semibold text-[#1F261E] transition-colors hover:bg-[#F3F5F1] sm:h-9 sm:w-9 ${
                  largeText
                    ? '2xl:w-auto 2xl:py-1 2xl:pr-3 2xl:pl-1'
                    : 'xl:w-auto xl:py-1 xl:pr-3 xl:pl-1'
                }`}
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName || 'Profil'}
                    className="h-6.5 w-6.5 rounded-full object-cover sm:h-7 sm:w-7"
                  />
                ) : (
                  <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[#6B855D] text-[11px] font-bold text-white sm:h-7 sm:w-7">
                    {(user?.fullName || 'U').trim().slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span
                  className={`max-w-[96px] truncate ${
                    largeText ? 'hidden 2xl:inline' : 'hidden xl:inline'
                  }`}
                >
                  {user?.fullName}
                </span>
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex h-8 items-center rounded-full bg-[#263024] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1B231A] sm:h-9 sm:px-3.5 sm:text-xs"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`app-content-scale min-w-0 w-full flex-1 ${
          fullBleed ? 'flex min-h-0 flex-col lg:overflow-hidden' : 'pb-20 md:pb-6 print:pb-0'
        }`}
      >
        {children}
      </main>

      {/* Standard Footer for non-full-bleed pages */}
      {!fullBleed && (
        <footer className="hidden border-t border-[#E5E7E3] bg-white py-3 text-center text-xs text-neutral-500 md:block print:hidden">
          Sumber data resmi: <strong>MAGMA Indonesia, PVMBG</strong> | Bukan kanal peringatan resmi
          PVMBG.
        </footer>
      )}

      {/* Mobile Bottom Navigation Bar (5 Tabs, min 48px touch target) */}
      <nav
        aria-label="Navigasi bawah mobile"
        className="fixed right-0 bottom-0 left-0 z-[800] border-t border-[#E5E7E3] bg-white/95 backdrop-blur md:hidden print:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path === '/beranda' && location.pathname === '/dashboard');
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex min-h-[60px] flex-col items-center justify-center gap-1 px-0.5 py-1.5 text-[11px] font-semibold leading-tight transition-colors ${
                  isActive ? 'text-[#263024]' : 'text-neutral-600'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[#F3DF7C] text-[#1F261E]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Onboarding Guide & About Modal */}
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {/* User Profile & Password Settings Modal */}
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onLogout={handleLogout}
      />
    </div>
  );
}
