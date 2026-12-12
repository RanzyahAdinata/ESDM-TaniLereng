import { Clock, RefreshCw, AlertTriangle } from 'lucide-react';

/**
 * Unified, calm, highly legible official MAGMA Indonesia (PVMBG) status card.
 * Combines official zone badge, timestamp, verbatim description, and 3-level PVMBG
 * susceptibility bar into ONE clean card so the map stays uncluttered.
 */
export function extractZoneLabel(zoneEntry) {
  const gm = zoneEntry?.ground_movement;
  if (!gm) return null;
  const raw = gm.zona || gm.unsur || gm.keterangan || '';
  return String(raw).trim() || null;
}

export function getZoneSegment(label) {
  if (!label) return null;
  const lower = label.toLowerCase();
  if (lower.includes('tinggi')) return 'tinggi';
  if (lower.includes('menengah')) return 'menengah';
  if (lower.includes('rendah')) return 'rendah';
  return null;
}

export default function MagmaStatusCards({ zoneEntry, loading = false, onRefresh }) {
  const gm = zoneEntry?.ground_movement || null;
  const meta = zoneEntry?.meta || null;
  const zoneLabel = extractZoneLabel(zoneEntry);
  const segment = getZoneSegment(zoneLabel);
  const isStale = Boolean(meta?.kedaluwarsa);

  const formattedTime = meta?.diambil_pada
    ? new Date(meta.diambil_pada).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    : 'Menunggu koneksi';

  return (
    <div className="rounded-2xl border border-[#E5E7E3] bg-white/96 p-4 shadow-md backdrop-blur-sm">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#1F261E]">Status Resmi MAGMA</h3>
          <p className="text-xs font-medium text-neutral-600">MAGMA Indonesia, PVMBG</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-[#F3DF7C] px-2.5 py-1 text-xs font-bold tracking-wide text-[#1F261E] uppercase">
            {loading ? 'Memuat...' : zoneLabel || 'Di Luar Zona'}
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="Perbarui data resmi MAGMA"
              className="cursor-pointer rounded-full p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-[#263024]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* 3-Segment PVMBG Susceptibility Indicator */}
      <div className="mt-3.5">
        <div className="grid grid-cols-3 gap-1.5">
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'rendah' ? 'bg-[#F3DF7C] ring-1 ring-[#263024]/40' : 'bg-[#E8EBE6]'
            }`}
          />
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'menengah' ? 'bg-[#F3DF7C] ring-1 ring-[#263024]/40' : 'bg-[#E8EBE6]'
            }`}
          />
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'tinggi' ? 'bg-[#F3DF7C] ring-1 ring-[#263024]/40' : 'bg-[#E8EBE6]'
            }`}
          />
        </div>
        <div className="mt-1.5 grid grid-cols-3 text-xs">
          <span className={segment === 'rendah' ? 'font-bold text-[#1F261E]' : 'text-neutral-500'}>
            Rendah
          </span>
          <span
            className={`text-center ${
              segment === 'menengah' ? 'font-bold text-[#1F261E]' : 'text-neutral-500'
            }`}
          >
            Menengah
          </span>
          <span
            className={`text-right ${
              segment === 'tinggi' ? 'font-bold text-[#1F261E]' : 'text-neutral-500'
            }`}
          >
            Tinggi
          </span>
        </div>
      </div>

      {/* Stale Cache Banner if expired */}
      {isStale && (
        <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>Data lama (memakai simpanan terakhir)</span>
        </div>
      )}

      {/* Official Zone Info or Null Explanation */}
      <div className="mt-3 border-t border-[#ECEEE9] pt-2.5 text-xs leading-relaxed text-neutral-600">
        {gm ? (
          <>
            <p className="font-medium text-neutral-700">
              Zona kerentanan (peta), bukan kondisi saat ini.
            </p>
            {gm.wilayah && <p className="mt-0.5">Wilayah: {gm.wilayah}</p>}
          </>
        ) : (
          <p>
            {loading
              ? 'Mengambil data zona resmi PVMBG...'
              : 'Titik ini di luar zona yang terpetakan pada data MAGMA.'}
          </p>
        )}

        <p className="mt-2 flex items-center gap-1 text-neutral-500">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>Diambil: {formattedTime}</span>
        </p>
        <p className="mt-1 text-[11px] text-neutral-400">Bukan kanal peringatan resmi PVMBG</p>
      </div>
    </div>
  );
}
