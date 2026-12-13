import { Router } from 'express';
import { z } from 'zod';
import { fetchMagmaEndpoint, MAGMA_API_BASE } from '../services/magmaService.js';
import { cacheService } from '../services/cacheService.js';

const router = Router();

const SEVEN_DAYS = 7 * 24 * 3600;
const ONE_DAY = 24 * 3600;
const ONE_HOUR = 3600;

// Popular Indonesian highland/slope agricultural areas for instant search & offline fallback
const PRESET_LOCATIONS = [
  {
    name: 'Lembang, Kab. Bandung Barat, Jawa Barat',
    district: 'Kec. Lembang',
    city: 'Kab. Bandung Barat',
    province: 'Jawa Barat',
    lat: -6.8115,
    lng: 107.6175,
  },
  {
    name: 'Pangalengan, Kab. Bandung, Jawa Barat',
    district: 'Kec. Pangalengan',
    city: 'Kab. Bandung',
    province: 'Jawa Barat',
    lat: -7.1765,
    lng: 107.5812,
  },
  {
    name: 'Wonosobo, Jawa Tengah',
    district: 'Kec. Wonosobo',
    city: 'Kab. Wonosobo',
    province: 'Jawa Tengah',
    lat: -7.3632,
    lng: 109.9001,
  },
  {
    name: 'Dieng, Kejajar, Kab. Wonosobo, Jawa Tengah',
    district: 'Kec. Kejajar (Dieng)',
    city: 'Kab. Wonosobo',
    province: 'Jawa Tengah',
    lat: -7.2055,
    lng: 109.9073,
  },
  {
    name: 'Argosari, Senduro, Kab. Lumajang, Jawa Timur',
    district: 'Kec. Senduro (Argosari)',
    city: 'Kab. Lumajang',
    province: 'Jawa Timur',
    lat: -8.0328,
    lng: 112.9922,
  },
  {
    name: 'Cisarua, Kab. Bandung Barat, Jawa Barat',
    district: 'Kec. Cisarua',
    city: 'Kab. Bandung Barat',
    province: 'Jawa Barat',
    lat: -6.8034,
    lng: 107.5621,
  },
  {
    name: 'Batu, Jawa Timur',
    district: 'Kec. Bumiaji / Batu',
    city: 'Kota Batu',
    province: 'Jawa Timur',
    lat: -7.8671,
    lng: 112.5239,
  },
  {
    name: 'Garut (Cikajang), Jawa Barat',
    district: 'Kec. Cikajang',
    city: 'Kab. Garut',
    province: 'Jawa Barat',
    lat: -7.3612,
    lng: 107.7918,
  },
];

/**
 * GET /api/lokasi/cari?q=wonosobo
 * Open-source OpenStreetMap Nominatim geocoding (Indonesia only) with caching
 * + instant preset highland farming areas.
 */
router.get('/lokasi/cari', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  if (!q) {
    return res.json({ results: PRESET_LOCATIONS, source: 'preset' });
  }

  const lower = q.toLowerCase();
  const presetMatches = PRESET_LOCATIONS.filter((p) => p.name.toLowerCase().includes(lower));

  const cacheKey = `geo:${lower}`;
  const cached = cacheService.get(cacheKey);
  if (cached) {
    return res.json({ results: cached.data, source: 'cache' });
  }

  try {
    const params = new URLSearchParams({
      q,
      format: 'jsonv2',
      addressdetails: '1',
      countrycodes: 'id',
      limit: '6',
    });

    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        'User-Agent': 'TaniLereng-Hackathon2026/1.0 (https://github.com/RanzyahAdinata/ESDM-TaniLereng)',
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return res.json({ results: presetMatches, source: 'preset' });
    }

    const items = await response.json();
    const mapped = (Array.isArray(items) ? items : []).map((item) => {
      const addr = item.address || {};
      const district =
        addr.suburb || addr.village || addr.municipality || addr.city_district || addr.town || '';
      const city = addr.county || addr.city || addr.regency || '';
      const province = addr.state || '';
      return {
        name: item.display_name,
        district: district ? (district.startsWith('Kec.') ? district : `Kec. ${district}`) : '',
        city,
        province,
        lat: Number(Number(item.lat).toFixed(5)),
        lng: Number(Number(item.lon).toFixed(5)),
      };
    });

    const combined = [...presetMatches, ...mapped].slice(0, 8);
    cacheService.set(cacheKey, combined, ONE_DAY);
    return res.json({ results: combined, source: 'openstreetmap' });
  } catch {
    return res.json({ results: presetMatches, source: 'preset' });
  }
});

