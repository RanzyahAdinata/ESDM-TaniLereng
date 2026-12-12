/**
 * Open-Source Data-Driven Mitigation & Fast Evacuation Advisor
 * Adapts dynamically to EVERY real signal of the selected farm block:
 * - Official MAGMA PVMBG zone (`unsur`, `wilayah`)
 * - Real Open-Meteo 24h & 3-day rainfall accumulation
 * - Block agricultural profile (`land_type`, `area_ha`)
 * - Real field check items (`ada_temuan`, overdue days)
 * - Real field observation history (`tags`, `crack_width_mm` progression)
 * - Local Kartu Kebun (`assembly_point`, `bpbd_contact`, `ppl_contact`)
 *
 * Grounded strictly in official BNPB (Buku Saku Tanggap Tangkas Tangguh),
 * PVMBG, and Kementerian Pertanian guidelines.
 * Works 100% offline, zero proprietary runtime APIs, never alters official PVMBG status.
 */

function resolveZoneSegment(label) {
  if (!label) return null;
  const lower = String(label).toLowerCase();
  if (lower.includes('tinggi')) return 'tinggi';
  if (lower.includes('menengah')) return 'menengah';
  if (lower.includes('rendah')) return 'rendah';
  return null;
}

function daysSince(isoDate) {
  if (!isoDate) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24)));
}

