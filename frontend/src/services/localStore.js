import { openDB } from 'idb';

const DB_NAME = 'tanilereng_local_db';
const DB_VERSION = 1;

export const DEFAULT_CHECKLIST_ITEMS = [
  {
    kode: 'saluran_air',
    judul: 'Saluran air atau parit tersumbat atau meluap',
    sumber: 'PVMBG & Kementan',
  },
  {
    kode: 'retakan_tanah',
    judul: 'Retakan baru di tanah, jalan kebun, atau dinding bangunan',
    sumber: 'Buku Saku BNPB',
  },
  {
    kode: 'rembesan_air',
    judul: 'Rembesan atau mata air baru, atau air tiba-tiba keruh',
    sumber: 'Buku Saku BNPB',
  },
  {
    kode: 'pohon_miring',
    judul: 'Pohon atau tiang tampak miring dibanding sebelumnya',
    sumber: 'Pedoman PVMBG',
  },
  {
    kode: 'lereng_atas',
    judul: 'Perubahan di lereng atas blok (tanah turun, jalan setapak amblas)',
    sumber: 'Pedoman PVMBG',
  },
];

export const OBSERVATION_TAGS = [
  'Retakan tanah',
  'Sumbatan parit',
  'Rembesan air',
  'Pohon miring',
  'Lainnya',
];

export const DEFAULT_FARM_CARD = {
  group_name: 'Kelompok Tani Harapan',
  province_id: '32',
  province_name: 'Jawa Barat',
  city_id: '3204',
  city_name: 'Kab. Bandung',
  district_id: '',
  district_name: 'Kec. Pangalengan',
  bpbd_contact: '(022) 589-1113',
  ppl_contact: 'Pak Hendra (PPL)',
  village_head_contact: 'Kantor Desa Margamekar',
  assembly_point: 'Balai Dusun 2',
  emergency_number: '112 / BPBD Kab. Bandung',
  filled_by: 'Pengelola Setempat',
  verified_date: '2026-12-12',
};

export const DEFAULT_BLOCKS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Blok A (Lereng Barat)',
    owner_name: 'Pak Budi',
    land_type: 'Terasering',
    lat: -7.1765,
    lng: 107.5812,
    area_ha: 1.4,
    polygon: [
      [-7.1735, 107.5782],
      [-7.1715, 107.5815],
      [-7.1742, 107.5852],
      [-7.1792, 107.5838],
      [-7.1782, 107.5805],
      [-7.1812, 107.5792],
      [-7.1795, 107.5762],
    ],
    last_zona: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Blok B (Teras Timur)',
    owner_name: 'Bu Siti',
    land_type: 'Kebun Sayur',
    lat: -7.1791,
    lng: 107.5888,
    area_ha: 1.1,
    polygon: [
      [-7.1772, 107.5865],
      [-7.1765, 107.5905],
      [-7.1808, 107.5912],
      [-7.1815, 107.5872],
    ],
    last_zona: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Blok C (Kebun Selatan)',
    owner_name: 'Pak Dedi',
    land_type: 'Palawija',
    lat: -7.1842,
    lng: 107.5825,
    area_ha: 0.9,
    polygon: [
      [-7.1825, 107.5802],
      [-7.1822, 107.5848],
      [-7.186, 107.5844],
      [-7.1858, 107.5804],
    ],
    last_zona: null,
  },
];

