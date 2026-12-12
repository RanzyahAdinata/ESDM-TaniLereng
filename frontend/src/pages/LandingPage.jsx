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

export default function LandingPage() {
  return (
    <PageTransition className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-gradient-to-b from-[#6DB4FF] via-[#A9D5FF] to-[#E6F4FF] md:h-[100dvh]">
      {/* Layer 1: Soft Drifting Clouds */}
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
          animate={{ x: [-10, 14, -10] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="block w-full min-w-[780px] scale-[1.03] select-none object-cover object-top md:min-w-full"
        />
      </motion.div>

      {/* Layer 2: Warm Sun & Diagonal Sunrays (Top-Left) */}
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
          animate={{ opacity: [0.9, 1, 0.9], scale: [1, 1.022, 1] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: 'top left' }}
          className="block w-full min-w-[720px] select-none object-cover object-top md:min-w-full"
        />
      </motion.div>

      {/* Layer 3: Gliding Birds in Upper Sky */}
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
          animate={{ y: [0, -7, 2, 0], x: [0, 8, -4, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="mx-auto block w-full max-w-[1480px] select-none object-contain"
        />
      </motion.div>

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

      {/* Layer 5: Terraced Farmland & Golden Rice Stalks (Ground) */}
      <motion.div
        initial={{ opacity: 0, y: 42 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.82, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] w-full overflow-hidden"
      >
        <motion.img
          src="/assets/landing-ground.png"
          alt="Ilustrasi lahan pertanian lereng dengan tanaman padi"
          animate={{ scaleY: [1, 1.018, 1] }}
          transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: 'bottom center' }}
          className="block w-full min-w-[700px] select-none object-cover object-bottom md:min-w-full"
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
                className="inline-flex items-center gap-3.5 rounded-full bg-[#F3DF7C] py-2.5 pr-2.5 pl-6 text-sm font-semibold text-[#1F261E] shadow-[0_8px_22px_-6px_rgba(140,122,28,0.5)] transition-colors group-hover:bg-[#E7D065] sm:py-3 sm:pr-3 sm:pl-7 sm:text-base"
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
              scaleY: [1, 1.014, 1],
              rotate: [-0.5, 0.8, -0.5],
            }}
            transition={{
              duration: 5.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: 'bottom center' }}
            className="block w-full select-none object-contain object-bottom drop-shadow-[0_12px_22px_rgba(31,38,30,0.18)]"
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
            scaleY: [1, 1.014, 1],
            rotate: [-0.5, 0.8, -0.5],
          }}
          transition={{
            duration: 5.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{ transformOrigin: 'bottom center' }}
          className="block h-[74vh] max-h-[820px] w-auto select-none object-contain object-bottom drop-shadow-[0_14px_26px_rgba(31,38,30,0.16)] lg:h-[82vh] xl:h-[85vh]"
        />
      </motion.div>

      {/* Refined Mandatory Attribution Pill Tucked Neatly at Bottom-Left */}
      <div className="pointer-events-auto absolute right-0 bottom-3 left-0 z-30 flex justify-center px-4 md:right-auto md:bottom-4 md:left-6 md:justify-start md:px-0 lg:bottom-5 lg:left-10">
        <AttributionBadge variant="overlay" />
      </div>
    </PageTransition>
  );
}
