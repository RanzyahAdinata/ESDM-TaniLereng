import { Info } from 'lucide-react';

/**
 * Compact, refined attribution pill compliant with MAGMA API Hackathon 2026 (Section 8).
 * - variant="overlay": glassmorphic earth-toned pill for illustrated backgrounds (LandingPage)
 * - variant="subtle": clean minimal pill for light card pages (LoginPage, RegisterPage)
 */
export default function AttributionBadge({ variant = 'subtle', className = '' }) {
  const styles =
    variant === 'overlay'
      ? 'border-white/15 bg-[#46291A]/60 text-amber-50/95 backdrop-blur-md shadow-xs'
      : 'border-neutral-200/80 bg-neutral-50/90 text-neutral-500';

  const iconColor = variant === 'overlay' ? 'text-[#EAE08D]' : 'text-[#2E7D2B]';

  return (
    <div
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium leading-tight tracking-tight sm:px-3.5 sm:py-1.5 sm:text-[11px] ${styles} ${className}`}
    >
      <Info className={`h-3 w-3 shrink-0 ${iconColor}`} />
      <span className="truncate sm:whitespace-nowrap">
        Sumber: <strong className="font-semibold">MAGMA Indonesia, PVMBG</strong> &bull; Bukan kanal
        peringatan resmi PVMBG
      </span>
    </div>
  );
}
