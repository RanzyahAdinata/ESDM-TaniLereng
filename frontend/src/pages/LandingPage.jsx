import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';
import AttributionBadge from '../components/AttributionBadge.jsx';

const containerStagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.11,
      delayChildren: 0.1,
    },
  },
};

const fadeUpItem = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.56,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const SUNLIT_MOTES = [
  { id: 1, top: '26%', left: '22%', size: 6, delay: 0, duration: 9 },
  { id: 2, top: '42%', left: '34%', size: 5, delay: 1.8, duration: 11 },
  { id: 3, top: '34%', left: '48%', size: 7, delay: 0.9, duration: 10 },
  { id: 4, top: '54%', left: '42%', size: 5, delay: 2.6, duration: 12 },
  { id: 5, top: '48%', left: '28%', size: 4, delay: 3.4, duration: 9.5 },
];

export default function LandingPage() {
  return (
    <PageTransition className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#69B1FF] via-[#A6D4FF] to-[#E6F4FF] md:h-[100dvh]">
      {/* Layer 1A: Distant Parallax Cloud Drift (subtle depth echo) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] w-full overflow-hidden opacity-35">
        <motion.img
          src="/assets/landing-cloud.png"
          alt=""
          aria-hidden="true"
          animate={{ x: ['2.5%', '-2.5%', '2.5%'], y: [0, -5, 0] }}
          transition={{ duration: 42, repeat: Infinity, ease: 'easeInOut' }}
          className="block w-full min-w-[820px] scale-[1.08] select-none object-cover object-top will-change-transform md:min-w-full"
        />
      </div>

      {/* Layer 1B: Main Soft Realistic Drifting Clouds */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 top-0 z-[2] w-full overflow-hidden"
      >
        <motion.img
          src="/assets/landing-cloud.png"
          alt=""
          aria-hidden="true"
          animate={{ x: ['-2.5%', '2.8%', '-2.5%'], y: [0, 4, 0] }}
          transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
          className="block w-full min-w-[800px] scale-[1.06] select-none object-cover object-top will-change-transform md:min-w-full"
        />
      </motion.div>

      {/* Layer 2A: Warm Pulsing Solar Halo + Volumetric Shimmering Sunbeams */}
      <div className="pointer-events-none absolute inset-0 z-[3] overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.72, 0.45] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#FFF4B8] blur-3xl will-change-transform sm:h-[420px] sm:w-[420px]"
        />
        <motion.div
          animate={{ rotate: [-2, 3, -2], opacity: [0.16, 0.36, 0.16] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '0% 0%' }}
          className="absolute -top-10 -left-10 h-[120vh] w-[52vw] -rotate-[32deg] bg-gradient-to-b from-[#FFF9D6]/70 via-[#FFF9D6]/20 to-transparent blur-2xl will-change-transform"
        />
        <motion.div
          animate={{ rotate: [2.5, -2, 2.5], opacity: [0.12, 0.3, 0.12] }}
          transition={{ duration: 11.5, delay: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '0% 0%' }}
          className="absolute -top-6 left-[6%] h-[115vh] w-[36vw] -rotate-[44deg] bg-gradient-to-b from-[#FFF9D6]/60 via-[#FFF9D6]/15 to-transparent blur-2xl will-change-transform"
        />
      </div>

      {/* Layer 2B: Illustrated Sun & Diagonal Sunrays (Top-Left) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 top-0 z-[4] w-full overflow-hidden"
      >
        <motion.img
          src="/assets/landing-sun.png"
          alt=""
          aria-hidden="true"
          animate={{
            opacity: [0.85, 1, 0.85],
            scale: [1, 1.04, 1],
            rotate: [-0.6, 1.0, -0.6],
          }}
          transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: 'top left' }}
          className="block w-full min-w-[720px] select-none object-cover object-top will-change-transform md:min-w-full"
        />
      </motion.div>

      {/* Layer 3A: Gliding Illustrated Birds Flock */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 top-[6%] z-[6] px-4 sm:top-[7%] sm:px-10"
      >
        <motion.img
          src="/assets/landing-birds.png"
          alt=""
          aria-hidden="true"
          animate={{
            x: [-16, 20, -10, 14, -16],
            y: [0, -11, 3, -7, 0],
            rotate: [-1.2, 1.5, -0.6, 1.0, -1.2],
          }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="mx-auto block w-full max-w-[1480px] select-none object-contain will-change-transform"
        />
      </motion.div>

      {/* Layer 3B: Live Soaring Ambient Birds Gliding Across Sky */}
      <div className="pointer-events-none absolute inset-x-0 top-[10%] z-[7] hidden overflow-hidden md:block">
        <motion.div
          animate={{ x: ['-8vw', '108vw'], y: [0, -18, 6, -12, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          className="flex items-center gap-6 will-change-transform"
        >
          <svg
            width="28"
            height="14"
            viewBox="0 0 28 14"
            fill="none"
            className="animate-bird-wing text-[#263024]/70"
          >
            <path
              d="M1 10 C6 2, 11 2, 14 9 C17 2, 22 2, 27 10"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </svg>
          <svg
            width="20"
            height="10"
            viewBox="0 0 28 14"
            fill="none"
            style={{ animationDelay: '0.35s' }}
            className="animate-bird-wing mt-4 text-[#263024]/55"
          >
            <path
              d="M1 10 C6 2, 11 2, 14 9 C17 2, 22 2, 27 10"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
      </div>

      {/* Sunlit Morning Breeze Motes */}
      <div className="pointer-events-none absolute inset-0 z-[9] hidden overflow-hidden md:block">
        {SUNLIT_MOTES.map((m) => (
          <motion.span
            key={m.id}
            style={{ top: m.top, left: m.left, width: m.size, height: m.size }}
            animate={{
              x: [0, 26, -10, 0],
              y: [0, -22, -8, 0],
              opacity: [0.15, 0.7, 0.2, 0.15],
            }}
            transition={{
              duration: m.duration,
              delay: m.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute rounded-full bg-[#FFFCE0] shadow-[0_0_8px_rgba(255,248,185,0.9)] will-change-transform"
          />
        ))}
      </div>

      {/* Layer 4: Layered Green Hills (Mountain) */}
      <motion.div
        initial={{ opacity: 0, y: 36 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[8] w-full overflow-hidden"
      >
        <img
          src="/assets/landing-mountain.png"
          alt=""
          aria-hidden="true"
          className="block w-full min-w-[720px] select-none object-cover object-bottom md:min-w-full"
        />
      </motion.div>

      {/* Layer 5: Terraced Farmland & Golden Rice Stalks Swaying in Wind Breeze */}
      <motion.div
        initial={{ opacity: 0, y: 42 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.82, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] w-full overflow-hidden"
      >
        <motion.img
          src="/assets/landing-ground.png"
          alt="Ilustrasi lahan pertanian lereng dengan tanaman padi bergoyang"
          animate={{
            skewX: [-1.7, 2.0, -1.1, 1.5, -1.7],
            scaleY: [1, 1.022, 0.996, 1.015, 1],
            x: [-5, 6, -3, 4, -5],
          }}
          transition={{ duration: 7.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: 'bottom center' }}
          className="block w-full min-w-[720px] scale-x-[1.04] select-none object-cover object-bottom will-change-transform md:min-w-full"
        />
      </motion.div>

      {/* Top-Left Logo Only (Clean, matching mockup) */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-30 mx-auto flex w-full max-w-[1440px] items-center px-6 pt-6 sm:px-12 sm:pt-9 lg:px-20 lg:pt-10"
      >
        <Link to="/" className="inline-flex items-center focus:outline-none">
          <img
            src="/assets/logo-tanilereng.png"
            alt="TaniLereng"
            className="h-9 w-auto object-contain drop-shadow-[0_2px_8px_rgba(255,255,255,0.65)] sm:h-11 lg:h-12"
          />
        </Link>
      </motion.header>

      {/* Hero Copy (Left Side on Desktop, Top on Mobile) */}
      <main className="relative z-30 mx-auto flex w-full max-w-[1440px] flex-1 items-start px-6 pt-10 sm:px-12 sm:pt-14 md:pt-16 lg:px-20 lg:pt-20 xl:pt-24">
        <motion.div
          variants={containerStagger}
          initial="hidden"
          animate="visible"
          className="flex max-w-xl flex-col items-start text-left md:w-[50%] lg:w-[48%]"
        >
          <motion.h1
            variants={fadeUpItem}
            className="text-[38px] font-extrabold leading-[1.1] tracking-tight text-[#222622] drop-shadow-[0_2px_14px_rgba(255,255,255,0.55)] sm:text-5xl lg:text-[62px] xl:text-[68px]"
          >
            Jujur di Data,
            <br />
            Sigap di Lereng
          </motion.h1>

          <motion.p
            variants={fadeUpItem}
            className="mt-4 max-w-[440px] text-sm font-medium leading-relaxed text-[#263024]/90 drop-shadow-[0_1px_10px_rgba(255,255,255,0.75)] sm:mt-5 sm:text-base lg:text-[17px]"
          >
            Pantau peringatan longsor resmi dan catat kesiapsiagaan kebun pertanian lereng Anda.
          </motion.p>

          <motion.div variants={fadeUpItem} className="mt-6 sm:mt-7">
            <Link to="/login" className="group inline-block focus:outline-none">
              <motion.span
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                className="inline-flex items-center gap-3.5 rounded-full bg-[#F4D03F] py-2.5 pr-2.5 pl-6 text-sm font-bold text-[#1F261E] shadow-[0_10px_24px_-6px_rgba(196,154,18,0.65)] ring-1 ring-[#D9B11C]/40 transition-colors group-hover:bg-[#E8C12A] sm:py-3 sm:pr-3 sm:pl-7 sm:text-base"
              >
                <span>Mulai Sekarang</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F261E] shadow-xs transition-transform duration-300 group-hover:translate-x-1 sm:h-9 sm:w-9">
                  <ArrowRight className="h-4 w-4 sm:h-4.5 sm:w-4.5" strokeWidth={2.4} />
                </span>
              </motion.span>
            </Link>
          </motion.div>
        </motion.div>
      </main>

      {/* Mobile Mascot (Above Bottom Ground, Never Overlaps CTA) */}
      <div className="relative z-[18] mt-4 flex justify-center md:hidden">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-[275px] sm:w-[340px]"
        >
          <motion.img
            src="/assets/maskot-petani.png"
            alt="Maskot Petani TaniLereng menyapa"
            animate={{
              scaleY: [1, 1.013, 1],
              rotate: [-0.6, 1.0, -0.6],
              y: [0, -3, 0],
            }}
            transition={{
              duration: 5.4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: 'bottom center' }}
            className="block w-full select-none object-contain object-bottom drop-shadow-[0_12px_22px_rgba(31,38,30,0.18)] will-change-transform"
          />
        </motion.div>
      </div>

      {/* Desktop Mascot: Anchored Flush to Bottom Edge in Front of Hills & Ground */}
      <motion.div
        initial={{ opacity: 0, y: 55 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.82, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute right-[3%] bottom-0 z-[18] hidden md:block lg:right-[6%] xl:right-[8%]"
      >
        <motion.img
          src="/assets/maskot-petani.png"
          alt="Maskot Petani TaniLereng menyapa"
          animate={{
            scaleY: [1, 1.013, 1],
            rotate: [-0.6, 1.0, -0.6],
            y: [0, -4, 0],
          }}
          transition={{
            duration: 5.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{ transformOrigin: 'bottom center' }}
          className="block h-[74vh] max-h-[820px] w-auto select-none object-contain object-bottom drop-shadow-[0_14px_26px_rgba(31,38,30,0.16)] will-change-transform lg:h-[82vh] xl:h-[85vh]"
        />
      </motion.div>

      {/* Refined Mandatory Attribution Pill Tucked Neatly at Bottom-Left */}
      <div className="pointer-events-auto absolute right-0 bottom-3 left-0 z-30 flex justify-center px-4 md:right-auto md:bottom-4 md:left-6 md:justify-start md:px-0 lg:bottom-5 lg:left-10">
        <AttributionBadge variant="overlay" />
      </div>
    </PageTransition>
  );
}
