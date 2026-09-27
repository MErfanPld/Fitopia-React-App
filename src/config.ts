/**
 * Central runtime config for production / Docker / local.
 *
 * VITE_API_BASE_URL is baked at build time (Vite).
 * - Docker + nginx: prefer "/api" (same-origin proxy in nginx.conf)
 * - Direct / Vercel: full URL e.g. https://fitopiaapi.pythonanywhere.com/api
 */

const DEFAULT_DEV_API = "https://fitopiaapi.pythonanywhere.com/api";

function normalizeBase(url: string): string {
  return url.replace(/\/+$/, "");
}

/** API root including /api — e.g. https://host/api or /api */
export const API_BASE_URL = normalizeBase(
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
    (import.meta.env.PROD ? "/api" : DEFAULT_DEV_API),
);

/** Origin without /api — for media/static paths from backend */
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "") || "";

export function apiUrl(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${p}`;
}