// Strict Indonesia bounding box validation
const latLngSchema = z.object({
  lat: z.coerce.number().min(-11.5, 'Latitude di luar wilayah Indonesia').max(6.5),
  lng: z.coerce.number().min(94.5, 'Longitude di luar wilayah Indonesia').max(141.5),
});

function estimateOsmAreaHa(points) {
  if (!Array.isArray(points) || points.length < 3) return 1.0;
  const avgLat = points.reduce((s, p) => s + p[0], 0) / points.length;
  const latFactor = 111320;
  const lngFactor = 111320 * Math.cos((avgLat * Math.PI) / 180);
  let area = 0;
  for (let i = 0; i < points.length; i += 1) {
    const j = (i + 1) % points.length;
    area += points[i][1] * lngFactor * (points[j][0] * latFactor);
    area -= points[j][1] * lngFactor * (points[i][0] * latFactor);
  }
  const ha = Math.abs(area) / 2 / 10000;
  return Math.max(0.1, Number(ha.toFixed(2)));
}

function mapOsmLandType(tags = {}) {
  const crop = String(tags.crop || '').toLowerCase();
  const landuse = String(tags.landuse || '').toLowerCase();
  if (crop.includes('potato') || crop.includes('kentang')) return 'Terasering Kentang';
  if (crop.includes('vegetable') || crop.includes('sayur') || crop.includes('cabbage')) {
    return 'Terasering Sayur';
  }
  if (crop.includes('tea') || crop.includes('coffee') || crop.includes('teh') || crop.includes('kopi')) {
    return 'Perkebunan Lereng';
  }
  if (landuse === 'orchard' || landuse === 'vineyard') return 'Perkebunan Lereng';
  if (landuse === 'plant_nursery' || landuse === 'greenhouse_horticulture') {
    return 'Kebun Hortikultura';
  }
  return 'Lahan Pertanian';
}

/**
 * GET /api/lokasi/balik?lat=&lng=
 * Reverse geocodes GPS coordinates via OpenStreetMap Nominatim (ODbL) into real
 * Indonesian Kecamatan, Kabupaten/Kota, and Provinsi (cached 24h).
 */
