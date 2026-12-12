/**
 * Frontend API client.
 * IMPORTANT (MAGMA API Hackathon Security Rule):
 * All requests MUST go through our own backend (/api/*).
 * Never store MAGMA credentials or call MAGMA API directly from the browser.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Permintaan gagal (status ${response.status})`);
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
