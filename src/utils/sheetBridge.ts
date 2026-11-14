/**
 * Bridge between the map's bottom sheet (parent page) and the gym detail shown inside it (iframe, ?embed=1).
 * Touches inside an iframe never reach the parent, so the iframe reports swipe intents and the parent
 * resizes the sheet — Google-Maps style: swipe up on the details expands the sheet; once expanded the
 * content scrolls; swiping down while scrolled to the top shrinks it back.
 * Messages are same-origin only.
 */
export type SheetSnapMsg = "half" | "full";
export const SHEET_MSG = "fitopia-sheet";

export interface SheetMessage {
  type: typeof SHEET_MSG;
  /** iframe → parent */
  request?: "expand" | "shrink";
  /** parent → iframe */
  snap?: SheetSnapMsg;
}

export function isSheetMessage(d: unknown): d is SheetMessage {
  return !!d && typeof d === "object" && (d as SheetMessage).type === SHEET_MSG;
}

/** decide what a vertical swipe means (dy > 0 = finger moved up) */
export function swipeIntent(dy: number, snap: SheetSnapMsg, scrollTop: number, threshold = 24): "expand" | "shrink" | null {
  if (snap === "half" && dy > threshold) return "expand";
  if (snap === "full" && dy < -threshold && scrollTop <= 0) return "shrink";
  return null;
}
