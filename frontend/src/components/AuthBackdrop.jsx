import { motion } from 'framer-motion';

/**
 * Cohesive sunlit sky-to-terrace backdrop shared by Login & Register pages.
 * Echoes the Landing Page's visual identity while staying soft and calm so
 * auth forms remain crystal clear and effortless to read.
 */
export default function AuthBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-gradient-to-b from-[#89C4FF] via-[#D4EAFF] to-[#F6F9F4]"
    >
      {/* Soft Drifting Clouds */}
      <motion.img
        src="/assets/landing-cloud.png"
        alt=""
        animate={{ x: ['-2%', '2%', '-2%'] }}
        transition={{ duration: 34, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-x-0 top-0 block w-full min-w-[780px] scale-[1.04] opacity-75 select-none object-cover object-top will-change-transform md:min-w-full"
      />

      {/* Warm Morning Sun Glow (Top-Left) */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.42, 0.62, 0.42] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#FFF4B8] blur-3xl will-change-transform sm:h-[420px] sm:w-[420px]"
      />

      {/* Subtle Upper Sky Birds */}
      <motion.img
        src="/assets/landing-birds.png"
        alt=""
        animate={{ y: [0, -6, 0], x: [-6, 8, -6] }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-x-0 top-[5%] mx-auto hidden w-full max-w-[1360px] px-10 opacity-45 select-none object-contain will-change-transform md:block"
      />

      {/* Layered Green Hills (Softened for Form Readability) */}
      <img
        src="/assets/landing-mountain.png"
        alt=""
        className="absolute inset-x-0 bottom-0 block w-full min-w-[760px] opacity-70 select-none object-cover object-bottom md:min-w-full"
      />

      {/* Terraced Farmland & Rice Stalks Swaying Gently at Bottom */}
      <motion.img
        src="/assets/landing-ground.png"
        alt=""
        animate={{
          skewX: [-1.1, 1.3, -1.1],
          scaleY: [1, 1.012, 1],
        }}
        transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: 'bottom center' }}
        className="absolute inset-x-0 bottom-0 block w-full min-w-[760px] scale-x-[1.03] opacity-85 select-none object-cover object-bottom will-change-transform md:min-w-full"
      />

      {/* Soft Atmospheric Veil to Guarantee Crisp Card Contrast */}
      <div className="absolute inset-0 bg-white/15 backdrop-blur-[1px]" />
    </div>
  );
}
