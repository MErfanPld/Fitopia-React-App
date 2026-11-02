/**
 * Return-to-origin after authentication.
 * The destination is kept in sessionStorage (survives the hard redirect to /welcome on session expiry)
 * and only same-origin app paths are accepted (no open redirect).
 */

const KEY = "fitopia_return_to";
const AUTH_PATHS = ["/welcome", "/login", "/register", "/forgot-password", "/offline"];

export function isSafeReturnPath(p: unknown): p is string {
  if (typeof p !== "string") return false;
  if (!p.startsWith("/") || p.startsWith("//") || p.includes("://") || p.includes("\\")) return false;
  const path = p.split(/[?#]/)[0];
  return !AUTH_PATHS.some((a) => path === a || path.startsWith(`${a}/`));
}

export function rememberReturnTo(path: string): void {
  if (!isSafeReturnPath(path)) return;
  try {
    sessionStorage.setItem(KEY, path);
  } catch {
    /* storage unavailable */
  }
}

/** Read and clear the remembered destination (null when none / unsafe). */
export function consumeReturnTo(): string | null {
  try {
    const v = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return isSafeReturnPath(v) ? v : null;
  } catch {
    return null;
  }
}
