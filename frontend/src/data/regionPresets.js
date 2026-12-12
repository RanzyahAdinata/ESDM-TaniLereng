/**
 * Curated Indonesian Highland Agricultural Slope Presets.
 * Coordinates are placed on actual terraced farming / vegetable / tea slopes
 * (NOT residential town centers), paired with matching regional Kartu Kebun info.
 */

function makePlotPolygon(lat, lng, size = 0.002) {
  return [
    [Number((lat + size).toFixed(5)), Number((lng - size * 1.1).toFixed(5))],
    [Number((lat + size * 1.2).toFixed(5)), Number((lng + size * 0.8).toFixed(5))],
    [Number((lat - size * 0.6).toFixed(5)), Number((lng + size * 1.1).toFixed(5))],
    [Number((lat - size * 1.1).toFixed(5)), Number((lng - size * 0.7).toFixed(5))],
  ];
}

export const REGION_PRESETS = [
  {
    key: 'pangalengan',
    name: 'Pangalengan, Kab. Bandung, Jawa Barat',
    shortName: 'Pangalengan',
    groupName: 'Kelompok Tani Harapan Pangalengan',
    district: 'Kec. Pangalengan',
    city: 'Kab. Bandung',
    province: 'Jawa Barat',
    lat: -7.1852,
    lng: 107.5745,
    contacts: {
      bpbd_contact: 'BPBD Kab. Bandung (022) 589-1113',
      ppl_contact: 'PPL Kec. Pangalengan',
      village_head_contact: 'Kantor Desa Margamekar',
      assembly_point: 'Balai Desa Margamekar',
      emergency_number: '112 / BPBD Kab. Bandung',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Sayur Margamekar',
        owner_name: 'Pak Budi',
        land_type: 'Terasering Sayur',
        lat: -7.1852,
        lng: 107.5745,
        area_ha: 1.4,
        polygon: makePlotPolygon(-7.1852, 107.5745, 0.0022),
      },
      {
        name: 'Blok B — Lereng Kebun Warnasari',
        owner_name: 'Bu Siti',
        land_type: 'Kebun Hortikultura',
        lat: -7.191,
        lng: 107.5815,
        area_ha: 1.1,
        polygon: makePlotPolygon(-7.191, 107.5815, 0.002),
      },
      {
        name: 'Blok C — Teras Palawija Selatan',
        owner_name: 'Pak Dedi',
        land_type: 'Palawija Lereng',
        lat: -7.1795,
        lng: 107.568,
        area_ha: 0.9,
        polygon: makePlotPolygon(-7.1795, 107.568, 0.0018),
      },
    ],
  },
  {
    key: 'lembang',
    name: 'Lembang, Kab. Bandung Barat, Jawa Barat',
    shortName: 'Lembang',
    groupName: 'Kelompok Tani Lereng Cibodas',
    district: 'Kec. Lembang',
    city: 'Kab. Bandung Barat',
    province: 'Jawa Barat',
    lat: -6.8185,
    lng: 107.658,
    contacts: {
      bpbd_contact: 'BPBD Kab. Bandung Barat (022) 686-4911',
      ppl_contact: 'PPL Kec. Lembang (BPP Lembang)',
      village_head_contact: 'Kantor Desa Cibodas',
      assembly_point: 'Balai Desa Cibodas',
      emergency_number: '112 / BPBD Bandung Barat',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Sayur Cibodas Atas',
        owner_name: 'Pak Asep',
        land_type: 'Terasering Sayur',
        lat: -6.8185,
        lng: 107.658,
        area_ha: 1.3,
        polygon: makePlotPolygon(-6.8185, 107.658, 0.002),
      },
      {
        name: 'Blok B — Lereng Hortikultura Suntenjaya',
        owner_name: 'Bu Neneng',
        land_type: 'Kebun Sayur',
        lat: -6.824,
        lng: 107.6655,
        area_ha: 1.0,
        polygon: makePlotPolygon(-6.824, 107.6655, 0.0019),
      },
      {
        name: 'Blok C — Lahan Teras Cikidang',
        owner_name: 'Pak Ujang',
        land_type: 'Palawija Lereng',
        lat: -6.812,
        lng: 107.649,
        area_ha: 1.2,
        polygon: makePlotPolygon(-6.812, 107.649, 0.002),
      },
    ],
  },
  {
    key: 'wonosobo',
    name: 'Wonosobo (Garung/Tambi), Jawa Tengah',
    shortName: 'Wonosobo',
    groupName: 'Kelompok Tani Lereng Sindoro',
    district: 'Kec. Kejajar / Garung',
    city: 'Kab. Wonosobo',
    province: 'Jawa Tengah',
    lat: -7.2745,
    lng: 109.921,
    contacts: {
      bpbd_contact: 'BPBD Kab. Wonosobo (0286) 322-908',
      ppl_contact: 'PPL BPP Kec. Kejajar',
      village_head_contact: 'Kantor Desa Tambi',
      assembly_point: 'Balai Desa Tambi',
      emergency_number: '112 / BPBD Wonosobo',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Kentang Lereng Tambi',
        owner_name: 'Pak Slamet',
        land_type: 'Terasering Kentang',
        lat: -7.2745,
        lng: 109.921,
        area_ha: 1.5,
        polygon: makePlotPolygon(-7.2745, 109.921, 0.0021),
      },
      {
        name: 'Blok B — Kebun Sayur Lereng Garung',
        owner_name: 'Bu Wartini',
        land_type: 'Kebun Sayur',
        lat: -7.268,
        lng: 109.9305,
        area_ha: 1.2,
        polygon: makePlotPolygon(-7.268, 109.9305, 0.002),
      },
      {
        name: 'Blok C — Lahan Teras Barat Sindoro',
        owner_name: 'Pak Parman',
        land_type: 'Palawija Lereng',
        lat: -7.2815,
        lng: 109.914,
        area_ha: 1.0,
        polygon: makePlotPolygon(-7.2815, 109.914, 0.0019),
      },
    ],
  },
  {
    key: 'dieng',
    name: 'Dieng (Sembungan/Sikunang), Wonosobo, Jawa Tengah',
    shortName: 'Dieng',
    groupName: 'Kelompok Tani Dataran Tinggi Dieng',
    district: 'Kec. Kejajar (Dieng)',
    city: 'Kab. Wonosobo',
    province: 'Jawa Tengah',
    lat: -7.2245,
    lng: 109.9185,
    contacts: {
      bpbd_contact: 'BPBD Kab. Wonosobo (0286) 322-908',
      ppl_contact: 'PPL Wilayah Dieng',
      village_head_contact: 'Kantor Desa Sembungan',
      assembly_point: 'Lapangan Desa Sembungan',
      emergency_number: '112 / BPBD Wonosobo',
    },
    blocks: [
      {
        name: 'Blok A — Teras Kentang Sembungan',
        owner_name: 'Pak Suyono',
        land_type: 'Terasering Kentang',
        lat: -7.2245,
        lng: 109.9185,
        area_ha: 1.1,
        polygon: makePlotPolygon(-7.2245, 109.9185, 0.0019),
      },
      {
        name: 'Blok B — Lereng Carica Sikunang',
        owner_name: 'Bu Rohmah',
        land_type: 'Kebun Hortikultura',
        lat: -7.219,
        lng: 109.926,
        area_ha: 0.9,
        polygon: makePlotPolygon(-7.219, 109.926, 0.0018),
      },
      {
        name: 'Blok C — Lahan Sayur Dieng Selatan',
        owner_name: 'Pak Mulyadi',
        land_type: 'Kebun Sayur',
        lat: -7.231,
        lng: 109.912,
        area_ha: 1.0,
        polygon: makePlotPolygon(-7.231, 109.912, 0.0018),
      },
    ],
  },
  {
    key: 'argosari',
    name: 'Argosari, Senduro, Kab. Lumajang, Jawa Timur',
    shortName: 'Argosari',
    groupName: 'Kelompok Tani Tengger Argosari',
    district: 'Kec. Senduro',
    city: 'Kab. Lumajang',
    province: 'Jawa Timur',
    lat: -7.9945,
    lng: 112.996,
    contacts: {
      bpbd_contact: 'BPBD Kab. Lumajang (0334) 882-613',
      ppl_contact: 'PPL Kec. Senduro',
      village_head_contact: 'Kantor Desa Argosari',
      assembly_point: 'Balai Desa Argosari',
      emergency_number: '112 / BPBD Lumajang',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Bawang Prei Argosari',
        owner_name: 'Pak Sutrisno',
        land_type: 'Terasering Sayur',
        lat: -7.9945,
        lng: 112.996,
        area_ha: 1.3,
        polygon: makePlotPolygon(-7.9945, 112.996, 0.002),
      },
      {
        name: 'Blok B — Lereng Kentang Puncak B29',
        owner_name: 'Bu Karsini',
        land_type: 'Terasering Kentang',
        lat: -7.989,
        lng: 113.0035,
        area_ha: 1.1,
        polygon: makePlotPolygon(-7.989, 113.0035, 0.0019),
      },
      {
        name: 'Blok C — Teras Kubis Senduro',
        owner_name: 'Pak Poniman',
        land_type: 'Kebun Sayur',
        lat: -8.001,
        lng: 112.9905,
        area_ha: 0.9,
        polygon: makePlotPolygon(-8.001, 112.9905, 0.0018),
      },
    ],
  },
  {
    key: 'batu',
    name: 'Sumberbrantas, Kota Batu, Jawa Timur',
    shortName: 'Batu',
    groupName: 'Kelompok Tani Lereng Arjuno',
    district: 'Kec. Bumiaji',
    city: 'Kota Batu',
    province: 'Jawa Timur',
    lat: -7.7685,
    lng: 112.532,
    contacts: {
      bpbd_contact: 'BPBD Kota Batu (0341) 510-777',
      ppl_contact: 'PPL Kec. Bumiaji',
      village_head_contact: 'Kantor Desa Sumberbrantas',
      assembly_point: 'Balai Desa Sumberbrantas',
      emergency_number: '112 / BPBD Kota Batu',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Wortel Sumberbrantas',
        owner_name: 'Pak Eko',
        land_type: 'Terasering Sayur',
        lat: -7.7685,
        lng: 112.532,
        area_ha: 1.2,
        polygon: makePlotPolygon(-7.7685, 112.532, 0.002),
      },
      {
        name: 'Blok B — Kebun Apel Lereng Tulungrejo',
        owner_name: 'Bu Sri',
        land_type: 'Perkebunan Lereng',
        lat: -7.774,
        lng: 112.539,
        area_ha: 1.4,
        polygon: makePlotPolygon(-7.774, 112.539, 0.0021),
      },
      {
        name: 'Blok C — Teras Kentang Bumiaji',
        owner_name: 'Pak Hadi',
        land_type: 'Terasering Kentang',
        lat: -7.7625,
        lng: 112.526,
        area_ha: 1.0,
        polygon: makePlotPolygon(-7.7625, 112.526, 0.0019),
      },
    ],
  },
];

