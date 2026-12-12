import { env, isMagmaConfigured } from '../config/env.js';
import { getSupabaseClient } from '../config/supabase.js';
import { cacheService } from './cacheService.js';

/**
 * MAGMA Indonesia OPEN API v2 (Public) — Server-Side Client
 *
 * Strictly enforces MAGMA API Hackathon 2026 & TaniLereng-Spesifikasi.md:
 * 1. All MAGMA calls run ONLY on backend (never browser).
 * 2. Login endpoint: POST /api/login/stakeholder (max 1 successful login/hr).
 *    Token is persisted in Supabase `magma_cache` + memory so serverless cold
 *    starts NEVER burn the login rate limit.
 * 3. Mandatory caching (in-memory + Supabase persistent cache) with `diambil_pada`
 *    timestamp and `kedaluwarsa` flag.
 * 4. Official status/zone/report data is returned verbatim — NEVER altered or scored.
 */

export const MAGMA_ORIGIN = 'https://vsi.esdm.go.id';
export const MAGMA_API_BASE = env.magmaApiBaseUrl.replace(/\/$/, '');

export const MAGMA_ATTRIBUTION = {
  sumber: 'MAGMA Indonesia, PVMBG',
  source: 'MAGMA Indonesia, PVMBG',
  disclaimer:
    'Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG. Untuk informasi resmi, kunjungi https://magma.esdm.go.id.',
};

const TOKEN_CACHE_KEY = 'magma:bearer_token';
const ONE_HOUR_MS = 60 * 60 * 1000;

let memoryBearerToken = env.magmaBearerToken || null;
let lastLoginAttemptAt = 0;

/**
 * Read from persistent Supabase magma_cache table.
 */
async function readPersistentCache(cacheKey) {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('magma_cache')
      .select('payload, fetched_at, ttl_seconds')
      .eq('cache_key', cacheKey)
      .maybeSingle();

    if (error || !data) return null;

    const fetchedMs = new Date(data.fetched_at).getTime();
    const isExpired = Date.now() > fetchedMs + data.ttl_seconds * 1000;

    return {
      data: data.payload,
      fetchedAt: data.fetched_at,
      ttlSeconds: data.ttl_seconds,
      isExpired,
    };
  } catch {
    return null;
  }
}

/**
 * Write to persistent Supabase magma_cache table.
 */
async function writePersistentCache(cacheKey, payload, ttlSeconds) {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  try {
    await supabase.from('magma_cache').upsert(
      {
        cache_key: cacheKey,
        payload,
        fetched_at: new Date().toISOString(),
        ttl_seconds: ttlSeconds,
      },
      { onConflict: 'cache_key' }
    );
  } catch {
    // Non-fatal: in-memory cache still works
  }
}

/**
 * Obtains or reuses the MAGMA Bearer Token via POST /api/login/stakeholder.
 * Guards login to at most 1 attempt per hour per credential.
 */
export async function getMagmaToken({ forceRefresh = false } = {}) {
  if (!forceRefresh && memoryBearerToken) {
    return memoryBearerToken;
  }

  // Check persistent Supabase token store before attempting login
  if (!forceRefresh) {
    const persisted = await readPersistentCache(TOKEN_CACHE_KEY);
    if (persisted?.data?.token) {
      memoryBearerToken = persisted.data.token;
      return memoryBearerToken;
    }
  }

  if (!env.magmaAppId || !env.magmaSecretKey) {
    throw new Error('Kredensial API MAGMA belum dikonfigurasi pada server.');
  }

  const now = Date.now();
  if (now - lastLoginAttemptAt < ONE_HOUR_MS) {
    throw new Error(
      'Penjaga batas login MAGMA aktif (maksimal 1 permintaan login per jam). Gunakan token tersimpan.'
    );
  }

  lastLoginAttemptAt = now;

  const loginParams = new URLSearchParams({
    app_id: env.magmaAppId,
    secret_key: env.magmaSecretKey,
  });

  const response = await fetch(`${MAGMA_API_BASE}/login/stakeholder?${loginParams.toString()}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Autentikasi MAGMA gagal (HTTP ${response.status})`);
  }

  const payload = await response.json();
  const token =
    payload?.token ||
    payload?.access_token ||
    payload?.data?.token ||
    payload?.data?.access_token;

  if (!token) {
    throw new Error('Respons login MAGMA tidak menyertakan bearer token.');
  }

  memoryBearerToken = token;
  // Store token persistently for 7 days (valid until competition end)
  await writePersistentCache(TOKEN_CACHE_KEY, { token }, 7 * 24 * 3600);
  return memoryBearerToken;
}

