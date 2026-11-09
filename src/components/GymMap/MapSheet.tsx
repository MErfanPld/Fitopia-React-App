/**
 * Draggable bottom sheet for the map page.
 * Snaps: collapsed (hidden) · half · full. Drag the handle, tap it, or use ↑/↓ keys.
 * The sheet reaches the screen bottom; the floating glass nav sits on top of it,
 * so the body reserves `--map-nav-h` of padding.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";

export type SheetSnap = "collapsed" | "half" | "full";

const HALF = 0.42;
const FULL = 0.74;

interface MapSheetProps {
  snap: SheetSnap;
  onSnap: (snap: SheetSnap) => void;
  /** Height of the map shell in px (sheet sizes are fractions of it) */
  containerHeight: number;
  /** Reports the visible sheet height (px) so floating map controls can follow it */
  onHeightChange?: (px: number) => void;
  label: string;
  header: ReactNode;
  children: ReactNode;
}

export function snapHeight(snap: SheetSnap, containerHeight: number): number {
  if (snap === "half") return Math.round(containerHeight * HALF);
  if (snap === "full") return Math.round(containerHeight * FULL);
  return 0;
}

export default function MapSheet({
  snap,
  onSnap,
  containerHeight,
  onHeightChange,
  label,
  header,
  children,
}: MapSheetProps) {
  const [dragH, setDragH] = useState<number | null>(null);
  const start = useRef<{ y: number; h: number; moved: boolean } | null>(null);

  const restH = snapHeight(snap, containerHeight);
  const height = dragH ?? restH;

  useEffect(() => {
    onHeightChange?.(height);
  }, [height, onHeightChange]);

  const clampH = (h: number) => Math.max(0, Math.min(snapHeight("full", containerHeight), h));

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, h: height, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s) return;
    const dy = s.y - e.clientY;
    if (Math.abs(dy) > 4) s.moved = true;
    if (s.moved) setDragH(clampH(s.h + dy));
  };

  const finish = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);

    if (!s.moved) {
      // plain tap toggles half ↔ full
      setDragH(null);
      onSnap(snap === "half" ? "full" : "half");
      return;
    }
    const h = dragH ?? s.h;
    const candidates: Array<[SheetSnap, number]> = [
      ["collapsed", 0],
      ["half", snapHeight("half", containerHeight)],
      ["full", snapHeight("full", containerHeight)],
    ];
    const nearest = candidates.reduce((best, c) => (Math.abs(c[1] - h) < Math.abs(best[1] - h) ? c : best));
    setDragH(null);
    onSnap(nearest[0]);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      onSnap(snap === "half" ? "full" : "half");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      onSnap(snap === "full" ? "half" : "collapsed");
    }
  };

  if (snap === "collapsed" && dragH === null) return null;

  return (
    <section
      className={`map-sheet ${dragH !== null ? "is-dragging" : ""}`}
      style={{ height }}
      aria-label={label}
    >
      <button
        type="button"
        className="map-sheet__handle"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onKeyDown={onKeyDown}
        aria-label="تغییر اندازه منو؛ بکشید یا ضربه بزنید"
      >
        <span className="map-sheet__grip" />
      </button>
      <div className="map-sheet__head">{header}</div>
      <div className="map-sheet__body">{children}</div>
    </section>
  );
}
