/**
 * Draggable, expandable bottom sheet for the Home discovery content.
 *
 * The sheet lives in its own fixed layer above the header and membership card,
 * so dragging it up covers them gradually instead of resizing the page layout.
 *
 * Three snap points (collapsed / half / full), pointer drag from the handle and
 * header, velocity-projected snapping, spring animation, and a scrollable body
 * that hands downward gestures back to the sheet when it is scrolled to the top.
 */

import { type ReactNode, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { ChevronUp } from "lucide-react";

type Snap = "collapsed" | "half" | "full";

const SPRING = { type: "spring" as const, stiffness: 330, damping: 34, mass: 0.8 };
const FULL_TOP_GAP = 10;
const DRAG_THRESHOLD = 4;
const VELOCITY_THRESHOLD = 0.4;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function snapHeights() {
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const collapsed = Math.round(clamp(vh * 0.33, 216, 300));
  const full = Math.round(vh - FULL_TOP_GAP);
  const half = Math.round(clamp(vh * 0.62, collapsed + 56, full - 76));
  return { collapsed, half, full };
}

export function HomeBottomSheet({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snap>("collapsed");
  const [heights, setHeights] = useState<ReturnType<typeof snapHeights> | null>(null);
  const [dragging, setDragging] = useState(false);
  const height = useMotionValue(0);
  const readyRef = useRef(false);
  const didDragRef = useRef(false);

  const startRef = useRef<{
    y: number;
    h: number;
    moved: boolean;
    allowed: boolean;
    fromChrome: boolean;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  // Measure the viewport and keep the snap heights in sync.
  useEffect(() => {
    const update = () => setHeights(snapHeights());
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, []);

  // Animate to the active snap point (or jump on the very first measure).
  useEffect(() => {
    if (!heights) return;
    if (!readyRef.current) {
      readyRef.current = true;
      height.set(heights[snap]);
      return;
    }
    const controls = animate(height, heights[snap], SPRING);
    return () => controls.stop();
  }, [snap, heights, height]);

  const cycleSnap = () => {
    setSnap((prev) => (prev === "collapsed" ? "half" : prev === "half" ? "full" : "collapsed"));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!heights) return;

    const target = e.target as HTMLElement;
    const fromChrome = !!target.closest(".home-sheet__chrome");
    const body = target.closest(".home-sheet__body") as HTMLElement | null;
    const scrollTop = body ? body.scrollTop : 0;

    startRef.current = {
      y: e.clientY,
      h: height.get(),
      moved: false,
      // The chrome always drags; the body only pulls the sheet down when it is
      // scrolled to the very top, so inner scrolling keeps working.
      allowed: fromChrome || scrollTop <= 0,
      fromChrome,
      lastY: e.clientY,
      lastTime: e.timeStamp || performance.now(),
      velocity: 0,
    };
    didDragRef.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    if (!s || !heights) return;
    if (!s.allowed) {
      startRef.current = null;
      return;
    }

    const dy = s.y - e.clientY; // positive = dragging up
    // Inside the body an upward drag belongs to the content scroller.
    if (!s.fromChrome && dy > 0 && Math.abs(dy) > DRAG_THRESHOLD) {
      startRef.current = null;
      return;
    }

    if (!s.moved && Math.abs(dy) > DRAG_THRESHOLD) {
      s.moved = true;
      didDragRef.current = true;
      setDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (!s.moved) return;

    const now = e.timeStamp || performance.now();
    const dt = now - s.lastTime;
    if (dt > 0) {
      const instant = (s.lastY - e.clientY) / dt;
      s.velocity = dt > 120 ? instant : s.velocity * 0.65 + instant * 0.35;
      s.lastY = e.clientY;
      s.lastTime = now;
    }

    height.set(clamp(s.h + dy, heights.collapsed, heights.full));
  };

  const finish = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    startRef.current = null;
    setDragging(false);
    if (!s || !heights) return;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }

    // A tap without movement is handled by the handle button's onClick so it
    // only toggles once and stays keyboard accessible.
    if (!s.moved) return;

    const h = height.get();
    const projected = clamp(h + s.velocity * 180, heights.collapsed, heights.full);

    let next: Snap;
    if (Math.abs(s.velocity) >= VELOCITY_THRESHOLD) {
      next = s.velocity > 0 ? "full" : "collapsed";
      if (s.velocity > 0 && h >= heights.half - 24) next = "full";
      if (s.velocity < 0 && h <= heights.half + 24) next = "collapsed";
    } else {
      const candidates: Array<[Snap, number]> = [
        ["collapsed", heights.collapsed],
        ["half", heights.half],
        ["full", heights.full],
      ];
      next = candidates.reduce((best, c) =>
        Math.abs(c[1] - projected) < Math.abs(best[1] - projected) ? c : best
      )[0];
    }
    setSnap(next);
  };

  return (
    <motion.section
      className="home-sheet"
      style={{ height }}
      data-state={snap}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      aria-label="کشف باشگاه"
    >
      <div className="home-sheet__chrome" data-dragging={dragging}>
        <button
          type="button"
          className="home-sheet__handle"
          aria-label={
            snap === "full" ? "بستن پنل کشف باشگاه" : "باز کردن پنل کشف باشگاه"
          }
          onClick={() => {
            if (didDragRef.current) {
              didDragRef.current = false;
              return;
            }
            cycleSnap();
          }}
        >
          <span className="home-sheet__grip" aria-hidden />
        </button>

        <div className="home-sheet__header" dir="rtl">
          <div className="min-w-0 flex-1 text-right">
            <h2 className="text-sm font-extrabold text-white">کشف باشگاه</h2>
            <p className="text-[10.5px] text-white/55">
              {snap === "full" ? "برای بستن به پایین بکشید" : "برای باز کردن بکشید"}
            </p>
          </div>
          <span className="home-sheet__chevron" data-open={snap !== "collapsed"} aria-hidden>
            <ChevronUp size={16} strokeWidth={2.2} />
          </span>
        </div>
      </div>

      <div className="home-sheet__body">
        <div className="home-sheet__content hide-scrollbar">{children}</div>
      </div>
    </motion.section>
  );
}

export type { Snap as HomeSheetSnap };