/**
 * Fetches an official MAGMA API endpoint with dual-layer caching (memory + Supabase).
 * If MAGMA API returns 429 or fails temporarily, returns stale cache clearly marked
 * with `kedaluwarsa: true` (compliant with Hackathon Section 8.4).
 */
export async function fetchMagmaEndpoint(
  endpointPath,
  { requiresAuth = true, ttlSeconds = 3600, bypassCache = false } = {}
) {
  const normalizedPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const cacheKey = `magma:${normalizedPath}`;

  // 1. Check fast in-memory cache (respects explicit refresh if cache is >10s old)
  const memCached = cacheService.get(cacheKey);
  const memAgeMs = memCached ? Date.now() - new Date(memCached.fetchedAt).getTime() : Infinity;
  if (memCached && (!bypassCache || memAgeMs < 10000)) {
    return {
      data: memCached.data,
      meta: {
        ...MAGMA_ATTRIBUTION,
        diambil_pada: memCached.fetchedAt,
        fetchedAt: memCached.fetchedAt,
        kedaluwarsa: false,
        cached: true,
        ttl_seconds: memCached.ttlSeconds,
      },
    };
  }

  // 2. Check persistent Supabase cache (skip when user explicitly requested real-time refresh)
  const dbCached = await readPersistentCache(cacheKey);
  if (!bypassCache && dbCached && !dbCached.isExpired) {
    cacheService.set(cacheKey, dbCached.data, dbCached.ttlSeconds);
    return {
      data: dbCached.data,
      meta: {
        ...MAGMA_ATTRIBUTION,
        diambil_pada: dbCached.fetchedAt,
        fetchedAt: dbCached.fetchedAt,
        kedaluwarsa: false,
        cached: true,
        ttl_seconds: dbCached.ttlSeconds,
      },
    };
  }

  // 3. Fetch fresh from official MAGMA API
  if (requiresAuth && !isMagmaConfigured()) {
    throw new Error('API MAGMA belum dikonfigurasi pada server.');
  }

  const headers = {
    Accept: 'application/json',
    'User-Agent': 'TaniLereng-Hackathon2026/1.0',
  };

  if (requiresAuth) {
    const token = await getMagmaToken();
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${MAGMA_API_BASE}${normalizedPath}`;

  try {
    let response = await fetch(url, { method: 'GET', headers });

    // If 401 on authenticated route, try refreshing token once (guarded by 1/hr limit)
    if (response.status === 401 && requiresAuth) {
      const freshToken = await getMagmaToken({ forceRefresh: true });
      headers.Authorization = `Bearer ${freshToken}`;
      response = await fetch(url, { method: 'GET', headers });
    }

    if (!response.ok) {
      // Serve stale cache if available on 429 or upstream outage
      if (dbCached) {
        return {
          data: dbCached.data,
          meta: {
            ...MAGMA_ATTRIBUTION,
            diambil_pada: dbCached.fetchedAt,
            fetchedAt: dbCached.fetchedAt,
            kedaluwarsa: true,
            cached: true,
            ttl_seconds: dbCached.ttlSeconds,
            note: 'Menampilkan data tersimpan (Data lama) karena layanan MAGMA sedang sibuk.',
          },
        };
      }
      throw new Error(`Permintaan ke MAGMA API gagal (HTTP ${response.status})`);
    }

    const data = await response.json();
    const stored = cacheService.set(cacheKey, data, ttlSeconds);
    await writePersistentCache(cacheKey, data, ttlSeconds);

    return {
      data: stored.data,
      meta: {
        ...MAGMA_ATTRIBUTION,
        diambil_pada: stored.fetchedAt,
        fetchedAt: stored.fetchedAt,
        kedaluwarsa: false,
        cached: false,
        ttl_seconds: stored.ttlSeconds,
      },
    };
  } catch (err) {
    if (dbCached) {
      return {
        data: dbCached.data,
        meta: {
          ...MAGMA_ATTRIBUTION,
          diambil_pada: dbCached.fetchedAt,
          fetchedAt: dbCached.fetchedAt,
          kedaluwarsa: true,
          cached: true,
          ttl_seconds: dbCached.ttlSeconds,
          note: 'Menampilkan data tersimpan (Data lama).',
        },
      };
    }
    throw err;
  }
}
