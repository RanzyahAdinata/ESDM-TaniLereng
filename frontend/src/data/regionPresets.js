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
  // --- SUMATERA HIGHLAND AGRICULTURAL SLOPES ---
  {
    key: 'berastagi',
    name: 'Berastagi, Kab. Karo, Sumatera Utara',
    shortName: 'Berastagi',
    aliases: ['karo', 'sumatera utara', 'sinabung', 'sibayak'],
    groupName: 'Kelompok Tani Lereng Karo',
    district: 'Kec. Berastagi',
    city: 'Kab. Karo',
    province: 'Sumatera Utara',
    lat: 3.1925,
    lng: 98.5085,
    contacts: {
      bpbd_contact: 'BPBD Kab. Karo (0628) 20933',
      ppl_contact: 'PPL BPP Kec. Berastagi',
      village_head_contact: 'Kantor Desa Gundaling II',
      assembly_point: 'Lapangan Merdeka Berastagi',
      emergency_number: '112 / BPBD Kab. Karo',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Jeruk & Sayur Gundaling',
        owner_name: 'Pak Ginting',
        land_type: 'Kebun Hortikultura',
        lat: 3.1925,
        lng: 98.5085,
        area_ha: 1.5,
        polygon: makePlotPolygon(3.1925, 98.5085, 0.0021),
      },
      {
        name: 'Blok B — Teras Kentang Lereng Sibayak',
        owner_name: 'Bu Sembiring',
        land_type: 'Terasering Kentang',
        lat: 3.201,
        lng: 98.516,
        area_ha: 1.2,
        polygon: makePlotPolygon(3.201, 98.516, 0.002),
      },
      {
        name: 'Blok C — Kebun Kubis Tongkoh',
        owner_name: 'Pak Tarigan',
        land_type: 'Terasering Sayur',
        lat: 3.184,
        lng: 98.523,
        area_ha: 1.1,
        polygon: makePlotPolygon(3.184, 98.523, 0.0019),
      },
    ],
  },
  {
    key: 'bukittinggi',
    name: 'Sungai Puar / Agam (Bukittinggi), Sumatera Barat',
    shortName: 'Bukittinggi',
    aliases: ['agam', 'sumatera barat', 'sumbar', 'marapi', 'singgalang', 'sungai puar'],
    groupName: 'Kelompok Tani Lereng Marapi',
    district: 'Kec. Sungai Puar',
    city: 'Kab. Agam',
    province: 'Sumatera Barat',
    lat: -0.3545,
    lng: 100.415,
    contacts: {
      bpbd_contact: 'BPBD Kab. Agam (0752) 76311',
      ppl_contact: 'PPL BPP Kec. Sungai Puar',
      village_head_contact: 'Kantor Wali Nagari Sungai Puar',
      assembly_point: 'Balai Nagari Sungai Puar',
      emergency_number: '112 / BPBD Kab. Agam',
    },
    blocks: [
      {
        name: 'Blok A — Teras Sayur Lereng Marapi',
        owner_name: 'Pak Datuak',
        land_type: 'Terasering Sayur',
        lat: -0.3545,
        lng: 100.415,
        area_ha: 1.3,
        polygon: makePlotPolygon(-0.3545, 100.415, 0.002),
      },
      {
        name: 'Blok B — Kebun Cabai Batagak',
        owner_name: 'Bu Rahma',
        land_type: 'Kebun Hortikultura',
        lat: -0.361,
        lng: 100.408,
        area_ha: 1.0,
        polygon: makePlotPolygon(-0.361, 100.408, 0.0019),
      },
      {
        name: 'Blok C — Sawah Terasering Sariak',
        owner_name: 'Pak Hendri',
        land_type: 'Sawah Terasering',
        lat: -0.348,
        lng: 100.422,
        area_ha: 1.2,
        polygon: makePlotPolygon(-0.348, 100.422, 0.002),
      },
    ],
  },
  {
    key: 'kerinci',
    name: 'Kayu Aro, Kab. Kerinci, Jambi',
    shortName: 'Kerinci',
    aliases: ['kayu aro', 'jambi', 'gunung kerinci'],
    groupName: 'Kelompok Tani Lereng Kerinci',
    district: 'Kec. Kayu Aro',
    city: 'Kab. Kerinci',
    province: 'Jambi',
    lat: -1.789,
    lng: 101.264,
    contacts: {
      bpbd_contact: 'BPBD Kab. Kerinci (0748) 21113',
      ppl_contact: 'PPL Kec. Kayu Aro',
      village_head_contact: 'Kantor Desa Kersik Tuo',
      assembly_point: 'Lapangan Desa Kersik Tuo',
      emergency_number: '112 / BPBD Kab. Kerinci',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Teh Lereng Kersik Tuo',
        owner_name: 'Pak Arman',
        land_type: 'Perkebunan Teh',
        lat: -1.789,
        lng: 101.264,
        area_ha: 2.1,
        polygon: makePlotPolygon(-1.789, 101.264, 0.0023),
      },
      {
        name: 'Blok B — Teras Kentang Kayu Aro',
        owner_name: 'Bu Yanti',
        land_type: 'Terasering Kentang',
        lat: -1.796,
        lng: 101.272,
        area_ha: 1.4,
        polygon: makePlotPolygon(-1.796, 101.272, 0.002),
      },
    ],
  },
  {
    key: 'takengon',
    name: 'Takengon (Gayo), Kab. Aceh Tengah, Aceh',
    shortName: 'Takengon',
    aliases: ['aceh tengah', 'gayo', 'aceh'],
    groupName: 'Kelompok Tani Kopi Gayo',
    district: 'Kec. Bebesen',
    city: 'Kab. Aceh Tengah',
    province: 'Aceh',
    lat: 4.618,
    lng: 96.835,
    contacts: {
      bpbd_contact: 'BPBD Kab. Aceh Tengah (0643) 21113',
      ppl_contact: 'PPL Kec. Bebesen',
      village_head_contact: 'Kantor Reje Kampung',
      assembly_point: 'Lapangan Musara Alun',
      emergency_number: '112 / BPBD Aceh Tengah',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Kopi Arabika Lereng Gayo',
        owner_name: 'Pak Aman',
        land_type: 'Perkebunan Kopi',
        lat: 4.618,
        lng: 96.835,
        area_ha: 1.8,
        polygon: makePlotPolygon(4.618, 96.835, 0.0022),
      },
      {
        name: 'Blok B — Kebun Kopi & Alpukat Bebesen',
        owner_name: 'Bu Salma',
        land_type: 'Perkebunan Kopi',
        lat: 4.611,
        lng: 96.843,
        area_ha: 1.4,
        polygon: makePlotPolygon(4.611, 96.843, 0.002),
      },
    ],
  },
  {
    key: 'pagaralam',
    name: 'Pagar Alam (Lereng Dempo), Sumatera Selatan',
    shortName: 'Pagar Alam',
    aliases: ['dempo', 'sumatera selatan', 'sumsel'],
    groupName: 'Kelompok Tani Lereng Dempo',
    district: 'Kec. Dempo Utara',
    city: 'Kota Pagar Alam',
    province: 'Sumatera Selatan',
    lat: -4.028,
    lng: 103.188,
    contacts: {
      bpbd_contact: 'BPBD Kota Pagar Alam (0730) 622-113',
      ppl_contact: 'PPL Kec. Dempo Utara',
      village_head_contact: 'Kantor Lurah Pagar Wangi',
      assembly_point: 'Lapangan Dempo Utara',
      emergency_number: '112 / BPBD Pagar Alam',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Teh Lereng Dempo',
        owner_name: 'Pak Hendra',
        land_type: 'Perkebunan Teh',
        lat: -4.028,
        lng: 103.188,
        area_ha: 2.0,
        polygon: makePlotPolygon(-4.028, 103.188, 0.0022),
      },
      {
        name: 'Blok B — Kebun Kopi Robusta Dempo',
        owner_name: 'Bu Kartini',
        land_type: 'Perkebunan Kopi',
        lat: -4.035,
        lng: 103.196,
        area_ha: 1.5,
        polygon: makePlotPolygon(-4.035, 103.196, 0.002),
      },
    ],
  },
  // --- BALI, NUSA TENGGARA & SULAWESI HIGHLAND SLOPES ---
  {
    key: 'kintamani',
    name: 'Kintamani, Kab. Bangli, Bali',
    shortName: 'Kintamani',
    aliases: ['bangli', 'bali', 'batur'],
    groupName: 'Subak Abian Lereng Batur',
    district: 'Kec. Kintamani',
    city: 'Kab. Bangli',
    province: 'Bali',
    lat: -8.248,
    lng: 115.332,
    contacts: {
      bpbd_contact: 'BPBD Kab. Bangli (0366) 91113',
      ppl_contact: 'PPL Kec. Kintamani',
      village_head_contact: 'Kantor Perbekel Batur Tengah',
      assembly_point: 'Wantilan Desa Batur',
      emergency_number: '112 / BPBD Bangli',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Jeruk & Kopi Kintamani',
        owner_name: 'Pak Wayan',
        land_type: 'Perkebunan Kopi',
        lat: -8.248,
        lng: 115.332,
        area_ha: 1.4,
        polygon: makePlotPolygon(-8.248, 115.332, 0.002),
      },
      {
        name: 'Blok B — Teras Bawang & Kubis Songan',
        owner_name: 'Bu Made',
        land_type: 'Terasering Sayur',
        lat: -8.241,
        lng: 115.341,
        area_ha: 1.1,
        polygon: makePlotPolygon(-8.241, 115.341, 0.0019),
      },
    ],
  },
  {
    key: 'sembalun',
    name: 'Sembalun, Kab. Lombok Timur, NTB',
    shortName: 'Sembalun',
    aliases: ['lombok', 'lombok timur', 'rinjani', 'ntb'],
    groupName: 'Kelompok Tani Lereng Rinjani',
    district: 'Kec. Sembalun',
    city: 'Kab. Lombok Timur',
    province: 'Nusa Tenggara Barat',
    lat: -8.368,
    lng: 116.535,
    contacts: {
      bpbd_contact: 'BPBD Kab. Lombok Timur (0376) 21113',
      ppl_contact: 'PPL BPP Kec. Sembalun',
      village_head_contact: 'Kantor Desa Sembalun Lawang',
      assembly_point: 'Lapangan Umum Sembalun',
      emergency_number: '112 / BPBD Lombok Timur',
    },
    blocks: [
      {
        name: 'Blok A — Lahan Bawang Putih Sembalun',
        owner_name: 'Pak Lalu',
        land_type: 'Terasering Sayur',
        lat: -8.368,
        lng: 116.535,
        area_ha: 1.3,
        polygon: makePlotPolygon(-8.368, 116.535, 0.002),
      },
      {
        name: 'Blok B — Kebun Kentang & Stroberi Lawang',
        owner_name: 'Bu Baiq',
        land_type: 'Kebun Hortikultura',
        lat: -8.361,
        lng: 116.528,
        area_ha: 1.0,
        polygon: makePlotPolygon(-8.361, 116.528, 0.0019),
      },
    ],
  },
  {
    key: 'malino',
    name: 'Malino (Tinggimoncong), Kab. Gowa, Sulawesi Selatan',
    shortName: 'Malino',
    aliases: ['gowa', 'sulawesi selatan', 'sulsel', 'bawakaraeng', 'tinggimoncong'],
    groupName: 'Kelompok Tani Lereng Bawakaraeng',
    district: 'Kec. Tinggimoncong',
    city: 'Kab. Gowa',
    province: 'Sulawesi Selatan',
    lat: -5.249,
    lng: 119.865,
    contacts: {
      bpbd_contact: 'BPBD Kab. Gowa (0411) 861-113',
      ppl_contact: 'PPL Kec. Tinggimoncong',
      village_head_contact: 'Kantor Kelurahan Malino',
      assembly_point: 'Lapangan Malino',
      emergency_number: '112 / BPBD Kab. Gowa',
    },
    blocks: [
      {
        name: 'Blok A — Kebun Teh Lereng Pattapang',
        owner_name: 'Pak Daeng',
        land_type: 'Perkebunan Teh',
        lat: -5.249,
        lng: 119.865,
        area_ha: 1.7,
        polygon: makePlotPolygon(-5.249, 119.865, 0.0021),
      },
      {
        name: 'Blok B — Kebun Sayur & Stroberi Malino',
        owner_name: 'Bu Hasnah',
        land_type: 'Kebun Hortikultura',
        lat: -5.256,
        lng: 119.873,
        area_ha: 1.1,
        polygon: makePlotPolygon(-5.256, 119.873, 0.0019),
      },
    ],
  },
];

