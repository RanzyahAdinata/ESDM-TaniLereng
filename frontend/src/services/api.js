/**
 * Frontend API client.
 * IMPORTANT (MAGMA API Hackathon Security Rule):
 * All requests MUST go through our own backend (/api/*).
 * Never store MAGMA credentials or call MAGMA API directly from the browser.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const { headers: customHeaders = {}, ...restOptions } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...restOptions,
    headers: {
      Accept: 'application/json',
      ...(restOptions.body ? { 'Content-Type': 'application/json' } : {}),
      ...customHeaders,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.error || `Permintaan gagal (status ${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}

export function apiGet(path, options = {}) {
  return request(path, { method: 'GET', ...options });
}

export function apiPost(path, body, options = {}) {
  return request(path, {
    method: 'POST',
    body: JSON.stringify(body),
    ...options,
  });
}

export function fetchHealthStatus() {
  return apiGet('/health');
}

export function registerAccount(payload) {
  return apiPost('/auth/register', payload);
}

export function loginAccount(payload) {
  return apiPost('/auth/login', payload);
}

export function fetchCurrentUser(token) {
  return apiGet('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function updateUserProfile(token, payload) {
  return request('/auth/profile', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
}

export function updateUserPassword(token, payload) {
  return request('/auth/password', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
}

// --- MAGMA Indonesia Official Data (via Backend Proxy) ---

export function fetchMagmaZone(lat, lng, { refresh = false } = {}) {
  const qs = `lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}${refresh ? '&refresh=1' : ''}`;
  return apiGet(`/zona?${qs}`);
}

export function fetchMagmaReports({
  provinceId = '',
  cityId = '',
  provinceName = '',
  cityName = '',
  lat = null,
  lng = null,
  page = 1,
  refresh = false,
} = {}) {
  const params = new URLSearchParams();
  if (provinceId) params.set('province_id', provinceId);
  if (cityId) params.set('city_id', cityId);
  if (provinceName) params.set('province_name', provinceName);
  if (cityName) params.set('city_name', cityName);
  if (lat != null && Number.isFinite(Number(lat))) params.set('lat', String(lat));
  if (lng != null && Number.isFinite(Number(lng))) params.set('lng', String(lng));
  if (page > 1) params.set('page', String(page));
  if (refresh) params.set('refresh', '1');
  const qs = params.toString();
  return apiGet(`/laporan${qs ? `?${qs}` : ''}`);
}

export function fetchMagmaReportDetail(id) {
  return apiGet(`/laporan/${encodeURIComponent(id)}`);
}

export function searchIndonesiaLocations(query = '') {
  return apiGet(`/lokasi/cari?q=${encodeURIComponent(query)}`);
}

export function reverseGeocodeLocation(lat, lng) {
  return apiGet(`/lokasi/balik?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
}

export function fetchNearbyFarmlands(lat, lng) {
  return apiGet(`/lokasi/lahan?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
}

export function fetchRainfallForecast(lat, lng, { refresh = false } = {}) {
  const qs = `lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}${refresh ? '&refresh=1' : ''}`;
  return apiGet(`/cuaca?${qs}`);
}

// --- Authenticated Workspace Sync (Supabase via Backend) ---

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function fetchWorkspace(token) {
  return apiGet('/workspace', { headers: authHeaders(token) });
}

export function syncFarmCard(token, payload) {
  return request('/workspace/farm-card', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function syncBlock(token, payload) {
  return apiPost('/workspace/blocks', payload, { headers: authHeaders(token) });
}

export function removeRemoteBlock(token, id) {
  return request(`/workspace/blocks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export function replaceRemoteBlocks(token, blocks, { clearActivity = false } = {}) {
  return request('/workspace/blocks/replace', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ blocks, clearActivity }),
  });
}

export function clearRemoteBlocks(token) {
  return request('/workspace/blocks', {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export function syncCheck(token, payload) {
  return apiPost('/workspace/checks', payload, { headers: authHeaders(token) });
}

export function syncNote(token, payload) {
  return apiPost('/workspace/notes', payload, { headers: authHeaders(token) });
}

export function removeRemoteNote(token, id) {
  return request(`/workspace/notes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

// --- Admin User Management (Strictly protected by requireAuth + requireAdmin) ---

export function fetchAdminUsers(token, { q = '', role = '' } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (role && role !== 'all') params.set('role', role);
  const qs = params.toString();
  return apiGet(`/admin/users${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(token),
  });
}

export function createAdminUser(token, payload) {
  return apiPost('/admin/users', payload, {
    headers: authHeaders(token),
  });
}

export function updateAdminUser(token, id, payload) {
  return request(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function deleteAdminUser(token, id) {
  return request(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
}

export function fetchAdminNotes(token, { userId = '', q = '', tag = '' } = {}) {
  const params = new URLSearchParams();
  if (userId && userId !== 'all') params.set('userId', userId);
  if (q) params.set('q', q);
  if (tag && tag !== 'all') params.set('tag', tag);
  const qs = params.toString();
  return apiGet(`/admin/notes${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(token),
  });
}