router.get('/lokasi/balik', async (req, res) => {
  const parsed = latLngSchema.safeParse({ lat: req.query.lat, lng: req.query.lng });
  if (!parsed.success) {
    return res.status(400).json({ error: 'Koordinat GPS berada di luar wilayah Indonesia.' });
  }

  const { lat, lng } = parsed.data;
  const cacheKey = `geo:rev:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = cacheService.get(cacheKey);
  if (cached) {
    return res.json({ location: cached.data, source: 'cache' });
  }

  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'jsonv2',
      addressdetails: '1',
      zoom: '14',
      'accept-language': 'id',
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      {
        headers: {
          'User-Agent':
            'TaniLereng-Hackathon2026/1.0 (https://github.com/RanzyahAdinata/ESDM-TaniLereng)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(7000),
      }
    );

    if (!response.ok) {
      return res.json({
        location: {
          name: `Koordinat ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          district: 'Lokasi GPS',
          city: '',
          province: '',
          lat,
          lng,
        },
        source: 'fallback',
      });
    }

    const item = await response.json();
    const addr = item?.address || {};
    const rawDistrict =
      addr.suburb ||
      addr.village ||
      addr.municipality ||
      addr.city_district ||
      addr.town ||
      addr.county ||
      '';
    const city = addr.county || addr.city || addr.regency || '';
    const province = addr.state || '';
    const district = rawDistrict
      ? rawDistrict.startsWith('Kec.')
        ? rawDistrict
        : `Kec. ${rawDistrict}`
      : 'Lokasi GPS';

    const cleanName = [district, city, province].filter(Boolean).join(', ') || item.display_name;

    const location = {
      name: cleanName,
      district,
      city,
      province,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
    };

    cacheService.set(cacheKey, location, ONE_DAY);
    return res.json({ location, source: 'openstreetmap' });
  } catch {
    return res.json({
      location: {
        name: `Koordinat ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        district: 'Lokasi GPS',
        city: '',
        province: '',
        lat,
        lng,
      },
      source: 'fallback',
    });
  }
});

const OVERPASS_ENDPOINTS = [
  'https://overpass.openstreetmap.fr/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

async function queryOverpassFarmlands(lat, lng, deltaDeg = 0.045) {
  const s = (lat - deltaDeg).toFixed(5);
  const w = (lng - deltaDeg).toFixed(5);
  const n = (lat + deltaDeg).toFixed(5);
  const e = (lng + deltaDeg).toFixed(5);
  const bbox = `${s},${w},${n},${e}`;

  // Indexed exact-tag bbox query (10x faster and lighter than regex + around:)
  const query = `[out:json][timeout:8];
(
  way["landuse"="farmland"](${bbox});
  way["landuse"="orchard"](${bbox});
  way["landuse"="vineyard"](${bbox});
  way["landuse"="allotments"](${bbox});
  way["landuse"="plant_nursery"](${bbox});
  way["crop"](${bbox});
  relation["landuse"="farmland"](${bbox});
);
out body geom 60;`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
          'User-Agent': 'TaniLerengApp/1.0',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(9000),
      });

      if (!response.ok) continue;
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('json')) continue;
      const json = await response.json();
      if (Array.isArray(json?.elements)) {
        return json.elements;
      }
    } catch {
      // Try next Overpass mirror
    }
  }
  return [];
}

function extractGeometryFromElement(el) {
  if (Array.isArray(el.geometry) && el.geometry.length >= 3) {
    return el.geometry;
  }
  // Support OSM multipolygon relations (outer member geometry)
  if (Array.isArray(el.members)) {
    const outer = el.members.find(
      (m) => m.role === 'outer' && Array.isArray(m.geometry) && m.geometry.length >= 3
    );
    if (outer) return outer.geometry;
  }
  return [];
}

/**
 * GET /api/lokasi/lahan?lat=&lng=
 * Queries OpenStreetMap Overpass API (ODbL, open source) for ACTUAL mapped
 * agricultural parcels around the selected coordinates (auto-expands ~5km -> ~12km
 * bbox with fast exact-tag queries so all regions across Indonesia resolve reliably).
 */
router.get('/lokasi/lahan', async (req, res) => {
  const parsed = latLngSchema.safeParse({ lat: req.query.lat, lng: req.query.lng });
  if (!parsed.success) {
    return res.status(400).json({ error: 'Koordinat wilayah tidak valid.' });
  }

  const { lat, lng } = parsed.data;
  const cacheKey = `osm:farmland:v3:${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = cacheService.get(cacheKey);
  if (cached) {
    return res.json({ parcels: cached.data, source: 'openstreetmap-overpass-cache' });
  }

  try {
    let elements = await queryOverpassFarmlands(lat, lng, 0.045);
    // If center has no mapped farmland within ~5 km, expand to ~12 km
    if (elements.length === 0) {
      elements = await queryOverpassFarmlands(lat, lng, 0.11);
    }

    const candidates = [];
    for (const el of elements) {
      const geom = extractGeometryFromElement(el);
      if (geom.length < 3) continue;

      // Downsample vertices to max 16 points for clean map rendering
      const step = Math.max(1, Math.floor(geom.length / 16));
      const polygon = [];
      for (let i = 0; i < geom.length; i += step) {
        polygon.push([Number(geom[i].lat.toFixed(5)), Number(geom[i].lon.toFixed(5))]);
      }
      if (polygon.length < 3) continue;

      const clat = Number((polygon.reduce((s, p) => s + p[0], 0) / polygon.length).toFixed(5));
      const clng = Number((polygon.reduce((s, p) => s + p[1], 0) / polygon.length).toFixed(5));
      const distSq = (clat - lat) ** 2 + (clng - lng) ** 2;

      const tags = el.tags || {};
      const areaHa = estimateOsmAreaHa(polygon);
      candidates.push({
        osm_id: String(el.id),
        raw_name: tags.name || tags.crop || '',
        land_type: mapOsmLandType(tags),
        lat: clat,
        lng: clng,
        area_ha: areaHa,
        polygon,
        _distSq: distSq,
      });
    }

    // Sort closest actual farmlands first, deduplicate overlapping (<150m), keep up to 25 actual parcels
    candidates.sort((a, b) => a._distSq - b._distSq);
    const parcels = [];
    for (const item of candidates) {
      if (parcels.length >= 25) break;
      const tooClose = parcels.some(
        (existing) =>
          Math.abs(existing.lat - item.lat) < 0.0014 && Math.abs(existing.lng - item.lng) < 0.0014
      );
      if (tooClose) continue;
      const { _distSq, ...clean } = item;
      parcels.push(clean);
    }

    if (parcels.length > 0) {
      cacheService.set(cacheKey, parcels, ONE_DAY);
    }
    return res.json({ parcels, source: 'openstreetmap-overpass' });
  } catch {
    return res.json({ parcels: [], source: 'openstreetmap-overpass' });
  }
});

/**
 * GET /api/wilayah/provinsi
 */
router.get('/wilayah/provinsi', async (_req, res, next) => {
  try {
    const result = await fetchMagmaEndpoint('/v2/area/provinces', {
      requiresAuth: true,
      ttlSeconds: SEVEN_DAYS,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/wilayah/kabupaten?provinsi_id=...
 */
router.get('/wilayah/kabupaten', async (req, res, next) => {
  try {
    const provinceId = String(req.query.provinsi_id || '').trim();
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(provinceId)) {
      return res.status(400).json({ error: 'Parameter provinsi_id tidak valid.' });
    }
    const result = await fetchMagmaEndpoint(`/v2/area/provinces/${provinceId}/cities`, {
      requiresAuth: true,
      ttlSeconds: SEVEN_DAYS,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/wilayah/kecamatan?kabupaten_id=...
 */
router.get('/wilayah/kecamatan', async (req, res, next) => {
  try {
    const cityId = String(req.query.kabupaten_id || '').trim();
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(cityId)) {
      return res.status(400).json({ error: 'Parameter kabupaten_id tidak valid.' });
    }
    const result = await fetchMagmaEndpoint(`/v2/area/cities/${cityId}/districts`, {
      requiresAuth: true,
      ttlSeconds: SEVEN_DAYS,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/zona?lat=&lng=
 * Proxies GET /api/public/geohazard/my-location with 4-decimal rounding & 7-day cache.
 */
router.get('/zona', async (req, res, next) => {
  try {
    const parsed = latLngSchema.safeParse({
      lat: req.query.lat,
      lng: req.query.lng,
    });
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Koordinat tidak valid.' });
    }

    const lat = parsed.data.lat.toFixed(4);
    const lng = parsed.data.lng.toFixed(4);
    const bypassCache = req.query.refresh === '1';

    const result = await fetchMagmaEndpoint(
      `/public/geohazard/my-location?lat=${lat}&lng=${lng}`,
      {
        requiresAuth: false,
        ttlSeconds: SEVEN_DAYS,
        bypassCache,
      }
    );

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

function extractReportArray(payload) {
  const raw =
    payload?.data?.data || payload?.data?.reports || (Array.isArray(payload?.data) ? payload.data : []);
  return Array.isArray(raw) ? raw : [];
}

function cleanRegionQuery(name = '') {
  return String(name || '')
    .replace(/^(Kab\.|Kabupaten|Kota|Prov\.|Provinsi|Kec\.|Kecamatan)\s+/i, '')
    .trim()
    .slice(0, 60);
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isValidIndonesiaCoord(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  return Number.isFinite(la) && Number.isFinite(ln) && la !== 0 && ln !== 0 && la >= -11.5 && la <= 6.5 && ln >= 94.5 && ln <= 141.5;
}

const PROVINCE_NAME_TO_ID = {
  aceh: '11',
  'nanggroe aceh darussalam': '11',
  'sumatera utara': '12',
  'sumatera barat': '13',
  riau: '14',
  jambi: '15',
  'sumatera selatan': '16',
  bengkulu: '17',
  lampung: '18',
  'kepulauan bangka belitung': '19',
  'bangka belitung': '19',
  'kepulauan riau': '21',
  'dki jakarta': '31',
  jakarta: '31',
  'jawa barat': '32',
  'west java': '32',
  'jawa tengah': '33',
  'central java': '33',
  'di yogyakarta': '34',
  'daerah istimewa yogyakarta': '34',
  yogyakarta: '34',
  'jawa timur': '35',
  'east java': '35',
  banten: '36',
  bali: '51',
  'nusa tenggara barat': '52',
  ntb: '52',
  'nusa tenggara timur': '53',
  ntt: '53',
  'kalimantan barat': '61',
  'kalimantan tengah': '62',
  'kalimantan selatan': '63',
  'kalimantan timur': '64',
  'kalimantan utara': '65',
  'sulawesi utara': '71',
  'sulawesi tengah': '72',
  'sulawesi selatan': '73',
  'sulawesi tenggara': '74',
  gorontalo: '75',
  'sulawesi barat': '76',
  maluku: '81',
  'maluku utara': '82',
  papua: '91',
  'papua barat': '92',
  'papua selatan': '93',
  'papua tengah': '94',
  'papua pegunungan': '95',
  'papua barat daya': '96',
};

function resolveProvinceId(provinceName = '') {
  const key = cleanRegionQuery(provinceName).toLowerCase();
  if (!key) return '';
  if (PROVINCE_NAME_TO_ID[key]) return PROVINCE_NAME_TO_ID[key];
  const entry = Object.entries(PROVINCE_NAME_TO_ID).find(([name]) => key.includes(name));
  return entry ? entry[1] : '';
}

function parseReportTimestampMs(rep) {
  const raw = rep?.iso_datetime || rep?.local_datetime || rep?.date || rep?.tanggal || '';
  if (!raw) return 0;
  const normalized = String(raw).includes('T') ? String(raw) : String(raw).replace(' ', 'T');
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : 0;
}

const THREE_MONTHS_MS = 92 * 24 * 3600 * 1000;

function enrichAndFilterLocalReports(
  items,
  { refLat, refLng, mustMatchTerm = '', requiredProvince = '', maxKm = 180, maxAgeMs = THREE_MONTHS_MS }
) {
  const term = mustMatchTerm.toLowerCase().trim();
  const reqProv = requiredProvince.toLowerCase().trim();
  const hasRef = isValidIndonesiaCoord(refLat, refLng);
  const cutoffMs = Date.now() - maxAgeMs;

  const enriched = items
    .map((rep) => {
      const rLat = Number(rep?.latitude);
      const rLng = Number(rep?.longitude);
      const distKm =
        hasRef && isValidIndonesiaCoord(rLat, rLng)
          ? Math.round(haversineKm(refLat, refLng, rLat, rLng))
          : null;
      const tsMs = parseReportTimestampMs(rep);
      return {
        ...rep,
        ...(distKm != null ? { distance_km: distKm } : {}),
        _tsMs: tsMs,
      };
    })
    .filter((rep) => {
      // Strictly keep only reports from the last 3 months
      if (!rep._tsMs || rep._tsMs < cutoffMs) {
        return false;
      }
      // Strictly reject reports explicitly belonging to a DIFFERENT province
      if (reqProv && rep.provinsi) {
        const repProv = String(rep.provinsi).toLowerCase();
        if (!repProv.includes(reqProv)) return false;
      }
      // If report has valid coordinates and is farther than maxKm from the selected farm, exclude it
      if (rep.distance_km != null && rep.distance_km > maxKm) {
        return false;
      }
      // If a geographic term is required, confirm text mentions the region
      if (term) {
        const hay = `${rep.judul || ''} ${rep.title || ''} ${rep.kabupaten_kota || ''} ${rep.provinsi || ''} ${rep.kecamatan || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

  // Sort newest first at the top (distance as secondary tie-breaker)
  enriched.sort((a, b) => {
    if (b._tsMs !== a._tsMs) return b._tsMs - a._tsMs;
    return (a.distance_km ?? 99999) - (b.distance_km ?? 99999);
  });

  return enriched.map(({ _tsMs, ...clean }) => clean);
}

/**
 * GET /api/laporan?province_id=&city_id=&province_name=&city_name=&lat=&lng=&page=&refresh=1
 * Proxies official MAGMA PVMBG ground-movement (Gerakan Tanah) reports strictly
 * scoped to the selected farm's Kabupaten/Kota or nearby surrounding Province
 * (never mixes unrelated disasters from another province/island).
 */
router.get('/laporan', async (req, res, next) => {
  try {
    const rawProvinceId = String(req.query.province_id || '').trim();
    const rawCityId = String(req.query.city_id || '').trim();
    const provinceName = String(req.query.province_name || '').trim().slice(0, 80);
    const cityName = String(req.query.city_name || '').trim().slice(0, 80);
    const search = String(req.query.search || '').trim().slice(0, 80);
    const refLat = req.query.lat != null ? Number(req.query.lat) : NaN;
    const refLng = req.query.lng != null ? Number(req.query.lng) : NaN;
    const page = Math.max(1, Math.min(20, Number(req.query.page || 1) || 1));
    const bypassCache = req.query.refresh === '1' || req.query.refresh === 'true';

    const cleanCity = cleanRegionQuery(cityName);
    const cleanProv = cleanRegionQuery(provinceName);

    // Derive authoritative BPS province ID from province_name so stale client IDs never leak another province
    const derivedProvId = resolveProvinceId(provinceName);
    const validProvId = derivedProvId
      ? derivedProvId
      : rawProvinceId && /^[A-Za-z0-9_-]{1,32}$/.test(rawProvinceId)
        ? rawProvinceId
        : '';
    // Only trust city_id if its 2-digit prefix matches the resolved province_id
    const validCityId =
      rawCityId &&
      /^[A-Za-z0-9_-]{1,32}$/.test(rawCityId) &&
      (!validProvId || rawCityId.startsWith(validProvId))
        ? rawCityId
        : '';

    const hasRegionFilter = Boolean(validProvId || validCityId || cleanCity || cleanProv || search);

    const attempts = [];
    if (search) {
      attempts.push({
        endpoint: `/v2/ground-movement/filter?search=${encodeURIComponent(search)}&page=${page}`,
        scope: 'pencarian',
        scopeLabel: search,
        mustMatchTerm: '',
        requiredProvince: '',
        maxKm: 250,
      });
    } else if (hasRegionFilter) {
      // 1. Exact Kabupaten/Kota by official ID (only when consistent with province)
      if (validProvId && validCityId) {
        attempts.push({
          endpoint: `/v2/ground-movement/filter?province_id=${encodeURIComponent(validProvId)}&city_id=${encodeURIComponent(validCityId)}&page=${page}`,
          scope: 'kabupaten',
          scopeLabel: cityName || 'Kabupaten/Kota',
          mustMatchTerm: '',
          requiredProvince: cleanProv,
          maxKm: 120,
        });
      }
      // 2. Exact Kabupaten/Kota by name
      if (cleanCity) {
        attempts.push({
          endpoint: `/v2/ground-movement/filter?search=${encodeURIComponent(cleanCity)}&page=${page}`,
          scope: 'kabupaten',
          scopeLabel: cityName || cleanCity,
          mustMatchTerm: cleanCity,
          requiredProvince: cleanProv,
          maxKm: 120,
        });
      }
      // 3. Nearby surrounding area in the SAME Province (closest first, max 160 km)
      if (validProvId) {
        attempts.push({
          endpoint: `/v2/ground-movement/filter?province_id=${encodeURIComponent(validProvId)}&page=${page}`,
          scope: 'sekitar',
          scopeLabel: provinceName || `Sekitar ${cityName}`,
          mustMatchTerm: '',
          requiredProvince: cleanProv,
          maxKm: 160,
        });
      } else if (cleanProv) {
        attempts.push({
          endpoint: `/v2/ground-movement/filter?search=${encodeURIComponent(cleanProv)}&page=${page}`,
          scope: 'sekitar',
          scopeLabel: provinceName || `Sekitar ${cityName}`,
          mustMatchTerm: cleanProv,
          requiredProvince: cleanProv,
          maxKm: 160,
        });
      }
    } else {
      attempts.push({
        endpoint: `/v2/ground-movement?page=${page}`,
        scope: 'indonesia',
        scopeLabel: 'Indonesia',
        mustMatchTerm: '',
        requiredProvince: '',
        maxKm: 5000,
      });
    }

    let chosen = null;
    for (const attempt of attempts) {
      try {
        const result = await fetchMagmaEndpoint(attempt.endpoint, {
          requiresAuth: true,
          ttlSeconds: ONE_HOUR,
          bypassCache,
        });
        const rawItems = extractReportArray(result);
        const filteredItems = enrichAndFilterLocalReports(rawItems, {
          refLat,
          refLng,
          mustMatchTerm: hasRegionFilter ? attempt.mustMatchTerm : '',
          requiredProvince: hasRegionFilter ? attempt.requiredProvince : '',
          maxKm: hasRegionFilter ? attempt.maxKm : 5000,
        });

        if (filteredItems.length > 0) {
          chosen = {
            ...result,
            data: { data: filteredItems },
            meta: {
              ...(result?.meta || {}),
              scope: attempt.scope,
              scope_label: attempt.scopeLabel,
            },
          };
          break;
        }
      } catch {
        // Try next local scope
      }
    }

    if (!chosen) {
      return res.json({
        data: { data: [] },
        meta: {
          sumber: 'MAGMA Indonesia, PVMBG',
          diambil_pada: new Date().toISOString(),
          scope: 'kabupaten',
          scope_label: cityName || provinceName || 'Wilayah Terpilih',
        },
      });
    }

    return res.json(chosen);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/laporan/:id
 * Proxies official PVMBG ground-movement report detail (24h cache).
 */
router.get('/laporan/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) {
      return res.status(400).json({ error: 'ID laporan tidak valid.' });
    }

    const result = await fetchMagmaEndpoint(`/v2/ground-movement/${id}`, {
      requiresAuth: true,
      ttlSeconds: ONE_DAY,
    });

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/wms
 * Strict allowlisted WMS proxy to MAGMA Indonesia (workspace `pmbgi` only).
 * Prevents SSRF / open proxy abuse (Hackathon Security Checklist).
 */
const ALLOWED_WMS_REQUESTS = new Set(['GetMap', 'GetLegendGraphic', 'GetFeatureInfo']);
const ALLOWED_WMS_PARAMS = [
  'service',
  'version',
  'request',
  'layers',
  'layer',
  'styles',
  'format',
  'transparent',
  'tiled',
  'width',
  'height',
  'srs',
  'crs',
  'bbox',
  'query_layers',
  'info_format',
  'x',
  'y',
  'i',
  'j',
];

function isAllowedLayer(layerName) {
  if (!layerName) return false;
  const clean = layerName.replace(/^pmbgi:/, '');
  if (clean === 'zkgt_indonesia') return true;
  if (/^prakiraan_202\d_(?:[1-9]|1[0-2])$/.test(clean)) return true;
  return false;
}

router.get('/wms', async (req, res, next) => {
  try {
    const queryLower = {};
    for (const [k, v] of Object.entries(req.query)) {
      queryLower[k.toLowerCase()] = String(v);
    }

    const wmsRequest = queryLower.request || 'GetMap';
    if (!ALLOWED_WMS_REQUESTS.has(wmsRequest)) {
      return res.status(400).json({ error: 'Parameter WMS request tidak diizinkan.' });
    }

    const targetLayer = queryLower.layers || queryLower.layer || '';
    if (!isAllowedLayer(targetLayer)) {
      return res.status(400).json({ error: 'Layer WMS tidak masuk daftar putih.' });
    }

    const upstreamParams = new URLSearchParams();
    for (const key of ALLOWED_WMS_PARAMS) {
      if (queryLower[key] !== undefined) {
        if ((key === 'layers' || key === 'layer') && !queryLower[key].includes(':')) {
          upstreamParams.set(key, `pmbgi:${queryLower[key]}`);
        } else {
          upstreamParams.set(key, queryLower[key]);
        }
      }
    }
    if (wmsRequest === 'GetMap') {
      upstreamParams.set('version', '1.1.1');
      upstreamParams.set('tiled', 'true');
    }

    const upstreamUrl = `${MAGMA_API_BASE}/public/geohazard/map-layer/wms?${upstreamParams.toString()}`;
    const upstreamRes = await fetch(upstreamUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'TaniLereng-Hackathon2026/1.0',
      },
    });

    if (!upstreamRes.ok) {
      return res.status(upstreamRes.status).json({ error: 'Gagal memuat layer WMS MAGMA.' });
    }

    const contentType = upstreamRes.headers.get('content-type') || 'image/png';
    const buffer = Buffer.from(await upstreamRes.arrayBuffer());

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
});

function classifySlopeDeg(deg) {
  if (deg < 5) return { label: 'datar', level: 1 };
  if (deg < 15) return { label: 'landai', level: 2 };
  if (deg < 30) return { label: 'agak curam', level: 3 };
  return { label: 'curam', level: 4 };
}

/**
 * Computes real-life terrain slope (degrees) and elevation (meters) from
 * Open-Meteo Copernicus GLO-90 DEM using a 5-point central-difference stencil (~100m spacing).
 */
async function fetchRealTerrainSlope(latNum, lngNum) {
  const delta = 0.0009; // ~100 m
  const lats = [latNum, latNum + delta, latNum - delta, latNum, latNum].map((v) => v.toFixed(5));
  const lngs = [lngNum, lngNum, lngNum, lngNum + delta, lngNum - delta].map((v) => v.toFixed(5));

  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lngs.join(',')}`,
      {
        headers: { 'User-Agent': 'TaniLereng-Hackathon2026/1.0', Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const elevs = Array.isArray(json?.elevation) ? json.elevation.map(Number) : [];
    if (elevs.length < 5 || elevs.some((v) => !Number.isFinite(v))) return null;

    const [eC, eN, eS, eE, eW] = elevs;
    const dy = 2 * delta * 111320;
    const dx = 2 * delta * 111320 * Math.cos((latNum * Math.PI) / 180);
    const dzDy = (eN - eS) / dy;
    const dzDx = (eE - eW) / dx;
    const slopeRad = Math.atan(Math.sqrt(dzDx * dzDx + dzDy * dzDy));
    const slopeDeg = Number(((slopeRad * 180) / Math.PI).toFixed(1));
    const slopeInfo = classifySlopeDeg(slopeDeg);

    return {
      elevationM: Math.round(eC),
      slopeDeg,
      slopeClass: slopeInfo.label,
      slopeLevel: slopeInfo.level,
    };
  } catch {
    return null;
  }
}

/**
 * GET /api/cuaca?lat=&lng=
 * Open-source Open-Meteo rainfall, 3-day precipitation forecast, live volumetric
 * soil moisture (0-27 cm), and real Copernicus GLO-90 DEM slope & elevation proxy (CC BY 4.0).
 * Server-side cached (30 min TTL) & strictly separated from official MAGMA PVMBG status.
 */
router.get('/cuaca', async (req, res, next) => {
  try {
    const parsed = latLngSchema.safeParse({
      lat: req.query.lat,
      lng: req.query.lng,
    });
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Koordinat tidak valid.' });
    }

    const latNum = parsed.data.lat;
    const lngNum = parsed.data.lng;
    const lat = latNum.toFixed(4);
    const lng = lngNum.toFixed(4);
    const cacheKey = `weather:v2:${lat},${lng}`;

    const bypassCache = req.query.refresh === '1';
    const cached = cacheService.get(cacheKey);
    const cachedAgeMs = cached ? Date.now() - new Date(cached.fetchedAt).getTime() : Infinity;
    if (cached && (!bypassCache || cachedAgeMs < 10000)) {
      return res.json({
        data: cached.data,
        meta: {
          sumber: 'Open-Meteo & Copernicus DEM (CC BY 4.0)',
          diambil_pada: cached.fetchedAt,
          kedaluwarsa: false,
          cached: true,
        },
      });
    }

    const params = new URLSearchParams({
      latitude: lat,
      longitude: lng,
      current: 'rain,precipitation',
      hourly: 'precipitation,soil_moisture_0_to_1cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm,soil_temperature_0cm',
      daily: 'precipitation_sum,precipitation_probability_max',
      past_days: '1',
      forecast_days: '3',
      timezone: 'Asia/Jakarta',
    });

    const [forecastRes, terrainSlope] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
        headers: {
          'User-Agent': 'TaniLereng-Hackathon2026/1.0',
          Accept: 'application/json',
        },
      }),
      fetchRealTerrainSlope(latNum, lngNum),
    ]);

    if (!forecastRes.ok) {
      return res.status(forecastRes.status).json({ error: 'Gagal memuat data curah hujan.' });
    }

    const raw = await forecastRes.json();

    // Compute exact last 24h precipitation sum & latest live soil moisture from hourly data
    const hourlyTimes = raw?.hourly?.time || [];
    const hourlyPrecip = raw?.hourly?.precipitation || [];
    const soil01 = raw?.hourly?.soil_moisture_0_to_1cm || [];
    const soil39 = raw?.hourly?.soil_moisture_3_to_9cm || [];
    const soil927 = raw?.hourly?.soil_moisture_9_to_27cm || [];
    const soilTemp0 = raw?.hourly?.soil_temperature_0cm || [];

    const nowMs = Date.now();
    let last24hMm = 0;
    let latestIdx = -1;
    for (let i = 0; i < hourlyTimes.length; i++) {
      const tMs = new Date(`${hourlyTimes[i]}+07:00`).getTime();
      if (tMs <= nowMs) {
        latestIdx = i;
        if (tMs >= nowMs - 24 * 3600 * 1000) {
          last24hMm += Number(hourlyPrecip[i] || 0);
        }
      }
    }

    let soilMoisturePct = null;
    let soilMoistureDeepPct = null;
    let soilTempC = null;
    if (latestIdx >= 0) {
      const sSurf = [soil01[latestIdx], soil39[latestIdx]]
        .map(Number)
        .filter((v) => Number.isFinite(v));
      const sDeep = Number(soil927[latestIdx]);
      if (sSurf.length > 0) {
        soilMoisturePct = Math.round((sSurf.reduce((a, b) => a + b, 0) / sSurf.length) * 100);
      }
      if (Number.isFinite(sDeep)) {
        soilMoistureDeepPct = Math.round(sDeep * 100);
      }
      const st = Number(soilTemp0[latestIdx]);
      if (Number.isFinite(st)) {
        soilTempC = Number(st.toFixed(1));
      }
    }

    const dailyDates = raw?.daily?.time || [];
    const dailySums = raw?.daily?.precipitation_sum || [];
    const dailyProbs = raw?.daily?.precipitation_probability_max || [];

    // Skip index 0 (yesterday from past_days=1) to get today + next 2 days
    const daily = dailyDates.slice(1, 4).map((date, idx) => ({
      date,
      precipitationMm: Number((dailySums[idx + 1] ?? 0).toFixed(1)),
      probabilityPct: Number(dailyProbs[idx + 1] ?? 0),
    }));

    const payload = {
      currentRainMm: Number((raw?.current?.rain ?? raw?.current?.precipitation ?? 0).toFixed(1)),
      last24hMm: Number(last24hMm.toFixed(1)),
      todayMm: daily[0]?.precipitationMm ?? 0,
      todayProbPct: daily[0]?.probabilityPct ?? 0,
      heavyRainTrigger: last24hMm >= 20 || (daily[0]?.precipitationMm ?? 0) >= 20,
      daily,
      terrain: {
        elevationM: terrainSlope?.elevationM ?? (Number.isFinite(Number(raw?.elevation)) ? Math.round(Number(raw.elevation)) : null),
        slopeDeg: terrainSlope?.slopeDeg ?? null,
        slopeClass: terrainSlope?.slopeClass ?? null,
        slopeLevel: terrainSlope?.slopeLevel ?? null,
        soilMoisturePct,
        soilMoistureDeepPct,
        soilTempC,
      },
    };

    const stored = cacheService.set(cacheKey, payload, 1800); // 30-min cache

    return res.json({
      data: stored.data,
      meta: {
        sumber: 'Open-Meteo & Copernicus DEM (CC BY 4.0)',
        diambil_pada: stored.fetchedAt,
        kedaluwarsa: false,
        cached: false,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
