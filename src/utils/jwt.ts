/** Minimal JWT helpers — no external dependency */

import { API_BASE_URL } from "../config";

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      Array.from(atob(padded))
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** true if token is missing, invalid/undecodable, or past exp (with 30s skew) */
export function isAccessTokenExpired(token: string | null | undefined): boolean {
  if (!token) return true;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return true;
  }
  const now = Math.floor(Date.now() / 1000);
  return payload.exp <= now + 30;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key) || sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function getAccessTokenFromStorage(): string | null {
  return (
    readStorage("access") ||
    readStorage("fitopia_auth_token") ||
    readStorage("fitopia_access_token") ||
    null
  );
}

export function getRefreshTokenFromStorage(): string | null {
  return readStorage("refresh") || readStorage("fitopia_refresh_token") || null;
}

export function getRememberMeFromStorage(): boolean {
  try {
    if (localStorage.getItem("fitopia_remember_me") === "1") return true;
    if (localStorage.getItem("access") || localStorage.getItem("fitopia_auth_token")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function persistAuthTokens(
  access: string,
  refresh: string,
  rememberMe: boolean,
  displayName?: string,
  userData?: unknown,
): void {
  const store = rememberMe ? localStorage : sessionStorage;
  const other = rememberMe ? sessionStorage : localStorage;

  const keys = [
    "access",
    "fitopia_auth_token",
    "fitopia_access_token",
    "refresh",
    "fitopia_refresh_token",
    "fitopia_user_name",
    "fitopia_user_data",
    "fitopia_remember_me",
  ];

  keys.forEach((k) => {
    try {
      other.removeItem(k);
    } catch {
      /* ignore */
    }
  });

  store.setItem("access", access);
  store.setItem("fitopia_auth_token", access);
  store.setItem("refresh", refresh);
  store.setItem("fitopia_refresh_token", refresh);
  store.setItem("fitopia_remember_me", rememberMe ? "1" : "0");

  if (displayName != null) {
    store.setItem("fitopia_user_name", displayName);
  }
  if (userData !== undefined) {
    store.setItem("fitopia_user_data", JSON.stringify(userData));
  }
}

export function clearAuthStorage(): void {
  const keys = [
    "access",
    "fitopia_auth_token",
    "fitopia_access_token",
    "refresh",
    "fitopia_refresh_token",
    "fitopia_user_name",
    "fitopia_user_data",
    "fitopia_token_expiry",
    "fitopia_remember_me",
  ];
  keys.forEach((k) => {
    try {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  });
}

const REFRESH_PATHS = [
  "/accounts/token/refresh/",
  "/token/refresh/",
  "/auth/token/refresh/",
];

async function doRefresh(refreshToken: string): Promise<string | null> {
  for (const path of REFRESH_PATHS) {
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
      });
      // Invalid/expired refresh token: other paths cannot succeed either.
      if (res.status === 400 || res.status === 401) return null;
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.access) {
        const remember = getRememberMeFromStorage();
        const store = remember ? localStorage : sessionStorage;
        store.setItem("access", data.access);
        store.setItem("fitopia_auth_token", data.access);
        if (data.refresh) {
          store.setItem("refresh", data.refresh);
          store.setItem("fitopia_refresh_token", data.refresh);
        }
        return data.access as string;
      }
    } catch {
      /* next */
    }
  }
  return null;
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Refresh the access token. Concurrent callers (interceptors, ProtectedRoute,
 * AuthContext) share one in-flight request so a rotated refresh token is never
 * spent twice.
 */
export function tryRefreshAccessToken(refreshToken: string): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = doRefresh(refreshToken).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export const AUTH_EXPIRED_EVENT = "fitopia:auth-expired";

export function emitAuthExpired(): void {
  clearAuthStorage();
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
}

/**
 * Returns a non-expired access token (refreshing if needed), or null after
 * emitting the auth-expired event. Use before any authenticated request that
 * does not go through apiClient.
 */
export async function getFreshAccessToken(): Promise<string | null> {
  const token = getAccessTokenFromStorage();
  if (token && !isAccessTokenExpired(token)) return token;

  const refresh = getRefreshTokenFromStorage();
  if (!refresh) {
    emitAuthExpired();
    return null;
  }
  const fresh = await tryRefreshAccessToken(refresh);
  if (!fresh) emitAuthExpired();
  return fresh;
}
