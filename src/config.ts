/**
 * Central runtime config.
 * VITE_* vars are baked at build time (Vite).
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

/** Neshan Maps Platform web API key (required for map tiles) */
export const NESHAN_API_KEY =
  (import.meta.env.VITE_NESHAN_API_KEY as string | undefined)?.trim() || "";

/** Neshan MapLibre style — night fits Fitopia dark UI */
export const NESHAN_MAP_STYLE =
  (import.meta.env.VITE_NESHAN_MAP_STYLE as string | undefined)?.trim() ||
  "https://static.neshan.org/sdk/maplibre/styles/neshanNight.json";