export function matchRegionPreset(location) {
  const lowerName = `${location?.name || ''} ${location?.district || ''} ${location?.city || ''}`.toLowerCase();
  return (
    REGION_PRESETS.find(
      (p) =>
        p.key === location?.key ||
        lowerName.includes(p.shortName.toLowerCase()) ||
        (Math.abs(p.lat - Number(location?.lat)) < 0.03 &&
          Math.abs(p.lng - Number(location?.lng)) < 0.03)
    ) || null
  );
}

function formatBlockCode(idx) {
  return idx < 26 ? `Blok ${String.fromCharCode(65 + idx)}` : `Blok ${idx + 1}`;
}

/**
 * Builds an accurate region bundle:
 * - Uses ALL actual mapped agricultural parcels from OSM Overpass when available
 *   (not artificially capped at 3).
 * - Pairs with curated regional Kartu Kebun contacts when the area matches a
 *   known highland region, falling back to curated slope blocks only if Overpass
 *   returned nothing (e.g. offline).
 * - For non-preset areas with 0 mapped farmlands, honestly returns 0 blocks.
 */
export function buildRegionBundle(location, realFarmlands = []) {
  const matched = matchRegionPreset(location);
  const lat = Number(location?.lat ?? matched?.lat ?? -7.1852);
  const lng = Number(location?.lng ?? matched?.lng ?? 107.5745);

  const shortPlace = (
    matched?.shortName ||
    location?.district ||
    location?.city ||
    location?.name ||
    'Wilayah Baru'
  )
    .replace(/^Kec\.\s*/i, '')
    .split(',')[0]
    .trim();

  const actualOsmBlocks = (Array.isArray(realFarmlands) ? realFarmlands : []).map((parcel, idx) => {
    const code = formatBlockCode(idx);
    const labelSuffix = parcel.raw_name
      ? parcel.raw_name
      : `${parcel.land_type || 'Lahan Pertanian'} ${shortPlace}`;
    return {
      id: crypto.randomUUID(),
      name: `${code} — ${labelSuffix}`,
      owner_name: '',
      land_type: parcel.land_type || 'Lahan Pertanian',
      lat: parcel.lat,
      lng: parcel.lng,
      area_ha: parcel.area_ha || 1.0,
      polygon: Array.isArray(parcel.polygon) ? parcel.polygon : [],
      last_zona: null,
    };
  });

  if (matched) {
    const blocks =
      actualOsmBlocks.length > 0
        ? actualOsmBlocks
        : matched.blocks.map((b) => ({
            ...b,
            id: crypto.randomUUID(),
            last_zona: null,
          }));

    return {
      isPreset: true,
      farmCardPatch: {
        group_name: matched.groupName,
        district_name: matched.district,
        city_name: matched.city,
        province_name: matched.province,
        center_lat: matched.lat,
        center_lng: matched.lng,
        ...matched.contacts,
        filled_by: 'Pengelola Setempat (bisa diedit)',
      },
      blocks,
    };
  }

  return {
    isPreset: false,
    farmCardPatch: {
      group_name: `Kelompok Tani Lereng ${shortPlace}`,
      district_name: location.district || `Kec. ${shortPlace}`,
      city_name: location.city || shortPlace,
      province_name: location.province || '',
      center_lat: lat,
      center_lng: lng,
      bpbd_contact: `BPBD ${location.city || shortPlace}`,
      ppl_contact: `Penyuluh (PPL) ${location.district || shortPlace}`,
      village_head_contact: `Kantor Desa ${shortPlace}`,
      assembly_point: `Balai Desa / Titik Kumpul ${shortPlace}`,
      emergency_number: `112 / BPBD ${location.city || shortPlace}`,
      filled_by: 'Pengelola Setempat (bisa diedit)',
    },
    blocks: actualOsmBlocks,
  };
}
