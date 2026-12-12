/**
 * Open-Source Data-Driven Mitigation & Fast Evacuation Advisor
 * Adapts dynamically to EVERY real signal of the selected farm block:
 * - Official MAGMA PVMBG zone (`unsur`, `wilayah`)
 * - Real Open-Meteo 24h & 3-day rainfall accumulation
 * - Block agricultural profile (`land_type`, `area_ha`)
 * - Real field check items (`ada_temuan`, overdue days)
 * - Real field observation notes: tags, full Indonesian `note_text` description,
 *   `crack_width_mm` progression, AND attached field photo visual indicators.
 * - Local Kartu Kebun (`assembly_point`, `bpbd_contact`, `ppl_contact`)
 *
 * Grounded strictly in official BNPB (Buku Saku Tanggap Tangkas Tangguh),
 * PVMBG, and Kementerian Pertanian guidelines.
 * Works 100% offline, zero proprietary runtime APIs, never alters official PVMBG status.
 */

function resolveZoneSegment(label) {
  if (!label) return null;
  const lower = String(label).toLowerCase();
  if (lower.includes('sangat rendah')) return 'sangat_rendah';
  if (lower.includes('tinggi')) return 'tinggi';
  if (lower.includes('menengah')) return 'menengah';
  if (lower.includes('rendah')) return 'rendah';
  return null;
}

function daysSince(isoDate) {
  if (!isoDate) return null;
  return Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24)));
}

/**
 * Lightweight, 100% offline HTML5 Canvas visual cue analyzer for attached field photos.
 * Extracts objective visual traits (exposed soil/earth ratio, green vegetation ratio,
 * dark crevice/shadow contrast, low-light rainy lighting) without any external API.
 */