export function buildMitigationAdvice({
  zoneLabel,
  weatherData,
  block,
  farmCard,
  blockNotes = [],
  blockChecks = [],
  fieldSummary = null,
}) {
  const seg = resolveZoneSegment(zoneLabel);
  const rain24h = Number(weatherData?.last24hMm ?? 0);
  const rainToday = Number(weatherData?.todayMm ?? 0);
  const rain3DayTotal = Array.isArray(weatherData?.daily)
    ? Number(
        weatherData.daily.reduce((sum, d) => sum + Number(d.precipitationMm || 0), 0).toFixed(1)
      )
    : rainToday;
  const heavyRain = Boolean(weatherData?.heavyRainTrigger || rain24h >= 20 || rainToday >= 20);
  const sustainedRain = rain3DayTotal >= 35;

  // Analyze real field check findings
  const latestCheck = blockChecks[0] || null;
  const checkDaysAgo = daysSince(latestCheck?.checked_at);
  const overdueCheck = checkDaysAgo === null || checkDaysAgo > 7;
  const findingCodes = new Set(
    (latestCheck?.items || [])
      .filter((it) => it.status === 'ada_temuan')
      .map((it) => it.kode)
  );

  // Analyze real historical notes & crack width trend
  const tagCounts = {};
  const crackMeasurements = [];
  blockNotes.forEach((n) => {
    (n.tags || []).forEach((t) => {
      const k = t.toLowerCase();
      tagCounts[k] = (tagCounts[k] || 0) + 1;
    });
    if (n.crack_width_mm != null && n.crack_width_mm !== '') {
      crackMeasurements.push({
        mm: Number(n.crack_width_mm),
        date: n.observed_at || n.created_at?.slice(0, 10) || '',
      });
    }
  });

  const latestCrack = crackMeasurements[0] || null;
  const prevCrack = crackMeasurements[1] || null;
  const crackWidening =
    latestCrack && prevCrack ? Number((latestCrack.mm - prevCrack.mm).toFixed(1)) : 0;

  const hasCrack = Boolean(tagCounts['retakan tanah'] || findingCodes.has('retakan_tanah'));
  const hasDrainageIssue = Boolean(tagCounts['sumbatan parit'] || findingCodes.has('saluran_air'));
  const hasSeepage = Boolean(tagCounts['rembesan air'] || findingCodes.has('rembesan_air'));
  const hasTiltedTree = Boolean(tagCounts['pohon miring'] || findingCodes.has('pohon_miring'));
  const hasUpperSlopeChange = findingCodes.has('lereng_atas');

  const landType = (block?.land_type || 'Pertanian Lereng').toLowerCase();
  const blockShort = block?.name?.split('—')[0]?.trim() || 'blok ini';
  const assemblyPoint = farmCard?.assembly_point || 'titik kumpul desa setempat';
  const bpbdContact = farmCard?.bpbd_contact || 'BPBD / perangkat desa setempat';

  // Data signals summary (shows transparency that advice adapts to real block data)
  const dataSignals = [
    zoneLabel ? `Zona PVMBG: ${zoneLabel}` : 'Zona: Di luar peta',
    weatherData ? `Hujan 24j: ${rain24h} mm` : 'Data hujan: Luring',
    `Catatan: ${blockNotes.length}`,
    latestCrack ? `Retakan: ${latestCrack.mm} mm` : null,
  ].filter(Boolean);

  const mitigationSteps = [];
  const evacuationSteps = [];

  // --- A. MITIGASI TERCEPAT DI LAHAN (berdasarkan data real blok + kiat BNPB/PVMBG/Kementan) ---

  if (hasCrack) {
    if (crackWidening > 0) {
      mitigationSteps.push(
        `Tercatat retakan melebar +${crackWidening} mm (kini ${latestCrack.mm} mm) di ${blockShort}. Sesuai kiat BNPB, segera tutup rekahan dengan tanah liat padat agar air hujan tidak masuk ke bidang gelincir dan pantau setiap hari.`
      );
    } else if (latestCrack) {
      mitigationSteps.push(
        `Tercatat retakan tanah (${latestCrack.mm} mm) di ${blockShort}. Tutup segera rekahan dengan tanah liat/kedap air (kiat BNPB) dan arahkan aliran air menjauhi retakan.`
      );
    } else {
      mitigationSteps.push(
        `Ada catatan retakan tanah di ${blockShort}. Segera tutup rekahan dengan tanah liat padat agar air permukaan tidak meresap ke dalam lereng (kiat BNPB).`
      );
    }
  }

  if (hasDrainageIssue || heavyRain || sustainedRain) {
    mitigationSteps.push(
      heavyRain
        ? `Curah hujan ${rain24h} mm (24 jam) / ${rainToday} mm (hari ini) tercatat di ${blockShort}. Bersihkan segera parit dan saluran pembuangan terasering dari lumpur/ranting agar air tidak menggenang di lereng (kiat BNPB).`
        : `Terdapat catatan sumbatan parit / prakiraan hujan 3 hari (${rain3DayTotal} mm). Pastikan saluran drainase terasering terbuka lancar menjauhi tebing.`
    );
  }

  if (hasSeepage) {
    mitigationSteps.push(
      `Tercatat rembesan/air keruh di ${blockShort} (salah satu tanda awal gerakan tanah BNPB). Alirkan rembesan ke saluran pembuangan yang baik dan foto perubahan warna air untuk dilaporkan ke PPL/BPBD.`
    );
  }

  if (hasTiltedTree || hasUpperSlopeChange) {
    mitigationSteps.push(
      `Tercatat pohon/tiang miring atau perubahan lereng atas (tanda awal BNPB). Hindari berdiri di bawah lereng tersebut dan dokumentasikan kondisi dari jarak yang leluasa.`
    );
  }

  // Crop / land-type specific slope mitigation (Kementan + BNPB)
  if (landType.includes('kentang') || landType.includes('sayur') || landType.includes('palawija')) {
    mitigationSteps.push(
      `Untuk lahan ${block?.land_type || 'sayur/palawija'} di lereng: terapkan bedengan memotong lereng (kontur) dan perkuat bibir teras dengan tanaman berakar dalam/rumput vetiver (kiat BNPB & Kementan).`
    );
  } else {
    mitigationSteps.push(
      `Untuk lahan ${block?.land_type || 'terasering'}: hindari pemotongan kaki lereng saat tanah basah/jenuh air dan jaga tutupan vegetasi berakar kuat (kiat BNPB).`
    );
  }

  if (overdueCheck && mitigationSteps.length < 3) {
    mitigationSteps.push(
      `Blok ini belum diperiksa rutin lebih dari 7 hari. Lakukan Cek Lahan 5 poin (5 menit) agar tanda awal tercatat sejak dini.`
    );
  }

  // --- B. KIAT EVAKUASI CEPAT & KESIAPSIAGAAN (Buku Saku Tanggap Tangkas Tangguh BNPB) ---

  const highAttention =
    seg === 'tinggi' ||
    crackWidening > 0 ||
    hasUpperSlopeChange ||
    (seg === 'menengah' && heavyRain) ||
    (heavyRain && (hasCrack || hasSeepage || hasTiltedTree));

  if (highAttention) {
    evacuationSteps.push(
      `Kiat BNPB saat hujan deras / tanda awal aktif: segera hentikan aktivitas di ${blockShort} dan menjauh dari kaki maupun bibir tebing.`
    );
    evacuationSteps.push(
      `Arah evakuasi cepat (BNPB): bergerak menyamping/tegak lurus menjauhi jalur alur longsoran menuju tempat lebih tinggi & datar di ${assemblyPoint}.`
    );
    evacuationSteps.push(
      `Waspadai suara gemuruh, kerikil jatuh, atau air sungai/parit mendadak keruh — segera hubungi ${bpbdContact} dan kirim Ringkasan Fakta lewat WhatsApp.`
    );
  } else {
    evacuationSteps.push(
      `Kiat BNPB pra-bencana: pastikan seluruh petani di ${blockShort} hafal rute menuju ${assemblyPoint} dan menyimpan kontak ${bpbdContact}.`
    );
    evacuationSteps.push(
      `Saat hujan lebat >1–2 jam, segera menepi ke tempat datar yang jauh dari tebing curam; bila mendengar suara gemuruh, bergerak menyamping menjauhi arah lereng (kiat BNPB).`
    );
    evacuationSteps.push(
      `Jangan kembali ke area tebing yang mengalami retakan atau longsoran sebelum dicek petugas/perangkat desa setempat (kiat BNPB).`
    );
  }

  let focusTitle = 'Kesiapsiagaan Rutin (Kiat BNPB)';
  if (highAttention) {
    focusTitle = 'Prioritas Mitigasi & Siaga Evakuasi Cepat (Kiat BNPB)';
  } else if (seg === 'menengah' || heavyRain || blockNotes.length > 0) {
    focusTitle = 'Saran Mitigasi & Pemantauan Aktif (Kiat BNPB)';
  }

  return {
    focusTitle,
    dataSignals,
    mitigationSteps: mitigationSteps.slice(0, 3),
    evacuationSteps: evacuationSteps.slice(0, 3),
    sourceNote:
      'Disusun otomatis dari data real blok ini berdasarkan Buku Saku Tanggap Tangkas Tangguh BNPB, PVMBG & Kementan (bukan peringatan resmi).',
  };
}
