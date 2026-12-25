export const PLACEHOLDER_IMAGE = '/images/demo/placeholder.svg';

/**
 * Base URL of the backend API (set at build time via VITE_API_BASE_URL).
 * Empty when the frontend proxies /api and /uploads to the backend (dev / Docker).
 */
function apiBaseUrl(): string {
  return (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
}

/**
 * Turns API image paths into browser-usable URLs.
 * Absolute URLs (CDN / Cloudinary) pass through; root-relative paths are served by
 * the frontend (demo assets under /images/demo) or proxied to the backend (/uploads/...).
 * Paths under /uploads/ are served by the backend, so they are prefixed with the API
 * base URL when the frontend is deployed separately (e.g. Vercel + Render).
 */
export function resolveImageUrl(url?: string | null): string {
  if (!url) return PLACEHOLDER_IMAGE;
  const trimmed = url.trim();
  if (!trimmed) return PLACEHOLDER_IMAGE;
  if (trimmed.startsWith('data:') || /^https?:\/\//i.test(trimmed)) return trimmed;
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (path.startsWith('/uploads/')) {
    return `${apiBaseUrl()}${path}`;
  }
  return path;
}

export function isRemoteImage(url?: string | null): boolean {
  return !!url && /^https?:\/\//i.test(url.trim());
}
