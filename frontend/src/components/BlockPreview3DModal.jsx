import { motion, AnimatePresence } from 'framer-motion';
import { X, ClipboardCheck, MapPin, Layers } from 'lucide-react';
import SlopeTerrain3D from './SlopeTerrain3D.jsx';
import { extractZoneLabel, getZoneTheme } from './MagmaStatusCards.jsx';

export default function BlockPreview3DModal({
  open,
  block,
  zoneEntry,
  farmCard,
  onClose,
  onGoToCheck,
}) {
  const zoneLabel = extractZoneLabel(zoneEntry);
  const zoneTheme = getZoneTheme(zoneLabel);

  return (
    <AnimatePresence>
      {open && block && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[1250] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#DCE2D8] bg-white shadow-2xl"
          >
            {/* Clean Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#ECEEE9] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-base font-extrabold text-[#1F261E] sm:text-lg">
                    {block.name}
                  </h3>
                  {zoneLabel && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${zoneTheme.badgeClass}`}
                    >
                      Zona {zoneLabel}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-[#6B855D]" />
                    <span>
                      {block.land_type || 'Lahan Pertanian'}
                      {block.area_ha ? ` • ±${block.area_ha} Ha` : ''}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#6B855D]" />
                    <span>
                      {Number(block.lat).toFixed(4)}, {Number(block.lng).toFixed(4)}
                    </span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup preview 3D"
                className="shrink-0 cursor-pointer rounded-xl p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Interactive 3D Preview Body (Default: POV Lapangan First-Person 360°) */}
            <div className="p-3.5 sm:p-5">
              <SlopeTerrain3D
                block={block}
                zoneEntry={zoneEntry}
                farmCard={farmCard}
                initialPov="ground"
                heightClass="h-[320px] sm:h-[420px]"
                collapsible={false}
                className="mb-0"
              />
            </div>

            {/* Clean Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#ECEEE9] bg-[#FAFBF9] px-5 py-3.5 sm:px-6">
              <p className="text-xs text-neutral-500">
                Gunakan <strong>POV Lapangan</strong> untuk sudut pandang dari permukaan lahan atau{' '}
                <strong>Udara</strong> untuk melihat kontur keseluruhan.
              </p>
              <div className="flex items-center gap-2">
                {onGoToCheck && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToCheck(block);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F3DF7C] px-4 py-2 text-xs font-bold text-[#1F261E] shadow-2xs transition-colors hover:bg-[#EAD260] sm:text-sm"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    <span>Cek Lahan Ini</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 sm:text-sm"
                >
                  Tutup
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
