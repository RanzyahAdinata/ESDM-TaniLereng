import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * Reusable smoothly animated foldable/collapsible floating map widget.
 * When folded, collapses into a sleek compact pill; when open, expands
 * with smooth spring motion so users can inspect the full map anytime.
 */
export default function CollapsibleWidget({
  icon: Icon,
  title,
  badge,
  isOpen,
  onToggle,
  headerRight,
  children,
  className = '',
  entranceDelay = 0,
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.34,
        delay: entranceDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`relative overflow-hidden rounded-2xl border border-[#E5E7E3] bg-white/95 shadow-md backdrop-blur-md ${className}`}
    >
      {/* Always-visible Compact Header Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus:outline-none"
        >
          {Icon && <Icon className="h-4.5 w-4.5 shrink-0 text-[#263024]" />}
          <span className="truncate text-[15px] font-bold text-[#1F261E]">{title}</span>
          {badge && <span className="shrink-0">{badge}</span>}
        </button>

        <div className="flex shrink-0 items-center gap-1">
          {headerRight}
          <button
            type="button"
            onClick={onToggle}
            title={isOpen ? 'Lipat panel ini' : 'Buka panel ini'}
            aria-label={isOpen ? `Lipat ${title}` : `Buka ${title}`}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-[#F3F5F1] hover:text-[#1F261E]"
          >
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Smoothly Animated Collapsible Body */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="widget-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="min-h-0 flex-1 overflow-y-auto sidebar-scroll"
          >
            <div className="border-t border-[#ECEEE9] px-4 pt-3 pb-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progressive seamless bottom scroll-fade blur when expanded */}
      {isOpen && (
        <div
          aria-hidden="true"
          className="scroll-fade-bottom pointer-events-none absolute inset-x-0 bottom-0 h-9 rounded-b-2xl"
        />
      )}
    </motion.div>
  );
}
