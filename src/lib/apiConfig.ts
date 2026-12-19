function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

/**
 * Builds an API URL using VITE_API_BASE_URL when deployed separately
 * (e.g. Firebase Hosting + Cloudflare Worker), or falls back to relative
 * `/api/...` routes when served by the local/preview Express server.
 */
export function buildApiUrl(path: `/api/${string}`): string {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}
