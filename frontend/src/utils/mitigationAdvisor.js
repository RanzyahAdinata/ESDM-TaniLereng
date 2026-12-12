/**
 * Open-Source Rule-Based Mitigation & Evacuation Preparedness Advisor
 * Grounded strictly in official PVMBG, BNPB (Buku Saku Tanggap Tangkas Tangguh),
 * and Kementerian Pertanian highland slope conservation guidelines.
 *
 * - Runs 100% locally (works offline, zero proprietary runtime APIs).
 * - Never alters or fabricates official MAGMA/PVMBG hazard status.
 * - Uses only local assembly point & BPBD contacts filled in Kartu Kebun.
 */

function resolveZoneSegment(label) {
  if (!label) return null;
  const lower = String(label).toLowerCase();
  if (lower.includes('tinggi')) return 'tinggi';
  if (lower.includes('menengah')) return 'menengah';
  if (lower.includes('rendah')) return 'rendah';
  return null;
}

export function buildMitigationAdvice({
  zoneLabel,
  weatherData,
  block,
  farmCard,
  blockNotes = [],
  fieldSummary = null,
}) {
  const seg = resolveZoneSegment(zoneLabel);
  const rain24h = Number(weatherData?.last24hMm ?? 0);
  const rainToday = Number(weatherData?.todayMm ?? 0);
  const heavyRain = Boolean(weatherData?.heavyRainTrigger || rain24h >= 20 || rainToday >= 20);
  const hasFindings = (fieldSummary?.findingsCount ?? 0) > 0 || blockNotes.length > 0;

  const recentTags = new Set();
  blockNotes.slice(0, 5).forEach((n) => {
    (n.tags || []).forEach((t) => recentTags.add(t.toLowerCase()));
  });

  const mitigationSteps = [];
  const evacuationSteps = [];

  // 1. Mitigasi Tercepat di Lahan (berdasarkan zona resmi PVMBG + curah hujan + temuan)
  if (recentTags.has('retakan tanah') || seg === 'tinggi' || (seg === 'menengah' && heavyRain)) {
    mitigationSteps.push(
      'Tutup segera retakan tanah dengan tanah liat padat agar air hujan tidak meresap ke dalam lereng.'
    );
  }

  if (recentTags.has('sumbatan parit') || heavyRain || seg === 'menengah' || seg === 'tinggi') {
    mitigationSteps.push(
      'Bersihkan parit dan saluran drainase terasering dari lumpur/ranting agar air hujan mengalir lancar menjauhi lereng.'
    );
  } else {
    mitigationSteps.push(
      'Jaga saluran air terasering tetap bersih dan lakukan pemeriksaan rutin 5 poin setiap pekan.'
    );
  }

  if (recentTags.has('rembesan air')) {
    mitigationSteps.push(
      'Arahkan aliran rembesan air/mata air baru ke saluran pembuangan stabil dan catat perubahan kekeruhannya.'
    );
  }

  if (seg === 'tinggi' || seg === 'menengah') {
    mitigationSteps.push(
      'Hindari pemotongan kaki lereng atau pengolahan tanah berat saat tanah jenuh air; perkuat bibir teras dengan tanaman berakar dalam.'
    );
  }

  // 2. Langkah Kesiapsiagaan & Evakuasi Cepat (memakai titik kumpul & kontak Kartu Kebun)
  const assemblyPoint = farmCard?.assembly_point || 'titik kumpul desa setempat';
  const bpbdContact = farmCard?.bpbd_contact || 'BPBD / perangkat desa setempat';

  if (seg === 'tinggi' || heavyRain || hasFindings) {
    evacuationSteps.push(
      'Hentikan sementara aktivitas di tebing curam atau kaki lereng saat hujan deras berlangsung lebih dari 1–2 jam.'
    );
    evacuationSteps.push(
      `Siapkan rute keluar menjauhi arah alur lembah/longsoran menuju ${assemblyPoint} (diisi pengelola setempat).`
    );
    evacuationSteps.push(
      `Segera laporkan tanda baru (retakan melebar, suara gemuruh, air tiba-tiba keruh) ke ${bpbdContact} dan bagikan Ringkasan Fakta lewat WhatsApp.`
    );
  } else {
    evacuationSteps.push(
      `Pastikan seluruh petani di ${block?.name?.split('—')[0]?.trim() || 'blok ini'} mengetahui lokasi ${assemblyPoint} dan kontak ${bpbdContact}.`
    );
    evacuationSteps.push(
      'Bila terjadi hujan lebat mendadak, segera menepi ke tempat datar yang jauh dari bibir tebing.'
    );
  }

  // Summary focus label (strictly neutral, no forbidden words)
  let focusTitle = 'Kesiapsiagaan Rutin Lahan Lereng';
  let priorityTone = 'neutral';
  if (seg === 'tinggi' || (seg === 'menengah' && heavyRain)) {
    focusTitle = 'Prioritas Mitigasi & Kesiapsiagaan Cepat';
    priorityTone = 'elevated';
  } else if (seg === 'menengah' || heavyRain || hasFindings) {
    focusTitle = 'Tindakan Mitigasi & Cek Lapangan';
    priorityTone = 'attention';
  }

  return {
    focusTitle,
    priorityTone,
    mitigationSteps: mitigationSteps.slice(0, 3),
    evacuationSteps: evacuationSteps.slice(0, 3),
    sourceNote: 'Panduan edukasi berdasarkan pedoman PVMBG, BNPB & Kementan (bukan peringatan resmi).',
  };
}