export function matchRegionPreset(location) {
  const lowerName = `${location?.name || ''} ${location?.district || ''} ${location?.city || ''} ${location?.province || ''}`.toLowerCase();
  return (
    REGION_PRESETS.find((p) => {
      if (p.key === location?.key) return true;
      if (lowerName.includes(p.shortName.toLowerCase())) return true;
      if (Array.isArray(p.aliases) && p.aliases.some((alias) => lowerName.includes(alias))) {
        return true;
      }
      if (
        location?.lat != null &&
        location?.lng != null &&
        Math.abs(p.lat - Number(location.lat)) < 0.08 &&
        Math.abs(p.lng - Number(location.lng)) < 0.08
      ) {
        return true;
      }
      return false;
    }) || null
  );
}

export function formatBlockCode(idx) {
  let n = Math.max(0, Math.floor(Number(idx) || 0));
  let letters = '';
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `Blok ${letters}`;
}

export function parseBlockCodeIndex(name = '') {
  const m = String(name || '')
    .trim()
    .match(/^Blok\s+([A-Z]+)(?:\s*[—\-–]|$)/i);
  if (!m) return -1;
  const letters = m[1].toUpperCase();
  let val = 0;
  for (let i = 0; i < letters.length; i += 1) {
    val = val * 26 + (letters.charCodeAt(i) - 64);
  }
  return val - 1; // A -> 0, Z -> 25, AA -> 26, AZ -> 51, BA -> 52
}

