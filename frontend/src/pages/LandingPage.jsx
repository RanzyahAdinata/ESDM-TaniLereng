import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import PageTransition from '../components/PageTransition.jsx';

const floatingParticles = [
  { id: 1, size: 10, top: '18%', left: '46%', delay: 0, duration: 5.5, color: 'bg-[#EAE08D]/70' },
  { id: 2, size: 7, top: '32%', left: '54%', delay: 1.2, duration: 6.4, color: 'bg-[#2E7D2B]/25' },
  { id: 3, size: 12, top: '24%', right: '10%', delay: 0.6, duration: 7.0, color: 'bg-[#EAE08D]/60' },
  { id: 4, size: 8, top: '48%', left: '42%', delay: 1.8, duration: 5.8, color: 'bg-[#2E7D2B]/20' },
  { id: 5, size: 9, top: '14%', right: '28%', delay: 2.2, duration: 6.2, color: 'bg-[#EAE08D]/55' },
];

const containerStagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const fadeUpItem = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function LandingPage() {
  return (
    <PageTransition className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-white">
      {/* Subtle Ambient Background Glow & Floating Sunlit Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.5, 0.35] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#EAE08D]/25 blur-3xl sm:h-96 sm:w-96"
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.2, 0.35, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute top-1/3 -left-20 h-64 w-64 rounded-full bg-[#2E7D2B]/10 blur-3xl sm:h-80 sm:w-80"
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
              y: [0, -18, 0],
              x: [0, 8, -6, 0],
              opacity: [0.35, 0.85, 0.35],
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

      {/* Top Navigation Header */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-5 pt-6 sm:px-10 sm:pt-8 lg:px-14"
      >
        <Link to="/" className="inline-flex items-center focus:outline-none">
          <img
            src="/assets/logo-tanilereng.png"
            alt="TaniLereng"
            className="h-9 w-auto object-contain sm:h-11 lg:h-12"
          />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/login"
            className="rounded-full px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-[#2E7D2B] sm:px-5 sm:text-sm"
          >
            Masuk
          </Link>
          <Link
            to="/register"
            className="rounded-full bg-[#2E7D2B] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#236120] hover:shadow-sm sm:px-5 sm:text-sm"
          >
            Daftar
          </Link>
        </div>
      </motion.header>

      {/* Main Hero Area */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-6 px-5 pt-8 pb-4 sm:px-10 md:grid-cols-12 md:gap-4 md:pt-4 lg:px-14">
        {/* Left Column: Copy + CTA */}
        <motion.div
          variants={containerStagger}
          initial="hidden"
          animate="visible"
          className="z-20 flex flex-col items-start text-left md:col-span-6 lg:col-span-6 lg:pb-16"
        >
          <motion.h1
            variants={fadeUpItem}
            className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#242624] sm:text-5xl lg:text-[62px]"
          >
            Jujur di Data,
            <br />
            Sigap di Lereng
          </motion.h1>

          <motion.p
            variants={fadeUpItem}
            className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600 sm:mt-5 sm:text-base lg:text-[17px]"
          >
            Pantau peringatan longsor resmi dan catat kesiapsiagaan kebun pertanian lereng Anda.
          </motion.p>

          <motion.div variants={fadeUpItem} className="mt-7 sm:mt-8">
            <Link to="/login" className="group inline-block">
              <motion.span
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                className="inline-flex items-center gap-3.5 rounded-full bg-[#EAE08D] py-2.5 pr-2.5 pl-6 text-sm font-semibold text-[#242624] shadow-[0_6px_20px_-6px_rgba(190,175,60,0.65)] transition-colors group-hover:bg-[#E2D674] sm:py-3 sm:pr-3 sm:pl-7 sm:text-base"
              >
                <span>Mulai Sekarang</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#242624] shadow-xs transition-transform duration-300 group-hover:translate-x-1 sm:h-9 sm:w-9">
                  <ArrowRight className="h-4 w-4 sm:h-4.5 sm:w-4.5" strokeWidth={2.4} />
                </span>
              </motion.span>
            </Link>
          </motion.div>
        </motion.div>

        {/* Right Column: Animated Farmer Mascot */}
        <div className="relative z-20 flex items-end justify-center md:col-span-6 md:justify-end lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 70, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative -mb-14 w-[270px] sm:-mb-20 sm:w-[340px] md:-mb-24 md:w-[390px] lg:-mb-28 lg:w-[460px] xl:w-[500px]"
          >
            {/* Living Breathing + Gentle Sway Animation on Mascot */}
            <motion.img
              src="/assets/maskot-petani.png"
              alt="Maskot Petani TaniLereng menyapa"
              animate={{
                y: [0, -9, 0],
                rotate: [-0.7, 1.1, -0.7],
              }}
              transition={{
                duration: 4.8,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{ transformOrigin: 'bottom center' }}
              className="w-full select-none object-contain drop-shadow-[0_14px_24px_rgba(36,38,36,0.12)]"
            />
          </motion.div>
        </div>
      </main>

      {/* Bottom Panoramic Terraced Land (Lahan) with Smooth Rise & Gentle Breeze Motion */}
      <div className="relative z-10 mt-auto w-full overflow-hidden">
        <motion.div
          initial={{ opacity: 0, y: 55 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full"
        >
          <motion.img
            src="/assets/lahan.png"
            alt="Ilustrasi lahan pertanian lereng dengan padi dan sayuran"
            animate={{
              y: [0, -3, 0],
              scale: [1, 1.012, 1],
            }}
            transition={{
              duration: 7.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ transformOrigin: 'bottom center' }}
            className="block w-full min-w-[640px] select-none object-cover object-bottom sm:min-w-full"
          />

          {/* Compact Mandatory Attribution Overlay Bar at Bottom Edge */}
          <div className="bg-[#7D4B32]/95 px-4 py-2 text-center text-[11px] text-amber-50/95 backdrop-blur-xs sm:text-xs">
            <span>
              Sumber data kebencanaan: <strong>MAGMA Indonesia, PVMBG</strong> &bull; Aplikasi ini
              bukan merupakan kanal peringatan resmi PVMBG.
            </span>
          </div>
        </motion.div>
      </div>
    </PageTransition>
  );
}
