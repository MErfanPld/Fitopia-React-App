/**
 * Central runtime config.
 * VITE_API_BASE_URL is baked at build time (Vite).
 *
 * Examples:
 *   VITE_API_BASE_URL=/api
 *   VITE_API_BASE_URL=https://your-api.example.com/api
 *
 * Fallback when unset: "/api" (same-origin; nginx or vite proxy).
 */

function normalizeBase(url: string): string {
  return url.replace(/\/+$/, "");
}

/** API root including /api — e.g. https://host/api or /api */
export const API_BASE_URL = normalizeBase(
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || "/api",
);

/** Origin without /api — for media/static paths from backend */
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "") || "";

export function apiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${p}`;
}

/** Resolve relative media paths from API to absolute URL */
export function mediaUrl(src?: string | null): string | null {
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
    return src;
  }
  const path = src.startsWith("/") ? src : `/${src}`;
  if (API_ORIGIN) return `${API_ORIGIN}${path}`;
  return path;
}
