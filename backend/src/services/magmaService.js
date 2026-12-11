import { env, isMagmaConfigured } from '../config/env.js';
import { cacheService } from './cacheService.js';

/**
 * MAGMA Indonesia API (PVMBG) Server-Side Client
 *
 * Strictly enforces MAGMA API Hackathon 2026 rules:
 * 1. All MAGMA API calls run ONLY on the backend (never exposed to browser).
 * 2. Bearer token is reused; login is guarded to max 1 request per hour.
 * 3. Responses are cached with timestamps; raw official status/activity
 *    values are NEVER altered or reinterpreted.
 * 4. Every response includes mandatory PVMBG attribution & disclaimer metadata.
 */

export const MAGMA_ATTRIBUTION = {
  source: 'MAGMA Indonesia, PVMBG',
  disclaimer:
    'Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG. Untuk informasi resmi, kunjungi https://magma.esdm.go.id.',
};

let cachedBearerToken = env.magmaBearerToken || null;
let lastLoginAttemptAt = 0;
const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Obtains or reuses the MAGMA Bearer Token.
 * Guards login endpoint to at most 1 call per hour per credential.
 * Note: Update the login path/payload to match the official Postman docs
 * (https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW) once endpoints are wired.
 */
export async function getMagmaToken({ loginEndpoint = '/v1/auth/login' } = {}) {
  if (cachedBearerToken) {
    return cachedBearerToken;
  }

  if (!env.magmaAppId || !env.magmaSecretKey) {
    throw new Error('MAGMA API credentials are not configured on the server.');
  }

  const now = Date.now();
  if (now - lastLoginAttemptAt < ONE_HOUR_MS) {
    throw new Error(
      'MAGMA login rate-limit guard active (max 1 login request per hour). Set MAGMA_BEARER_TOKEN in environment variables to reuse an existing token.'
    );
  }

  lastLoginAttemptAt = now;

  const url = `${env.magmaApiBaseUrl.replace(/\/$/, '')}${loginEndpoint}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      app_id: env.magmaAppId,
      secret_key: env.magmaSecretKey,
    }),
  });

  if (!response.ok) {
    throw new Error(`MAGMA authentication failed with status ${response.status}`);
  }

  const payload = await response.json();
  const token = payload?.token || payload?.access_token || payload?.data?.token;

  if (!token) {
    throw new Error('MAGMA authentication response did not include a bearer token.');
  }

  cachedBearerToken = token;
  return cachedBearerToken;
}

/**
 * Fetches an official MAGMA API endpoint with mandatory server-side caching
 * and attribution metadata.
 */
export async function fetchMagmaEndpoint(endpointPath, { ttlSeconds = env.magmaCacheTtlSeconds } = {}) {
  if (!isMagmaConfigured()) {
    throw new Error('MAGMA API is not configured.');
  }

  const cacheKey = `magma:${endpointPath}`;
  const cached = cacheService.get(cacheKey);

  if (cached) {
    return {
      data: cached.data,
      meta: {
        ...MAGMA_ATTRIBUTION,
        fetchedAt: cached.fetchedAt,
        cached: true,
        ttlSeconds: cached.ttlSeconds,
      },
    };
  }

  const token = await getMagmaToken();
  const url = `${env.magmaApiBaseUrl.replace(/\/$/, '')}/${endpointPath.replace(/^\//, '')}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`MAGMA API request failed (${response.status})`);
  }

  const data = await response.json();
  const stored = cacheService.set(cacheKey, data, ttlSeconds);

  return {
    data: stored.data,
    meta: {
      ...MAGMA_ATTRIBUTION,
      fetchedAt: stored.fetchedAt,
      cached: false,
      ttlSeconds: stored.ttlSeconds,
    },
  };
}
