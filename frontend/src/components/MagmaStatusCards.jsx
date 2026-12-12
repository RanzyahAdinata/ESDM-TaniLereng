import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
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
  Image as ImageIcon,
  X,
  MapPin,
  User,
  Calendar,
  Mountain,
  Activity,
} from 'lucide-react';
import { analyzeFieldPhoto, buildMitigationAdvice } from '../utils/mitigationAdvisor.js';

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
  if (lower.includes('sangat rendah')) return 'sangat_rendah';
  if (lower.includes('tinggi')) return 'tinggi';
  if (lower.includes('menengah')) return 'menengah';
  if (lower.includes('rendah')) return 'rendah';
  return null;
}

/**
 * Maps official PVMBG ZKGT susceptibility classes verbatim to standard
 * cartographic colors (Hijau Gelap = Sangat Rendah, Hijau = Rendah, Kuning = Menengah, Merah = Tinggi).
 */
export function getZoneTheme(label) {
  const seg = getZoneSegment(label);
  if (seg === 'sangat_rendah') {
    return {
      segment: 'sangat_rendah',
      badgeClass: 'bg-[#166534] text-white ring-1 ring-[#14532D]',
      barClass: 'bg-[#166534] ring-1 ring-[#14532D]/40',
      mapFill: '#166534',
      mapStroke: '#14532D',
      pinBg: '#166534',
    };
  }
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
  sangat_rendah: [
    'Potensi gerakan tanah tergolong sangat rendah secara regional pada peta PVMBG.',
    'Tetap jaga kebersihan saluran air dan lakukan pemeriksaan berkala terutama saat hujan deras.',
  ],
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

/**
 * Builds block-specific, actual geological & field factors explaining WHY this
 * block falls into Sangat Rendah / Rendah / Menengah / Tinggi — combining PVMBG
 * ZKGT criteria, actual block crop/soil profile, live Open-Meteo rainfall, and
 * real recorded field observations for this block.
 */
function buildActualZoneFactors({ segment, gm, block, weatherData, blockNotes = [], fieldSummary }) {
  if (!segment) return [];

  const landType = String(block?.land_type || 'Pertanian Lereng').toLowerCase();
  const areaHa = Number(block?.area_ha || 0);
  const rain24h = weatherData?.last24hMm != null ? Number(weatherData.last24hMm) : null;
  const todayProb = weatherData?.todayProb != null ? Number(weatherData.todayProb) : null;
  const rawDesc = String(gm?.keterangan || '').toLowerCase();
  const findingsCount = fieldSummary?.findingsCount || 0;
  const notesCount = blockNotes.length;

  const baseLevel =
    segment === 'sangat_rendah' ? 1 : segment === 'rendah' ? 2 : segment === 'menengah' ? 3 : 4;

  // 1. Kemiringan Lereng (PVMBG class + block terrace profile)
  const slopeBySeg = {
    sangat_rendah: 'Datar–landai (< 5°–15°)',
    rendah: 'Landai–agak miring (5°–15°)',
    menengah: 'Agak curam–curam (15°–30°)',
    tinggi: 'Curam–sangat curam (> 30°)',
  };
  const areaSuffix = areaHa > 0 ? ` • petak ±${areaHa} Ha` : '';

  // 2. Karakter Tanah & Tutupan Tanaman (adapted to actual block land_type)
  let soilText =
    segment === 'tinggi'
      ? 'Pelapukan tebal, gembur & mudah jenuh air'
      : segment === 'menengah'
        ? 'Tanah pelapukan sedang–tebal di lereng'
        : segment === 'sangat_rendah'
          ? 'Tanah/batuan kompak dengan tutupan rapat'
          : 'Pelapukan tipis, struktur relatif padat';

  if (landType.includes('kentang')) {
    soilText =
      segment === 'tinggi' || segment === 'menengah'
        ? 'Tanah olahan kentang gembur — peka gerusan bila tanpa mulsa'
        : 'Tanah bedengan kentang gembur — jaga alur kontur & mulsa';
  } else if (landType.includes('sayur') || landType.includes('hortikultura')) {
    soilText = 'Lapisan atas sering diolah (sayur) — perlu rumput pengikat tepi teras';
  } else if (landType.includes('palawija') || landType.includes('jagung')) {
    soilText = 'Tanah olahan musiman palawija — terbantu rorak & mulsa batang';
  } else if (landType.includes('teh') || landType.includes('kopi') || landType.includes('perkebunan')) {
    soilText = 'Vegetasi tahunan berakar dalam membantu menahan lapisan atas';
  } else if (landType.includes('sawah')) {
    soilText = 'Petak sawah berair — perhatikan beban genangan di pematang atas';
  }

  // 3. Pemicu Hujan Aktual (live Open-Meteo data for this exact block)
  let rainText =
    segment === 'tinggi'
      ? 'Sangat sensitif hujan deras & erosi'
      : segment === 'menengah'
        ? 'Dapat aktif saat hujan di atas normal'
        : 'Terbatas di tebing sungai / galian jalan';
  let rainLevel = baseLevel;

  if (rain24h != null) {
    if (rain24h >= 20) {
      rainText = `Aktual ${rain24h} mm/24j (lebat) — tingkatkan cek drainase`;
      rainLevel = 4;
    } else if (rain24h >= 8) {
      rainText = `Aktual ${rain24h} mm/24j${todayProb != null ? ` (${todayProb}%)` : ''} — waspada limpasan`;
      rainLevel = Math.max(baseLevel, 3);
    } else if (rain24h > 0) {
      rainText = `Aktual ${rain24h} mm/24j${todayProb != null ? ` (${todayProb}%)` : ''} — curah ringan`;
      rainLevel = Math.min(baseLevel, 2);
    } else {
      rainText = `Aktual 0 mm/24j — kondisi kering saat ini`;
      rainLevel = 1;
    }
  }

  // 4. Riwayat & Kondisi Lapangan (PVMBG regional cues + actual block notes/findings)
  let historyText =
    segment === 'tinggi'
      ? 'Sering terjadi / longsoran lama dapat aktif lagi'
      : segment === 'menengah'
        ? 'Berpotensi di lembah sungai & bekas longsoran'
        : segment === 'sangat_rendah'
          ? 'Hampir tidak ada jejak longsoran regional'
          : 'Jarang terjadi, skala kecil di tebing lokal';
  let historyLevel = baseLevel;

  if (findingsCount > 0 || notesCount > 0) {
    historyText = `${notesCount} catatan lapangan${findingsCount > 0 ? ` & ${findingsCount} temuan cek` : ''} tercatat di blok ini`;
    historyLevel = Math.min(4, Math.max(baseLevel, findingsCount > 0 ? 3 : 2));
  } else if (rawDesc.includes('longsoran lama') || rawDesc.includes('aktif kembali')) {
    historyText = 'Peta PVMBG mencatat potensi longsoran lama aktif saat hujan';
  } else if (rawDesc.includes('lembah') || rawDesc.includes('tebing')) {
    historyText = 'Peta PVMBG menyoroti potensi di lembah sungai & tebing jalan';
  }

  return [
    {
      key: 'slope',
      icon: Mountain,
      label: 'Kemiringan & Petak',
      value: `${slopeBySeg[segment]}${areaSuffix}`,
      level: baseLevel,
      iconTone: 'bg-[#263024]/8 text-[#263024]',
    },
    {
      key: 'soil',
      icon: Layers,
      label: 'Karakter Tanah',
      value: soilText,
      level: landType.includes('teh') || landType.includes('kopi') ? Math.max(1, baseLevel - 1) : baseLevel,
      iconTone: 'bg-amber-500/12 text-amber-800',
    },
    {
      key: 'rain',
      icon: CloudRain,
      label: 'Pemicu Hujan',
      value: rainText,
      level: rainLevel,
      iconTone: 'bg-sky-500/12 text-sky-700',
    },
    {
      key: 'history',
      icon: Activity,
      label: 'Riwayat & Kondisi',
      value: historyText,
      level: historyLevel,
      iconTone:
        historyLevel >= 4
          ? 'bg-red-500/12 text-red-700'
          : historyLevel === 3
            ? 'bg-amber-500/12 text-amber-800'
            : 'bg-emerald-500/12 text-emerald-800',
    },
  ];
}

const FACTOR_CONTAINER_TONE = {
  sangat_rendah: 'border-[#166534]/25 bg-gradient-to-br from-[#F0F7F2] to-[#E6F2EA]',
  rendah: 'border-emerald-200/90 bg-gradient-to-br from-[#F3FAF5] to-[#ECF7EF]',
  menengah: 'border-amber-200/90 bg-gradient-to-br from-[#FFFDF2] to-[#FDF7DF]',
  tinggi: 'border-red-200/90 bg-gradient-to-br from-[#FFF5F5] to-[#FDECEC]',
};

function getMeterColor(level) {
  if (level >= 4) return 'bg-red-500';
  if (level === 3) return 'bg-amber-400';
  if (level === 2) return 'bg-emerald-500';
  return 'bg-[#166534]';
}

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
  const [showAllFindings, setShowAllFindings] = useState(false);
  const [activeFinding, setActiveFinding] = useState(null);
  const [photoAnalysis, setPhotoAnalysis] = useState(null);
  const [learning, setLearning] = useState(false);
  const [learnedAt, setLearnedAt] = useState('');

  const latestPhotoUrl = useMemo(() => {
    const withPhoto = (blockNotes || []).find((n) => n.photo_data_url);
    return withPhoto?.photo_data_url || '';
  }, [blockNotes]);

  useEffect(() => {
    let active = true;
    if (!latestPhotoUrl) {
      setPhotoAnalysis(null);
      return;
    }
    analyzeFieldPhoto(latestPhotoUrl).then((res) => {
      if (active) setPhotoAnalysis(res);
    });
    return () => {
      active = false;
    };
  }, [latestPhotoUrl]);

  async function handleLearnBlockData() {
    if (learning) return;
    setLearning(true);
    setAdvisorOpen(true);
    try {
      if (onRefresh) {
        await Promise.resolve(onRefresh());
      }
      if (latestPhotoUrl) {
        const res = await analyzeFieldPhoto(latestPhotoUrl);
        setPhotoAnalysis(res);
      } else {
        setPhotoAnalysis(null);
      }
      await new Promise((r) => setTimeout(r, 380));
      setLearnedAt(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }) + ' WIB'
      );
    } finally {
      setLearning(false);
    }
  }

  // Show ONLY actual user notes (Catatan) for this block
  const blockFindings = useMemo(() => {
    return (blockNotes || []).map((n) => ({
      id: `note-${n.id}`,
      kind: 'catatan',
      title: `${(n.tags && n.tags[0]) || 'Catatan Lapangan'}${
        n.crack_width_mm != null && n.crack_width_mm !== '' ? ` • ${n.crack_width_mm} mm` : ''
      }`,
      summary: n.note_text || 'Catatan lapangan tersimpan.',
      photo: n.photo_data_url || '',
      reporter: n.reporter || 'Koordinator',
      date: n.observed_at || '',
      lat: n.lat,
      lng: n.lng,
    }));
  }, [blockNotes]);

  const visibleFindings = showAllFindings ? blockFindings : blockFindings.slice(0, 1);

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
    photoAnalysis,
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

      {/* 4-Segment Official PVMBG Susceptibility Indicator */}
      <div>
        <div className="grid grid-cols-4 gap-1.5">
          <div
            className={`h-2 rounded-full transition-colors ${
              segment === 'sangat_rendah' ? theme.barClass : 'bg-[#E8EBE6]'
            }`}
          />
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
        <div className="mt-1.5 grid grid-cols-4 gap-1 text-[10.5px] leading-tight">
          <span
            className={
              segment === 'sangat_rendah' ? 'font-bold text-[#14532D]' : 'text-neutral-500'
            }
          >
            Sangat Rendah
          </span>
          <span
            className={`text-center ${
              segment === 'rendah' ? 'font-bold text-[#1F261E]' : 'text-neutral-500'
            }`}
          >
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

            {segment && (
              <div
                className={`mt-3 rounded-2xl border p-3 shadow-2xs ${
                  FACTOR_CONTAINER_TONE[segment] || 'border-[#E5E8E2] bg-[#FAFBF9]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold tracking-wide text-[#1F261E] uppercase">
                    Faktor Aktual Blok Ini
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase ${theme.badgeClass}`}
                  >
                    {zoneLabel}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {buildActualZoneFactors({
                    segment,
                    gm,
                    block,
                    weatherData: weatherEntry?.data || null,
                    blockNotes,
                    fieldSummary,
                  }).map((factor) => {
                    const Icon = factor.icon;
                    return (
                      <div
                        key={factor.key}
                        className="flex flex-col justify-between rounded-xl border border-white/80 bg-white/95 p-2.5 shadow-2xs"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${factor.iconTone}`}
                            >
                              <Icon className="h-3 w-3" />
                            </span>
                            <span className="truncate text-[10.5px] font-bold text-neutral-500">
                              {factor.label}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11.5px] font-semibold leading-snug text-[#1F261E]">
                            {factor.value}
                          </p>
                        </div>

                        {/* 4-segment visual intensity bar */}
                        <div className="mt-2 flex gap-1">
                          {[1, 2, 3, 4].map((dot) => (
                            <span
                              key={dot}
                              className={`h-1 flex-1 rounded-full ${
                                dot <= factor.level
                                  ? getMeterColor(factor.level)
                                  : 'bg-[#ECEEE9]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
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

          {(fieldSummary || blockFindings.length > 0) && (
            <div className="mt-2 border-t border-[#E5E7E3] pt-2 text-neutral-700">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5">
                  <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-[#263024]" />
                  <div>
                    <p>
                      {fieldSummary ? (
                        <>
                          Cek lapangan: <strong>{fieldSummary.checkedPoints}/5 poin</strong>
                        </>
                      ) : (
                        <>
                          Catatan lapangan: <strong>{blockFindings.length}</strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                {blockFindings.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllFindings((prev) => !prev)}
                    className="shrink-0 cursor-pointer rounded-full bg-[#ECEFE9] px-2.5 py-0.5 text-[11px] font-bold text-[#263024] transition-colors hover:bg-[#F3DF7C]"
                  >
                    {showAllFindings ? 'Ringkas' : `Semua (${blockFindings.length})`}
                  </button>
                )}
              </div>

              {/* Compact Catatan Preview Cards (max 1 shown by default) OR Clean Empty State */}
              {visibleFindings.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  {visibleFindings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 rounded-xl border border-[#E2E6DF] bg-white p-2"
                    >
                      {item.photo ? (
                        <img
                          src={item.photo}
                          alt={item.title}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F3F5F1] text-neutral-400">
                          <ImageIcon className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#1F261E]">{item.title}</p>
                        <p className="line-clamp-1 text-[11px] text-neutral-600">{item.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveFinding(item)}
                        className="shrink-0 cursor-pointer rounded-lg border border-[#D8DFD4] bg-[#F8FAF6] px-2.5 py-1 text-[11px] font-bold text-[#263024] transition-colors hover:bg-[#F3DF7C]"
                      >
                        Detail
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-dashed border-[#D5DDD0] bg-white/85 px-3 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3F5F1] text-[#6B855D]">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1F261E]">
                      Belum ada catatan temuan
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      Foto &amp; temuan di menu Catatan akan tampil di sini.
                    </p>
                  </div>
                </div>
              )}

              <p className="mt-1.5 text-[11px] text-neutral-500">
                Catatan pengguna, belum diverifikasi, bukan status resmi.
              </p>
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
          <div className="space-y-3 border-t border-[#E2E7DF] bg-white px-3.5 py-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-snug text-[#1F261E]">
                  {advice.focusTitle}
                </p>
                {learnedAt && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#6B855D]">
                    Data blok dipelajari pukul {learnedAt}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={learning}
                onClick={handleLearnBlockData}
                title="Pelajari ulang seluruh data aktual blok ini (zona PVMBG, curah hujan, cek lahan, catatan & foto)"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#6B855D] px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#5A724E] disabled:opacity-65"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${learning ? 'animate-spin' : ''}`} />
                <span>{learning ? 'Mempelajari...' : 'Pelajari'}</span>
              </button>
            </div>

            {/* Real Data Signals Used */}
            <div className="flex flex-wrap gap-1.5">
              {advice.dataSignals.map((sig) => (
                <span
                  key={sig}
                  className="rounded-full bg-[#F3F5F1] px-2.5 py-1 text-xs font-semibold text-[#263024]"
                >
                  {sig}
                </span>
              ))}
            </div>

            {/* Synthesized Conclusion from Actual Field Note Description & Photo */}
            {advice.noteConclusion && (
              <div className="rounded-xl border border-[#DCE4D7] bg-[#F8FAF6] px-3 py-2.5 text-[13px] leading-relaxed text-[#1F261E]">
                <span className="block font-bold text-[#4E6642]">
                  Kesimpulan Catatan &amp; Foto Lapangan:
                </span>
                <p className="mt-0.5 text-neutral-800">{advice.noteConclusion}</p>
              </div>
            )}

            <div>
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#1F261E]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#6B855D]" />
                Mitigasi Tercepat di Lahan:
              </p>
              <ul className="mt-1.5 list-disc space-y-2 pl-4 text-[13px] leading-relaxed text-neutral-800">
                {advice.mitigationSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#1F261E]">
                <Navigation className="h-4 w-4 shrink-0 text-[#263024]" />
                Kesiapsiagaan &amp; Evakuasi Cepat:
              </p>
              <ul className="mt-1.5 list-disc space-y-2 pl-4 text-[13px] leading-relaxed text-neutral-800">
                {advice.evacuationSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            <p className="border-t border-[#ECEEE9] pt-2.5 text-xs leading-relaxed text-neutral-500">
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

      {/* Detail Temuan Modal (Portaled to document.body so it always centers cleanly above map/widgets) */}
      {activeFinding &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setActiveFinding(null)}
            className="fixed inset-0 z-[1300] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#E5E7E3] bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#ECEEE9] px-5 py-4">
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-[#F3DF7C] px-2.5 py-0.5 text-[10px] font-bold text-[#1F261E] uppercase">
                    {activeFinding.kind === 'catatan' ? 'Catatan Lapangan' : 'Temuan Cek Lahan'}
                  </span>
                  <h3 className="mt-1.5 text-base font-extrabold text-[#1F261E]">
                    {activeFinding.title}
                  </h3>
                  {block?.name && (
                    <p className="mt-0.5 truncate text-xs text-neutral-500">{block.name}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveFinding(null)}
                  aria-label="Tutup detail temuan"
                  className="cursor-pointer rounded-full p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="space-y-3.5 overflow-y-auto px-5 py-4 text-sm text-neutral-700">
                {activeFinding.photo ? (
                  <img
                    src={activeFinding.photo}
                    alt={activeFinding.title}
                    className="max-h-64 w-full rounded-2xl border border-[#E5E7E3] object-cover"
                  />
                ) : (
                  <div className="flex h-28 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[#D8DFD4] bg-[#F8FAF6] text-xs text-neutral-400">
                    <ImageIcon className="h-6 w-6" />
                    <span>Tidak ada foto terlampir</span>
                  </div>
                )}

                <div className="rounded-2xl border border-[#ECEEE9] bg-[#FAFBF9] p-3.5">
                  <p className="text-xs font-bold tracking-wide text-neutral-500 uppercase">
                    Fakta Temuan
                  </p>
                  <p className="mt-1 leading-relaxed text-[#1F261E]">{activeFinding.summary}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-neutral-600">
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
                    <User className="h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                    <span className="truncate">{activeFinding.reporter || 'Koordinator'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl bg-[#F8F9F7] px-3 py-2">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                    <span className="truncate">{activeFinding.date || '-'}</span>
                  </div>
                </div>

                {activeFinding.lat != null && activeFinding.lng != null && (
                  <p className="flex items-center gap-1.5 text-xs text-neutral-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B855D]" />
                    <span>
                      Koordinat: {Number(activeFinding.lat).toFixed(5)},{' '}
                      {Number(activeFinding.lng).toFixed(5)}
                    </span>
                  </p>
                )}

                <p className="border-t border-[#ECEEE9] pt-2.5 text-[11px] leading-relaxed text-neutral-500">
                  Catatan pengguna, belum diverifikasi, bukan status resmi PVMBG.
                </p>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