export function analyzeFieldPhoto(dataUrl) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof Image === 'undefined' || typeof document === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const size = 48;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const total = size * size;

        let soilPx = 0;
        let greenPx = 0;
        let darkPx = 0;
        let lumSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          lumSum += lum;

          if (lum < 58) darkPx += 1;
          if (g > r + 10 && g > b + 8 && g > 50) greenPx += 1;
          // Earth / mud / brown soil hue band
          if (r > g && g >= b - 8 && r - b >= 14 && lum >= 45 && lum <= 205) {
            soilPx += 1;
          }
        }

        const avgLum = Math.round(lumSum / total);
        const soilRatio = soilPx / total;
        const greenRatio = greenPx / total;
        const darkRatio = darkPx / total;

        const visualNotes = [];
        if (soilRatio >= 0.34) {
          visualNotes.push('dominasi permukaan tanah/lereng terbuka');
        } else if (greenRatio >= 0.35) {
          visualNotes.push('tutupan vegetasi/tanaman kebun cukup rapat');
        }
        if (darkRatio >= 0.28) {
          visualNotes.push('kontras gelap/bayangan celah cukup tinggi');
        }
        if (avgLum < 85) {
          visualNotes.push('pencahayaan redup/mendung');
        }

        resolve({
          soilRatio: Number(soilRatio.toFixed(2)),
          greenRatio: Number(greenRatio.toFixed(2)),
          darkRatio: Number(darkRatio.toFixed(2)),
          avgLum,
          summary:
            visualNotes.length > 0
              ? visualNotes.join(', ')
              : 'kondisi visual permukaan lahan terekam jelas',
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function parseIndonesianDescription(text) {
  const lower = String(text || '').toLowerCase();
  return {
    crack: /retak|rekah|belah|celah|renggang|memanjang|melebar/.test(lower),
    drainage: /parit|saluran|got|selokan|sumbat|tersumbat|meluap|genang|banjir|lumpur|ranting/.test(
      lower
    ),
    seepage: /rembes|bocor|mata air|keruh|berlumpur|aliran air|becek|basah/.test(lower),
    tilted: /miring|condong|roboh|tumbang|pohon|tiang|pagar/.test(lower),
    groundShift:
      /amblas|ambles|turun|longsor|runtuh|gugur|kerikil|gemuruh|bergeser|geser|terkikis|tebing/.test(
        lower
      ),
    structure: /dinding|tembok|rumah|gudang|saung|pondasi|jalan|jembatan|pintu|jendela/.test(lower),
  };
}

export function buildMitigationAdvice({
  zoneLabel,
  weatherData,
  block,
  farmCard,
  blockNotes = [],
  blockChecks = [],
  photoAnalysis = null,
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

  // Analyze real field check findings (submitted checks only)
  const latestCheck = blockChecks.find((c) => c.submitted === true) || blockChecks[0] || null;
  const checkDaysAgo = daysSince(latestCheck?.checked_at);
  const overdueCheck = checkDaysAgo === null || checkDaysAgo > 7;
  const findingCodes = new Set(
    (latestCheck?.items || [])
      .filter((it) => it.status === 'ada_temuan')
      .map((it) => it.kode)
  );

  // Analyze real historical notes: tags, full description text, crack width, and photo evidence
  const tagCounts = {};
  const crackMeasurements = [];
  const textCues = {
    crack: false,
    drainage: false,
    seepage: false,
    tilted: false,
    groundShift: false,
    structure: false,
  };
  let photosCount = 0;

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
    if (n.photo_data_url) {
      photosCount += 1;
    }
    const parsed = parseIndonesianDescription(n.note_text);
    Object.keys(textCues).forEach((key) => {
      if (parsed[key]) textCues[key] = true;
    });
  });

  const latestNote = blockNotes[0] || null;
  const latestCrack = crackMeasurements[0] || null;
  const prevCrack = crackMeasurements[1] || null;
  const crackWidening =
    latestCrack && prevCrack ? Number((latestCrack.mm - prevCrack.mm).toFixed(1)) : 0;

  const hasCrack = Boolean(
    tagCounts['retakan tanah'] || findingCodes.has('retakan_tanah') || textCues.crack
  );
  const hasDrainageIssue = Boolean(
    tagCounts['sumbatan parit'] || findingCodes.has('saluran_air') || textCues.drainage
  );
  const hasSeepage = Boolean(
    tagCounts['rembesan air'] || findingCodes.has('rembesan_air') || textCues.seepage
  );
  const hasTiltedTree = Boolean(
    tagCounts['pohon miring'] || findingCodes.has('pohon_miring') || textCues.tilted
  );
  const hasUpperSlopeChange = Boolean(findingCodes.has('lereng_atas') || textCues.groundShift);
  const hasStructureCue = Boolean(textCues.structure);

  const landType = (block?.land_type || 'Pertanian Lereng').toLowerCase();
  const landTypeDisplay = block?.land_type || 'Pertanian Lereng';
  const blockShort = block?.name?.split('—')[0]?.trim() || 'blok ini';
  const blockDetailName = block?.name?.split('—')[1]?.trim() || '';
  const blockLabel = blockDetailName ? `${blockShort} (${blockDetailName})` : blockShort;
  const areaHa = Number(block?.area_ha || 0);
  const ownerName = block?.owner_name?.trim() || '';
  const districtName = farmCard?.district_name || '';
  const assemblyPoint = farmCard?.assembly_point || 'titik kumpul desa setempat';
  const bpbdContact = farmCard?.bpbd_contact || 'BPBD / perangkat desa setempat';
  const pplContact = farmCard?.ppl_contact || 'penyuluh pertanian (PPL) setempat';
  const todayProb = Number(weatherData?.todayProb ?? 0);

  // Deterministic block fingerprint so neighboring blocks with similar rainfall still
  // highlight distinct, complementary operational checks instead of repeating identical lines
  const blockSeed = String(block?.id || block?.name || '0')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  // Data signals summary (shows transparency that advice adapts to real block data)
  const dataSignals = [
    zoneLabel ? `Zona PVMBG: ${zoneLabel}` : 'Zona: Di luar peta',
    weatherData ? `Hujan 24j: ${rain24h} mm` : 'Data hujan: Luring',
    areaHa > 0 ? `${landTypeDisplay} • ±${areaHa} Ha` : landTypeDisplay,
    `Catatan: ${blockNotes.length}`,
    photosCount > 0 ? `Foto: ${photosCount}` : null,
    latestCrack ? `Retakan: ${latestCrack.mm} mm` : null,
  ].filter(Boolean);

  // Build concise actual conclusion from the user's latest note description & attached photo
  let noteConclusion = null;
  if (latestNote) {
    const snippet =
      latestNote.note_text && latestNote.note_text.length > 85
        ? `${latestNote.note_text.slice(0, 82).trim()}...`
        : latestNote.note_text || '';
    const detectedThemes = [];
    if (hasCrack) detectedThemes.push('retakan tanah');
    if (hasDrainageIssue) detectedThemes.push('hambatan saluran/parit');
    if (hasSeepage) detectedThemes.push('rembesan/air keruh');
    if (hasTiltedTree) detectedThemes.push('kemiringan pohon/tiang');
    if (hasUpperSlopeChange) detectedThemes.push('perubahan/amblesan lereng');
    if (hasStructureCue) detectedThemes.push('dampak pada jalan/bangunan kebun');

    const themeText =
      detectedThemes.length > 0
        ? `Mencatat indikasi ${detectedThemes.join(', ')}`
        : 'Mencatat observasi lapangan terbaru';

    const photoPart =
      photosCount > 0
        ? photoAnalysis?.summary
          ? ` • Foto (${photosCount}): ${photoAnalysis.summary}.`
          : ` • ${photosCount} foto dokumentasi siap dilampirkan ke BPBD/PPL.`
        : ' • Belum ada foto terlampir (disarankan unggah foto untuk verifikasi PPL/BPBD).';

    noteConclusion = `${themeText}${snippet ? ` ("${snippet}")` : ''}${photoPart}`;
  }

  // Tailored crop / land-type slope conservation & evacuation nuances (Kementan + BNPB)
  function getCropProfile() {
    if (landType.includes('kentang')) {
      return {
        mitigation: `Pada lahan ${landTypeDisplay} di ${blockLabel}: pastikan guludan dibuat memotong kontur lereng (bukan searah kemiringan) dan tutup sela bedengan dengan mulsa jerami agar tanah gembur tidak tergerus limpasan hujan (kiat Kementan & BNPB).`,
        terrainEvac: `Tanah olahan kentang cepat menjadi licin dan jenuh air saat hujan lebat; hindari jalur di bawah guludan curam dan segera naik menyamping ke jalur pematang keras menuju ${assemblyPoint}.`,
      };
    }
    if (landType.includes('sayur') || landType.includes('hortikultura')) {
      return {
        mitigation: `Khusus ${landTypeDisplay} di ${blockLabel}: bersihkan plastik mulsa/sisa panen yang sering menyumbat ujung parit teras, serta tanam rumput vetiver atau sereh wangi di bibir teras untuk mengikat tanah atas (kiat Kementan & BNPB).`,
        terrainEvac: `Saat hujan deras turun di area ${landTypeDisplay}, hentikan pemupukan atau pemanenan lebih awal agar pekerja tidak terjebak di bedengan licin; bergerak menyamping menjauhi bibir tebing menuju ${assemblyPoint}.`,
      };
    }
    if (landType.includes('palawija') || landType.includes('jagung')) {
      return {
        mitigation: `Untuk ${landTypeDisplay} di ${blockLabel}: buat rorak (lubang resapan kecil) di teras atas yang landai dan hindari pembakaran sisa batang jagung—gunakan sebagai mulsa penahan kikisan air hujan (kiat Kementan).`,
        terrainEvac: `Perhatikan kemiringan batang palawija di bagian atas ${blockShort}; bila muncul suara gemuruh atau tanah turun, segera menjauh tegak lurus dari alur lereng menuju ${assemblyPoint}.`,
      };
    }
    if (landType.includes('teh')) {
      return {
        mitigation: `Pada blok ${landTypeDisplay} di ${blockLabel}: jaga kerapatan kanopi pohon teh dan pohon pelindung, serta cek saluran pembuangan di tepi jalan petik agar tidak membentuk alur gerusan baru (kiat BNPB).`,
        terrainEvac: `Jika hujan lebat turun saat pemetikan di ${blockShort}, kumpulkan pemetik menjauhi cekungan lembah/saluran air dan arahkan melalui punggungan kebun menuju ${assemblyPoint}.`,
      };
    }
    if (landType.includes('kopi') || landType.includes('perkebunan') || landType.includes('buah')) {
      return {
        mitigation: `Untuk ${landTypeDisplay} di ${blockLabel}: manfaatkan perakaran dalam tanaman tahunan dengan menambah tanaman penutup tanah (cover crop) di sela pohon dan hindari penebangan pohon peneduh di tebing atas (kiat BNPB & Kementan).`,
        terrainEvac: `Waspadai batang pohon besar atau ranting yang mulai condong di ${blockShort} saat hujan disertai angin; menjauh ke ruang terbuka datar di ${assemblyPoint}.`,
      };
    }
    if (landType.includes('sawah')) {
      return {
        mitigation: `Khusus ${landTypeDisplay} di ${blockLabel}: kurangi ketinggian genangan air pada petak teras atas ketika hujan beruntun (${rain3DayTotal} mm/3 hari) agar bobot air tidak menekan dinding pematang (kiat BNPB).`,
        terrainEvac: `Saat debit saluran irigasi meningkat atau air mendadak keruh, segera tinggalkan petak bawah ${blockShort} dan menuju dataran lebih tinggi di ${assemblyPoint}.`,
      };
    }
    return {
      mitigation: `Pada area ${landTypeDisplay} di ${blockLabel}: hindari pemotongan kaki lereng saat tanah jenuh air, perkuat tepi teras dengan tanaman berakar kuat, dan pastikan aliran air buangan tidak mengarah ke retakan (kiat BNPB).`,
      terrainEvac: `Kenali jalur keluar menyamping dari ${blockShort} yang bebas dari tebing gantung maupun alur sungai kecil menuju ${assemblyPoint}.`,
    };
  }

  const cropProfile = getCropProfile();
  const mitigationSteps = [];
  const evacuationSteps = [];

  // --- A. MITIGASI TERCEPAT DI LAHAN (spesifik per catatan, foto, hujan, jenis tanaman & luas blok) ---

  if (hasCrack) {
    if (crackWidening > 0) {
      mitigationSteps.push(
        `Retakan tercatat melebar +${crackWidening} mm (kini ${latestCrack.mm} mm) di ${blockLabel}. Sesuai kiat BNPB, segera tutup rekahan dengan tanah liat padat agar air hujan tidak masuk ke bidang gelincir dan pantau setiap hari.`
      );
    } else if (latestCrack && latestCrack.mm >= 15) {
      mitigationSteps.push(
        `Catatan lapangan menunjukkan retakan cukup lebar (${latestCrack.mm} mm) di ${blockLabel}. Tutup segera rekahan dengan tanah liat/kedap air (kiat BNPB), alihkan air permukaan menjauhi rekahan, dan kirim foto ke ${bpbdContact}.`
      );
    } else if (latestCrack) {
      mitigationSteps.push(
        `Tercatat retakan tanah (${latestCrack.mm} mm) di ${blockLabel}. Tutup segera rekahan dengan tanah liat padat (kiat BNPB) dan arahkan aliran air menjauhi retakan.`
      );
    } else {
      mitigationSteps.push(
        `Deskripsi catatan lapangan menyebut adanya retakan di ${blockLabel}. Segera ukur lebarnya, tutup rekahan dengan tanah liat padat agar air hujan tidak meresap ke lereng (kiat BNPB).`
      );
    }
  }

  if (hasDrainageIssue || heavyRain || sustainedRain) {
    mitigationSteps.push(
      hasDrainageIssue && heavyRain
        ? `Terdapat catatan sumbatan parit bersamaan dengan hujan ${rain24h} mm (24 jam) di ${blockLabel}. Prioritaskan pembersihan lumpur/ranting di parit terasering segera setelah hujan reda agar air tidak meluap ke lereng (kiat BNPB).`
        : heavyRain
          ? `Curah hujan ${rain24h} mm (24 jam) / ${rainToday} mm (hari ini) tercatat di ${blockLabel}. Periksa dan bersihkan saluran pembuangan terasering agar air mengalir lancar menjauhi tebing (kiat BNPB).`
          : hasDrainageIssue
            ? `Catatan lapangan menunjukkan hambatan parit/saluran di ${blockLabel}. Bersihkan endapan lumpur/ranting secara berkala sebelum hujan berikutnya turun (kiat BNPB & Kementan).`
            : `Prakiraan hujan 3 hari ke depan mencapai ${rain3DayTotal} mm (peluang hari ini ${todayProb}%) di ${blockLabel}. Cek saluran buangan air di ujung teras agar limpasan tidak menggenang di lereng (kiat BNPB).`
    );
  }

  if (hasSeepage) {
    mitigationSteps.push(
      `Tercatat rembesan/air keruh di ${blockLabel} (salah satu tanda awal gerakan tanah BNPB). Alirkan rembesan ke saluran pembuangan yang baik dan dokumentasikan perubahan warna air untuk dilaporkan ke ${pplContact}.`
    );
  }

  if (hasTiltedTree || hasUpperSlopeChange || hasStructureCue) {
    mitigationSteps.push(
      `Catatan lapangan menyebut perubahan lereng/amblesan atau pohon/struktur miring di ${blockLabel}. Hindari beraktivitas tepat di bawah lereng tersebut dan laporkan kondisi beserta foto ke ${bpbdContact}.`
    );
  }

  if (photosCount > 0 && photoAnalysis?.soilRatio >= 0.34 && mitigationSteps.length < 3) {
    mitigationSteps.push(
      `Foto lapangan memperlihatkan permukaan tanah terbuka cukup luas di ${blockLabel}. Perkuat permukaan lereng dengan mulsa/tanaman penutup berakar dalam (rumput vetiver) untuk mengurangi erosi air hujan (kiat Kementan & BNPB).`
    );
  }

  // Always include crop-specific agronomy guidance if slot available
  if (mitigationSteps.length < 3) {
    mitigationSteps.push(cropProfile.mitigation);
  }

  // Area-scale & overdue inspection tailored step (ensures every block has distinct practical focus)
  if (mitigationSteps.length < 3) {
    if (areaHa >= 2.0) {
      mitigationSteps.push(
        `Karena luasan ${blockShort} cukup besar (±${areaHa} Ha), bagi pengecekan rutin menjadi sektor lereng atas dan lereng bawah${ownerName ? ` bersama ${ownerName}` : ''} agar sumbatan parit atau retakan kecil cepat ditemukan.`
      );
    } else if (overdueCheck) {
      const checkPrompts = [
        `${blockLabel} belum memiliki Cek Lahan tersubmit dalam 7 hari terakhir. Jadwalkan pemeriksaan 5 tanda alam setelah hujan (${rainToday} mm hari ini) untuk memperbarui kondisi terkini.`,
        `Lakukan patroli 5 menit di sekeliling batas ${blockLabel}${areaHa > 0 ? ` (±${areaHa} Ha)` : ''} untuk memastikan parit utama bersih dan tidak ada rembesan air keruh di kaki tebing.`,
        `Catat kondisi terasering ${blockLabel} melalui menu Cek Lahan pekan ini agar riwayat kesiapsiagaan ${districtName || 'wilayah ini'} terekam lengkap untuk ${pplContact}.`,
      ];
      mitigationSteps.push(checkPrompts[blockSeed % checkPrompts.length]);
    } else {
      mitigationSteps.push(
        `Pertahankan jadwal pemeriksaan pekanan di ${blockLabel} (terakhir dicek ${checkDaysAgo} hari lalu) dan pantau pembaruan curah hujan harian (${rainToday} mm).`
      );
    }
  }

  // --- B. KIAT EVAKUASI CEPAT & KESIAPSIAGAAN (Buku Saku Tanggap Tangkas Tangguh BNPB) ---

  const highAttention =
    seg === 'tinggi' ||
    crackWidening > 0 ||
    (latestCrack && latestCrack.mm >= 15) ||
    hasUpperSlopeChange ||
    hasStructureCue ||
    (seg === 'menengah' && heavyRain) ||
    (heavyRain && (hasCrack || hasSeepage || hasTiltedTree || hasDrainageIssue));

  if (highAttention) {
    evacuationSteps.push(
      `Kiat BNPB saat tanda awal aktif / hujan lebat: segera hentikan aktivitas di ${blockLabel}${ownerName ? ` (koordinasikan bersama ${ownerName})` : ''} dan menjauh dari kaki maupun bibir tebing.`
    );
    evacuationSteps.push(cropProfile.terrainEvac);
    evacuationSteps.push(
      photosCount > 0
        ? `Segera hubungi ${bpbdContact} dan kirim Ringkasan Fakta beserta ${photosCount} foto temuan lewat WhatsApp untuk pengecekan petugas.`
        : `Waspadai suara gemuruh, kerikil jatuh, atau air parit mendadak keruh — segera hubungi ${bpbdContact} dan kirim Ringkasan Fakta lewat WhatsApp.`
    );
  } else {
    // Distinct pre-disaster evacuation playbook tailored to block crop, size, owner & contacts
    evacuationSteps.push(cropProfile.terrainEvac);

    if (areaHa >= 1.5) {
      evacuationSteps.push(
        `Untuk area ±${areaHa} Ha di ${blockShort}: terapkan sistem saling pantau antar-pekerja (berpasangan) saat bekerja mendekati tebing${ownerName ? ` di bawah koordinasi ${ownerName}` : ''}, dan segera menepi bila hujan deras berlangsung >1 jam.`
      );
    } else {
      const standbyVariations = [
        `Simpan nomor ${bpbdContact} dan ${pplContact} di kontak cepat HP agar koordinasi di ${blockShort} berjalan lancar bila hujan lebat turun mendadak.`,
        `Sebelum bekerja di ${blockShort} saat peluang hujan tinggi (${todayProb}%), pastikan alat kerja ringan mudah ditinggalkan dan jalur menuju ${assemblyPoint} tidak terhalang.`,
        `Bila terdengar suara gemuruh atau kerikil gugur dari tebing atas ${blockShort}, segera bergerak menyamping menjauhi alur lereng menuju ${assemblyPoint} (kiat BNPB).`,
      ];
      evacuationSteps.push(standbyVariations[blockSeed % standbyVariations.length]);
    }

    evacuationSteps.push(
      seg === 'menengah'
        ? `Karena ${blockShort} berada di zona kerentanan Menengah PVMBG, jangan kembali ke area tebing yang muncul retakan baru sebelum dicek bersama ${pplContact} atau perangkat desa.`
        : `Laporkan perubahan mendadak (retakan baru atau air parit keruh) di ${blockShort} ke ${pplContact} dan perangkat desa setempat sebelum melanjutkan pengolahan lahan.`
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
    noteConclusion,
    dataSignals,
    mitigationSteps: mitigationSteps.slice(0, 3),
    evacuationSteps: evacuationSteps.slice(0, 3),
    sourceNote:
      'Disusun otomatis dari zona PVMBG, curah hujan, jenis tanaman, luas blok, catatan & foto lapangan berdasarkan Buku Saku Tanggap Tangkas Tangguh BNPB, PVMBG & Kementan (bukan peringatan resmi).',
  };
}
