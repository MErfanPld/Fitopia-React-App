/**
 * Neshan deep links. Templates are taken from Neshan's official MCP server source
 * (github.com/NeshanMaps/Neshan-MCP → src/neshan_mcp/utils/deeplinks.py):
 *   point   : https://nshn.ir/?lat=<lat>&lng=<lng>
 *   routing : https://nshn.ir?origin=<lat>,<lng>&destination=<lat>,<lng>&vehicle=d   (d = car, m = motorcycle)
 * The https link opens the Neshan app when installed, otherwise the Neshan web app. Not verified on a device here.
 * No coordinates are ever invented: invalid/missing values yield null.
 */

export interface Coord { lat: number; lng: number }

export function validCoord(lat: unknown, lng: unknown): Coord | null {
  const a = typeof lat === "string" ? Number(lat) : lat;
  const b = typeof lng === "string" ? Number(lng) : lng;
  if (typeof a !== "number" || typeof b !== "number" || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (a < -90 || a > 90 || b < -180 || b > 180) return null;
  if (a === 0 && b === 0) return null;
  return { lat: a, lng: b };
}

const fmt = (n: number) => String(Number(n.toFixed(6)));

export function neshanPointUrl(dest: Coord): string {
  return `https://nshn.ir/?lat=${fmt(dest.lat)}&lng=${fmt(dest.lng)}`;
}

/** origin is required by Neshan's routing link; without a real user position fall back to the point link. */
export function neshanRouteUrl(dest: Coord, origin: Coord | null, vehicle: "car" | "motorcycle" = "car"): string {
  if (!origin) return neshanPointUrl(dest);
  const v = vehicle === "motorcycle" ? "m" : "d";
  return `https://nshn.ir?origin=${fmt(origin.lat)},${fmt(origin.lng)}&destination=${fmt(dest.lat)},${fmt(dest.lng)}&vehicle=${v}`;
}

/** Web-map fallback when the Neshan link cannot be used. */
export function googleMapsDirectionsUrl(dest: Coord, origin: Coord | null = null): string {
  const o = origin ? `&origin=${fmt(origin.lat)},${fmt(origin.lng)}` : "";
  return `https://www.google.com/maps/dir/?api=1${o}&destination=${fmt(dest.lat)},${fmt(dest.lng)}&travelmode=driving`;
}

export function googleMapsPointUrl(dest: Coord): string {
  return `https://www.google.com/maps/search/?api=1&query=${fmt(dest.lat)},${fmt(dest.lng)}`;
}
