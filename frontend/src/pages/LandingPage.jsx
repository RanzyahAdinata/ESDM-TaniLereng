import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';

const floatingParticles = [
  { id: 1, size: 9, top: '18%', left: '46%', delay: 0, duration: 5.5, color: 'bg-[#EAE08D]/65' },
  { id: 2, size: 7, top: '34%', left: '50%', delay: 1.2, duration: 6.4, color: 'bg-[#2E7D2B]/20' },
  { id: 3, size: 11, top: '22%', right: '8%', delay: 0.6, duration: 7.0, color: 'bg-[#EAE08D]/55' },
  { id: 4, size: 8, top: '46%', left: '43%', delay: 1.8, duration: 5.8, color: 'bg-[#2E7D2B]/18' },
];

const containerStagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.08,
    },
  },
};

const fadeUpItem = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.58,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function LandingPage() {
  return (
    <PageTransition className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-white md:h-[100dvh]">
      {/* Subtle Ambient Background Glow & Floating Sunlit Particles */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.07, 1], opacity: [0.28, 0.42, 0.28] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#EAE08D]/25 blur-3xl sm:h-96 sm:w-96"
        />

        {floatingParticles.map((p) => (
          <motion.span
            key={p.id}
            style={{
              width: p.size,
              height: p.size,
              top: p.top,
              left: p.left,
              right: p.right,
            }}
            animate={{
              y: [0, -16, 0],
              x: [0, 7, -5, 0],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`absolute hidden rounded-full md:block ${p.color}`}
          />
        ))}
      </div>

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
            className="h-9 w-auto object-contain sm:h-11 lg:h-12"
          />
        </Link>
      </motion.header>

      {/* Hero Copy (Left Side on Desktop, Top on Mobile) */}
      <main className="relative z-30 mx-auto flex w-full max-w-[1440px] flex-1 items-start px-6 pt-8 sm:px-12 sm:pt-12 md:items-center md:pt-0 md:pb-24 lg:px-20 lg:pb-28">
        <motion.div
          variants={containerStagger}
          initial="hidden"
          animate="visible"
          className="flex max-w-xl flex-col items-start text-left md:w-[50%] lg:w-[48%]"
        >
          <motion.h1
            variants={fadeUpItem}
            className="text-[38px] font-extrabold leading-[1.12] tracking-tight text-[#242624] sm:text-5xl lg:text-[62px] xl:text-[68px]"
          >
            Jujur di Data,
            <br />
            Sigap di Lereng
          </motion.h1>

          <motion.p
            variants={fadeUpItem}
            className="mt-4 max-w-[440px] text-sm leading-relaxed text-neutral-700 sm:mt-5 sm:text-base lg:text-[17px]"
          >
            Pantau peringatan longsor resmi dan catat kesiapsiagaan kebun pertanian lereng Anda.
          </motion.p>

          <motion.div variants={fadeUpItem} className="mt-6 sm:mt-7">
            <Link to="/login" className="group inline-block focus:outline-none">
              <motion.span
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                className="inline-flex items-center gap-3.5 rounded-full bg-[#EAE08D] py-2.5 pr-2.5 pl-6 text-sm font-semibold text-[#242624] shadow-[0_6px_18px_-6px_rgba(180,165,50,0.55)] transition-colors group-hover:bg-[#E2D674] sm:py-3 sm:pr-3 sm:pl-7 sm:text-base"
              >
                <span>Mulai Sekarang</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#242624] shadow-xs transition-transform duration-300 group-hover:translate-x-1 sm:h-9 sm:w-9">
                  <ArrowRight className="h-4 w-4 sm:h-4.5 sm:w-4.5" strokeWidth={2.4} />
                </span>
              </motion.span>
            </Link>
          </motion.div>
        </motion.div>
      </main>

      {/* Mobile Mascot Spacer so mascot never overlaps hero CTA on short mobile screens */}
      <div className="relative z-20 mt-4 flex justify-center md:hidden">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-[280px] sm:w-[340px]"
        >
          <motion.img
            src="/assets/maskot-petani.png"
            alt="Maskot Petani TaniLereng menyapa"
            animate={{
              scaleY: [1, 1.016, 1],
              rotate: [-0.6, 0.9, -0.6],
            }}
            transition={{
              duration: 5.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: 'bottom center' }}
            className="block w-full select-none object-contain object-bottom drop-shadow-[0_12px_20px_rgba(36,38,36,0.12)]"
          />
        </motion.div>
      </div>

      {/* Desktop Mascot: Large & Firmly Anchored Flush to Bottom Edge (Overlapping Soil) */}
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute right-[3%] bottom-0 z-20 hidden md:block lg:right-[6%] xl:right-[8%]"
      >
        <motion.img
          src="/assets/maskot-petani.png"
          alt="Maskot Petani TaniLereng menyapa"
          animate={{
            scaleY: [1, 1.015, 1],
            rotate: [-0.6, 0.9, -0.6],
          }}
          transition={{
            duration: 5.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{ transformOrigin: 'bottom center' }}
          className="block h-[72vh] max-h-[820px] w-auto select-none object-contain object-bottom drop-shadow-[0_12px_24px_rgba(36,38,36,0.1)] lg:h-[82vh] xl:h-[85vh]"
        />
      </motion.div>

      {/* Bottom Panoramic Terraced Land (Lahan): Flush to Bottom Edge Behind Mascot */}
      <motion.div
        initial={{ opacity: 0, y: 45 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-10 w-full overflow-hidden"
      >
        <motion.img
          src="/assets/lahan.png"
          alt="Ilustrasi lahan pertanian lereng dengan padi dan sayuran"
          animate={{
            scaleY: [1, 1.022, 1],
          }}
          transition={{
            duration: 7.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          style={{ transformOrigin: 'bottom center' }}
          className="block w-full min-w-[680px] select-none object-cover object-bottom md:min-w-full"
        />
      </motion.div>

      {/* Subtle Mandatory Attribution Caption Integrated Cleanly on the Soil Edge */}
      <div className="pointer-events-auto absolute right-0 bottom-1.5 left-0 z-30 px-4 text-center md:left-6 md:right-auto md:text-left lg:left-10">
        <p className="text-[10px] font-medium text-amber-50/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] sm:text-[11px]">
          Sumber data: MAGMA Indonesia, PVMBG &bull; Bukan kanal peringatan resmi PVMBG
        </p>
      </div>
    </PageTransition>
  );
}
