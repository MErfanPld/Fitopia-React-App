/**
 * Embedded mode: a page rendered inside the map's bottom-sheet iframe (`?embed=1`).
 * Embedded pages hide global chrome (bottom nav, PWA prompts, back button).
 */
export function isEmbedded(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("embed") === "1";
  } catch {
    return false;
  }
}
