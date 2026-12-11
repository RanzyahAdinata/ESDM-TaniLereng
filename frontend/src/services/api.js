/**
 * Frontend API client.
 * IMPORTANT (MAGMA API Hackathon Security Rule):
 * All requests MUST go through our own backend (/api/*).
 * Never store MAGMA credentials or call MAGMA API directly from the browser.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export async function apiGet(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export function fetchHealthStatus() {
  return apiGet('/health');
}
