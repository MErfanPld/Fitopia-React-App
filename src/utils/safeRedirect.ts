/** Only https gateway URLs (or same-host http for local dev) are followed — never javascript:/data:/other schemes. */
export function isSafeRedirect(url: unknown, origin: string): url is string {
  if (typeof url !== "string" || !url) return false;
  try {
    const base = new URL(origin);
    const u = new URL(url, base);
    return u.protocol === "https:" || (u.protocol === "http:" && u.hostname === base.hostname);
  } catch {
    return false;
  }
}
