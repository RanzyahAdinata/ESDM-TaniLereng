import { useState } from 'react';
import {
  Clock,
  RefreshCw,
  AlertTriangle,
  Layers,
  ClipboardList,
  CloudRain,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Navigation,
} from 'lucide-react';
import { buildMitigationAdvice } from '../utils/mitigationAdvisor.js';

/**
 * Unified, calm, highly legible official MAGMA Indonesia (PVMBG) geological
 * information + block field-fact summary card.
 *
 * Strictly complies with MAGMA API Hackathon 2026 Section 8:
 * - Shows official PVMBG zone verbatim without reinterpreting as "aman/bahaya".
 * - Clearly separates official PVMBG data from unverified user field facts.
 */
export function extractZoneLabel(zoneEntry) {
  const gm = zoneEntry?.ground_movement;
  if (!gm) return null;
  const raw = gm.unsur || gm.zona || gm.keterangan || '';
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

/**
 * Maps official PVMBG ZKGT susceptibility classes verbatim to standard
 * cartographic colors (Hijau = Rendah, Kuning = Menengah, Merah = Tinggi).
 */
export function getZoneTheme(label) {
  const seg = getZoneSegment(label);
  if (seg === 'rendah') {
    return {
      segment: 'rendah',
      badgeClass: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300',
      barClass: 'bg-emerald-500 ring-1 ring-emerald-700/30',
      mapFill: '#22C55E',
      mapStroke: '#15803D',
      pinBg: '#22C55E',
    };
  }
  if (seg === 'menengah') {
    return {
      segment: 'menengah',
      badgeClass: 'bg-[#F3DF7C] text-[#1F261E] ring-1 ring-amber-400/50',
      barClass: 'bg-[#FACC15] ring-1 ring-amber-600/30',
      mapFill: '#FACC15',
      mapStroke: '#A16207',
      pinBg: '#FACC15',
    };
  }
  if (seg === 'tinggi') {
    return {
      segment: 'tinggi',
      badgeClass: 'bg-red-100 text-red-900 ring-1 ring-red-300',
      barClass: 'bg-red-500 ring-1 ring-red-700/30',
      mapFill: '#EF4444',
      mapStroke: '#B91C1C',
      pinBg: '#EF4444',
    };
  }
  return {
    segment: null,
    badgeClass: 'bg-[#ECEEE9] text-neutral-600',
    barClass: 'bg-[#E8EBE6]',
    mapFill: '#FFFFFF',
    mapStroke: '#263024',
    pinBg: '#F3DF7C',
  };
}

/**
 * Cleans raw PVMBG shapefile DBF truncation artifacts (e.g. "Gerakan tanah b*"
 * or "Gerakan tanah l*" caused by the 254-char shapefile column limit) by
 * trimming to the last complete sentence while preserving the official text.
 */
function cleanPvmbgText(raw) {
  if (!raw) return '';
  const text = String(raw).replace(/\s+/g, ' ').trim();
  if (!text.endsWith('*')) return text;

  const withoutStar = text.replace(/\*+$/, '').trim();
  const lastPeriod = withoutStar.lastIndexOf('.');
  if (lastPeriod > 40) {
    return withoutStar.slice(0, lastPeriod + 1);
  }
  return withoutStar;
}

const ZONE_PLAIN_SUMMARY = {
  rendah: [
    'Potensi gerakan tanah tergolong rendah bila lereng dan saluran air terjaga.',
    'Longsoran kecil tetap mungkin terjadi di tebing sungai atau lereng curam.',
  ],
  menengah: [
    'Gerakan tanah dapat terjadi saat curah hujan di atas normal atau lereng terganggu.',
    'Perhatikan tebing jalan, lembah sungai, serta bekas longsoran lama di sekitar blok.',
  ],
  tinggi: [
    'Kawasan berkerentanan tinggi terhadap gerakan tanah baru maupun lama yang aktif kembali.',
    'Sangat dipengaruhi hujan lebat dan erosi; prioritaskan cek rutin dan jalur evakuasi.',
  ],
};

export default function MagmaStatusCards({
  zoneEntry,
  weatherEntry = null,
  block = null,
  farmCard = null,
  blockNotes = [],
  blockChecks = [],
  fieldSummary = null,
  loading = false,
  onRefresh,
  embedded = false,
}) {
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);

  const gm = zoneEntry?.ground_movement || null;
  const meta = zoneEntry?.meta || null;
  const zoneLabel = extractZoneLabel(zoneEntry);
  const theme = getZoneTheme(zoneLabel);
  const segment = theme.segment;
  const isStale = Boolean(meta?.kedaluwarsa);

  const advice = buildMitigationAdvice({
    zoneLabel,
    weatherData: weatherEntry?.data,
    block,
    farmCard,
    blockNotes,
    blockChecks,
    fieldSummary,
  });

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
    <div
      className={
        embedded
          ? ''
          : 'rounded-2xl border border-[#E5E7E3] bg-white/96 p-4 shadow-md backdrop-blur-sm'
      }
    >
      {/* Section A: Official Geological Info (MAGMA Indonesia, PVMBG) */}
      {!embedded && (
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#1F261E]">Info Geologis Resmi</h3>
            <p className="text-xs font-medium text-neutral-600">MAGMA Indonesia, PVMBG</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold tracking-wide uppercase ${theme.badgeClass}`}
            >
              {loading ? 'Memuat...' : zoneLabel || 'Di Luar Peta Zona'}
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
      )}

      {/* 3-Segment Official PVMBG Susceptibility Indicator */}
      <div>
        <div className="grid grid-cols-3 gap-1.5">
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'rendah' ? theme.barClass : 'bg-[#E8EBE6]'
            }`}
          />
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'menengah' ? theme.barClass : 'bg-[#E8EBE6]'
            }`}
          />
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'tinggi' ? theme.barClass : 'bg-[#E8EBE6]'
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

      {isStale && (
        <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>Data lama (memakai simpanan terakhir)</span>
        </div>
      )}

      {/* Official Zone Description — Plain-language summary + expandable official PVMBG text */}
      <div className="mt-2.5 border-t border-[#ECEEE9] pt-2.5 text-[13px] leading-relaxed text-neutral-700">
        {gm ? (
          <>
            <p className="font-bold text-[#1F261E]">
              Zona Kerentanan Gerakan Tanah (Peta PVMBG)
            </p>

            {segment && ZONE_PLAIN_SUMMARY[segment] && (
              <ul className="mt-1.5 space-y-1 text-[13px] text-neutral-700">
                {ZONE_PLAIN_SUMMARY[segment].map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B855D]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}

            {gm.keterangan && (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setDescExpanded((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#6B855D] underline-offset-2 hover:text-[#4E6642] hover:underline"
                >
                  <span>
                    {descExpanded ? 'Sembunyikan keterangan resmi' : 'Lihat keterangan resmi PVMBG'}
                  </span>
                  {descExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                {descExpanded && (
                  <p className="mt-1.5 rounded-xl border border-[#ECEEE9] bg-[#F8F9F7] p-2.5 text-xs leading-relaxed text-neutral-600">
                    {cleanPvmbgText(gm.keterangan)}
                  </p>
                )}
              </div>
            )}

            {gm.wilayah && (
              <p className="mt-1.5 text-xs font-medium text-neutral-600">Wilayah: {gm.wilayah}</p>
            )}
          </>
        ) : (
          <p>
            {loading
              ? 'Mengambil data zona resmi PVMBG...'
              : 'Titik ini di luar zona yang terpetakan pada data MAGMA.'}
          </p>
        )}
      </div>

      {/* Section B: Block Agricultural Details & Factual Field Condition */}
      {block && (
        <div className="mt-2.5 rounded-xl border border-[#ECEEE9] bg-[#F8F9F7] p-3 text-[13px]">
          <div className="flex items-center gap-1.5 font-bold text-[#1F261E]">
            <Layers className="h-4 w-4 shrink-0 text-[#263024]" />
            <span className="truncate">{block.name}</span>
          </div>
          <p className="mt-1 text-neutral-700">
            Lahan: <strong>{block.land_type || 'Pertanian Lereng'}</strong> &bull; &plusmn;{' '}
            {block.area_ha || 1.0} Ha
          </p>

          {fieldSummary && (
            <div className="mt-2 flex items-start gap-1.5 border-t border-[#E5E7E3] pt-2 text-neutral-700">
              <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-[#263024]" />
              <div>
                <p>
                  Cek lapangan: <strong>{fieldSummary.checkedPoints}/5 poin</strong>
                  {fieldSummary.findingsCount > 0
                    ? ` • ${fieldSummary.findingsCount} temuan`
                    : ' • Belum ada temuan'}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Catatan pengguna, belum diverifikasi, bukan status resmi.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Section C: Hyperlocal Rainfall Facts (Open-Meteo — strictly separate from PVMBG status) */}
      {weatherEntry?.data && (
        <div className="mt-2.5 rounded-xl border border-sky-200/80 bg-sky-50/50 p-3 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#1F261E]">
              <CloudRain className="h-4 w-4 text-sky-700" />
              Curah Hujan Blok
            </span>
            <span className="text-xs font-medium text-neutral-600">Open-Meteo</span>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white/95 px-2.5 py-2">
              <span className="block text-xs text-neutral-600">24 Jam Terakhir</span>
              <span className="text-sm font-bold text-[#1F261E]">
                {weatherEntry.data.last24hMm} mm
              </span>
            </div>
            <div className="rounded-lg bg-white/95 px-2.5 py-2">
              <span className="block text-xs text-neutral-600">Hari Ini</span>
              <span className="text-sm font-bold text-[#1F261E]">
                {weatherEntry.data.todayMm} mm ({weatherEntry.data.todayProbPct}%)
              </span>
            </div>
          </div>

          {weatherEntry.data.heavyRainTrigger && (
            <p className="mt-2 rounded-lg bg-[#FAF2C3] px-2.5 py-1.5 text-xs font-semibold text-[#1F261E]">
              Hujan lebat (&ge;20 mm) tercatat — disarankan Cek Tambahan: Habis hujan lebat.
            </p>
          )}
        </div>
      )}

      {/* Section D: Smart Mitigation & Fast Evacuation Preparedness Advisor (Offline-ready) */}
      <div className="mt-2.5 overflow-hidden rounded-xl border border-[#263024]/20 bg-[#F8FAF6] text-[13px]">
        <button
          type="button"
          onClick={() => setAdvisorOpen((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors hover:bg-[#EFF3EC]"
        >
          <span className="inline-flex min-w-0 items-center gap-1.5 font-bold text-[#1F261E]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#6B855D]" />
            <span className="truncate">Saran Mitigasi &amp; Evakuasi</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-[#263024]">
            <span>{advisorOpen ? 'Tutup' : 'Lihat'}</span>
            {advisorOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {advisorOpen && (
          <div className="space-y-3 border-t border-[#E2E7DF] bg-white px-3 py-3">
            <p className="text-xs font-bold text-[#263024]">{advice.focusTitle}</p>

            {/* Real Data Signals Used */}
            <div className="flex flex-wrap gap-1.5">
              {advice.dataSignals.map((sig) => (
                <span
                  key={sig}
                  className="rounded-full bg-[#F3F5F1] px-2.5 py-0.5 text-xs font-semibold text-[#263024]"
                >
                  {sig}
                </span>
              ))}
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#1F261E]">
                <ShieldCheck className="h-4 w-4 text-[#6B855D]" />
                Mitigasi Tercepat di Lahan:
              </p>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700">
                {advice.mitigationSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#1F261E]">
                <Navigation className="h-4 w-4 text-[#263024]" />
                Kesiapsiagaan &amp; Evakuasi Cepat:
              </p>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700">
                {advice.evacuationSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            <p className="border-t border-[#ECEEE9] pt-2 text-xs text-neutral-500">
              {advice.sourceNote}
            </p>
          </div>
        )}
      </div>

      {/* Timestamp & Mandatory Disclaimer */}
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-neutral-600">
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          {formattedTime}
        </span>
      </div>
      <p className="mt-1 text-xs text-neutral-500">
        Bukan kanal peringatan resmi PVMBG
      </p>
    </div>
  );
}