export const DEFAULT_CHECKS = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    block_id: '11111111-1111-4111-8111-111111111101',
    check_type: 'rutin',
    week_number: 1,
    month_key: '2026-12',
    inspector: 'Koordinator',
    checked_at: '2026-12-08T08:00:00.000Z',
    items: [
      { kode: 'saluran_air', status: 'tidak_ditemukan', tanggal: '2026-12-08' },
      { kode: 'retakan_tanah', status: 'ada_temuan', tanggal: '2026-12-08' },
      { kode: 'rembesan_air', status: 'tidak_ditemukan', tanggal: '2026-12-08' },
      { kode: 'pohon_miring', status: 'belum_dicek', tanggal: null },
      { kode: 'lereng_atas', status: 'belum_dicek', tanggal: null },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    block_id: '11111111-1111-4111-8111-111111111102',
    check_type: 'rutin',
    week_number: 1,
    month_key: '2026-12',
    inspector: 'Koordinator',
    checked_at: '2026-12-06T09:30:00.000Z',
    items: [
      { kode: 'saluran_air', status: 'ada_temuan', tanggal: '2026-12-06' },
      { kode: 'retakan_tanah', status: 'tidak_ditemukan', tanggal: '2026-12-06' },
      { kode: 'rembesan_air', status: 'tidak_ditemukan', tanggal: '2026-12-06' },
      { kode: 'pohon_miring', status: 'tidak_ditemukan', tanggal: '2026-12-06' },
      { kode: 'lereng_atas', status: 'tidak_ditemukan', tanggal: '2026-12-06' },
    ],
  },
];

export const DEFAULT_NOTES = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    block_id: '11111111-1111-4111-8111-111111111101',
    observed_at: '2026-12-12',
    reporter: 'Pak Budi (Petani)',
    tags: ['Retakan tanah'],
    note_text: 'Retakan memanjang di pinggir saluran atas blok A setelah hujan malam.',
    crack_width_mm: 15,
    lat: -7.1765,
    lng: 107.5812,
    accuracy_m: 12,
    photo_data_url: '',
    sync_status: 'Tersimpan di HP',
    created_at: '2026-12-12T07:15:00.000Z',
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    block_id: '11111111-1111-4111-8111-111111111102',
    observed_at: '2026-12-10',
    reporter: 'Koordinator',
    tags: ['Sumbatan parit'],
    note_text: 'Aliran parit terhambat endapan lumpur dan ranting di sisi timur teras.',
    crack_width_mm: null,
    lat: -7.1791,
    lng: 107.5888,
    accuracy_m: 18,
    photo_data_url: '',
    sync_status: 'Tersimpan di HP',
    created_at: '2026-12-10T14:20:00.000Z',
  },
];

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv');
      }
    },
  });
}

export const localStore = {
  async get(key, fallback = null) {
    try {
      const db = await getDb();
      const val = await db.get('kv', key);
      return val !== undefined ? val : fallback;
    } catch {
      return fallback;
    }
  },

  async set(key, value) {
    try {
      const db = await getDb();
      await db.put('kv', value, key);
    } catch {
      // Fallback ignored if private browsing blocks IndexedDB
    }
  },

  async requestPersistence() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        return await navigator.storage.persist();
      }
    } catch {
      // ignore
    }
    return false;
  },
};

/**
 * Compresses an uploaded/camera image file on the client:
 * - Resizes longest side to max 1280px
 * - Re-encodes as JPEG (quality 0.78) — automatically strips EXIF metadata!
 * Complies with TaniLereng-Spesifikasi.md Section 6 (F5) & Hackathon Security.
 */
export function compressImageStripExif(file, maxSide = 1280, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      return reject(new Error('Berkas harus berupa gambar (JPEG/PNG/WebP).'));
    }
    if (file.size > 15 * 1024 * 1024) {
      return reject(new Error('Ukuran berkas asli terlalu besar (maksimal 15 MB).'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Gambar tidak valid atau rusak.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Estimate area in Hectares for a polygon array of [lat, lng] coordinates.
 */
export function estimatePolygonAreaHa(polygon) {
  if (!Array.isArray(polygon) || polygon.length < 3) return 0;
  const R = 6371000; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  const avgLat = polygon.reduce((acc, p) => acc + p[0], 0) / polygon.length;
  const cosLat = Math.cos(toRad(avgLat));

  let area = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [lat1, lng1] = polygon[i];
    const [lat2, lng2] = polygon[(i + 1) % polygon.length];
    const x1 = toRad(lng1) * R * cosLat;
    const y1 = toRad(lat1) * R;
    const x2 = toRad(lng2) * R * cosLat;
    const y2 = toRad(lat2) * R;
    area += x1 * y2 - x2 * y1;
  }
  const sqMeters = Math.abs(area) / 2;
  return Number((sqMeters / 10000).toFixed(2));
}
