/**
 * Server-side in-memory TTL cache.
 * Required by MAGMA API Hackathon 2026 Technical & Security Rules:
 * - Section 3.4: Mandatory caching; no polling under 3 seconds.
 * - Section 8.4: Cached data must include last-updated timestamp and
 *   must NOT be presented as current data once expired.
 */

const store = new Map();

export const cacheService = {
  /**
   * Store data with a TTL in seconds.
   */
  set(key, data, ttlSeconds = 300) {
    const now = Date.now();
    const safeTtl = Math.max(10, ttlSeconds); // Never below 10s
    const entry = {
      data,
      fetchedAt: new Date(now).toISOString(),
      expiresAt: now + safeTtl * 1000,
      ttlSeconds: safeTtl,
    };
    store.set(key, entry);
    return entry;
  },

  /**
   * Retrieve fresh cached data. Returns null if missing or expired.
   */
  get(key) {
    const entry = store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      store.delete(key);
      return null;
    }

    return {
      ...entry,
      isCached: true,
      isExpired: false,
    };
  },

  /**
   * Clear a specific key or all keys.
   */
  clear(key) {
    if (key) {
      store.delete(key);
    } else {
      store.clear();
    }
  },
};
