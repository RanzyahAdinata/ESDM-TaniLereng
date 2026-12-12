import { motion } from 'framer-motion';

/**
 * Animated Pak Tani Mascot Puppet (1100 x 1246 aspect-locked rig):
 * - Layer 1 (z-0): Waving right hand rotating smoothly from wrist pivot inside sleeve cuff
 * - Layer 2 (z-10): Full body & rolled-up sleeve cuff seamlessly overlapping wrist base
 * - Layer 3 (z-20): Natural irregular blinking eyelids matched to exact eye coordinates & skin tone
 */
export default function AnimatedMascot({ className = '' }) {
  return (
    <motion.div
      animate={{
        scaleY: [1, 1.012, 1],
        rotate: [-0.45, 0.7, -0.45],
      }}
      transition={{
        duration: 5.4,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      style={{ transformOrigin: 'bottom center' }}
      className={`relative aspect-[1100/1246] select-none will-change-transform ${className}`}
    >
      {/* Layer 1: Waving Right Hand (tucked cleanly behind the rolled-up green sleeve cuff) */}
      <motion.img
        src="/assets/maskot-hand.png"
        alt=""
        aria-hidden="true"
        animate={{
          rotate: [0, -10.5, 8.5, -8.5, 5.5, 0, 0, 0],
        }}
        transition={{
          duration: 4.8,
          times: [0, 0.1, 0.22, 0.34, 0.45, 0.56, 0.85, 1],
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        style={{ transformOrigin: '20.4% 46.8%' }}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-contain will-change-transform"
      />

      {/* Layer 2: Pak Tani Body & Intact Sleeve Cuff */}
      <img
        src="/assets/maskot-body.png"
        alt="Maskot Petani TaniLereng menyapa"
        className="relative z-10 block h-full w-full object-contain"
      />

      {/* Layer 3: Natural Blinking Eyelids (pixel-matched to 1100x1246 eye bounds & #f9d9c2 skin) */}
      <svg
        viewBox="0 0 1100 1246"
        aria-hidden="true"
        className="animate-mascot-blink pointer-events-none absolute inset-0 z-20 h-full w-full"
      >
        {/* Left Eye Closed Eyelid */}
        <ellipse cx="567.5" cy="314" rx="23" ry="16" fill="#F9D9C2" />
        <path
          d="M549 316 Q567.5 307 586 315"
          fill="none"
          stroke="#3A251F"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Right Eye Closed Eyelid */}
        <ellipse cx="676.5" cy="307.5" rx="23" ry="16" fill="#F9D9C2" />
        <path
          d="M658 310 Q676.5 300 695 308"
          fill="none"
          stroke="#3A251F"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    </motion.div>
  );
}
