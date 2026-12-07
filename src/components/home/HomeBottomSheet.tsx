/**
 * Draggable, expandable bottom sheet for the Home discovery content.
 *
 * Three snap points (collapsed / half / full), pointer drag from the handle
 * and header, velocity-based snapping, spring animation, and a scrollable
 * body that hands the gesture back to the sheet when it is at the top.
 */

import { type ReactNode, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "motion/react";

type Snap = "collapsed" | "half" | "full";

const COLLAPSED_H = 118;
const TOP_GAP = 64;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 30, mass: 0.75 };

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function HomeBottomSheet({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snap>("collapsed");
  const [heights, setHeights] = useState({
    collapsed: COLLAPSED_H,
    half: 0,
    full: 0,
  });
  const height = useMotionValue(0);

  const startRef = useRef<{
    y: number;
    h: number;
    moved: boolean;
    allowed: boolean;
    onHandle: boolean;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  // Measure viewport and recompute snap heights.
  useEffect(() => {
    const update = () => {
      const vh = window.innerHeight;
      setHeights({
        collapsed: COLLAPSED_H,
        half: Math.round(vh * 0.48),
        full: Math.round(vh - TOP_GAP),
      });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Keep the collapsed height in sync on first mount.
  useEffect(() => {
    if (heights.half === 0) return;
    height.set(heights.collapsed);
  }, [heights, height]);

  // Animate to the active snap point.
  useEffect(() => {
    if (heights.half === 0) return;
    const target = heights[snap];
    const controls = animate(height, target, SPRING);
    return () => controls.stop();
  }, [snap, heights, height]);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    const onHandle = !!target.closest(".home-sheet__handle");
    const header = !!target.closest(".home-sheet__header");
    const body = target.closest(".home-sheet__body") as HTMLElement | null;
    const scrollTop = body ? body.scrollTop : 0;
    // Chrome always drags; body drags only when it is scrolled to the top.
    const allowed = onHandle || header || scrollTop <= 0;

    startRef.current = {
      y: e.clientY,
      h: height.get(),
      moved: false,
      allowed,
      onHandle,
      lastY: e.clientY,
      lastTime: e.timeStamp || performance.now(),
      velocity: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    if (!s) return;
    if (!s.allowed) {
      startRef.current = null;
      return;
    }
    const dy = s.y - e.clientY;
    if (!s.moved && Math.abs(dy) > 6) {
      s.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (s.moved) {
      const now = e.timeStamp || performance.now();
      const dt = now - s.lastTime;
      if (dt > 0) s.velocity = (s.lastY - e.clientY) / dt;
      s.lastY = e.clientY;
      s.lastTime = now;
      height.set(clamp(s.h + dy, 0, heights.full));
    }
  };

  const finish = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    startRef.current = null;
    if (!s) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }

    if (!s.moved) {
      if (s.onHandle) {
        setSnap((prev) => (prev === "full" ? "half" : prev === "half" ? "full" : "half"));
      }
      return;
    }

    const velocity = s.velocity;
    let next: Snap;
    if (velocity > 0.5) {
      next = snap === "collapsed" ? "half" : snap === "half" ? "full" : "full";
    } else if (velocity < -0.5) {
      next = snap === "full" ? "half" : snap === "half" ? "collapsed" : "collapsed";
    } else {
      const h = height.get();
      const candidates: Array<[Snap, number]> = [
        ["collapsed", heights.collapsed],
        ["half", heights.half],
        ["full", heights.full],
      ];
      next = candidates.reduce((best, c) =>
        Math.abs(c[1] - h) < Math.abs(best[1] - h) ? c : best
      )[0];
    }
    setSnap(next);
  };

  return (
    <motion.section
      className="home-sheet"
      style={{ height }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      aria-label="کشف باشگاه"
    >
      <button
        type="button"
        className="home-sheet__handle"
        aria-label="تغییر اندازه پنل؛ بکشید یا ضربه بزنید"
      >
        <span className="home-sheet__grip" aria-hidden />
      </button>

      <div className="home-sheet__header" dir="rtl">
        <div className="min-w-0 flex-1 text-right">
          <h2 className="text-sm font-extrabold text-white">کشف باشگاه</h2>
          <p className="text-[10.5px] text-white/55">برای باز کردن بکشید</p>
        </div>
      </div>

      <div className="home-sheet__body">
        <div className="home-sheet__content hide-scrollbar">{children}</div>
      </div>
    </motion.section>
  );
}

export type { Snap as HomeSheetSnap };