/**
 * Returns the next unused alphabetic block code (A..Z, AA..AZ, BA..BZ, ...),
 * always advancing past the highest existing code so duplicates never occur.
 */
export function getNextBlockCode(existingBlocks = []) {
  let maxIdx = -1;
  for (const b of existingBlocks) {
    const idx = parseBlockCodeIndex(b?.name);
    if (idx > maxIdx) maxIdx = idx;
  }
  const nextIdx = Math.max(existingBlocks.length, maxIdx + 1);
  return formatBlockCode(nextIdx);
}

/**
 * Repairs legacy/duplicate/non-alphabetic block prefixes (e.g. "Blok 27", "Blok [",
 * or duplicate "Blok A") into clean sequential A..Z, AA..AZ, BA..BZ codes while
 * preserving the area subtitle.
 */
export function normalizeBlockListCodes(list = []) {
  if (!Array.isArray(list) || list.length === 0) return list;
  const seen = new Set();
  let nextSeq = 0;

  return list.map((block) => {
    const rawName = String(block?.name || '').trim();
    const parts = rawName.split('—');
    const prefix = (parts[0] || '').trim();
    const subtitle = parts.slice(1).join('—').trim();
    const parsedIdx = parseBlockCodeIndex(rawName);
    const isBrokenBlokPrefix = /^Blok\s+/i.test(prefix) && parsedIdx < 0;

    if (parsedIdx >= 0 && !seen.has(parsedIdx)) {
      seen.add(parsedIdx);
      if (parsedIdx >= nextSeq) nextSeq = parsedIdx + 1;
      return block;
    }

    if (isBrokenBlokPrefix || (parsedIdx >= 0 && seen.has(parsedIdx))) {
      while (seen.has(nextSeq)) nextSeq += 1;
      const newCode = formatBlockCode(nextSeq);
      seen.add(nextSeq);
      nextSeq += 1;
      return {
        ...block,
        name: subtitle ? `${newCode} — ${subtitle}` : newCode,
      };
    }

    return block;
  });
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
        province_id: '',
        city_id: '',
        district_id: '',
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
      province_id: '',
      city_id: '',
      district_id: '',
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
