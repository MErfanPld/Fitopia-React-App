/**
 * Discovery bottom sheet — the panel that starts right below the membership
 * card and holds the categories, map, popular gyms and banner. Dragging it up
 * covers the header, search and orange card; dragging down reveals them again.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { CategorySlider } from "../CategorySlider";
import { NearbyGymsMap } from "../NearbyGymsMap";
import { PopularGyms } from "../PopularGyms";
import { HomeBanner } from "./HomeBanner";

type Snap = "collapsed" | "half" | "full";

const SPRING = { type: "spring" as const, stiffness: 330, damping: 34, mass: 0.8 };
const FULL_TOP_GAP = 10;
const DRAG_THRESHOLD = 4;
const VELOCITY_THRESHOLD = 0.4;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

type Props = {
  /** Height of the sheet when it rests just below the membership card. */
  collapsedHeight: number;
  /** Called when the user takes over the sheet, so the card can close first. */
  onInteract?: () => void;
};

export function HomeDiscoverySheet({ collapsedHeight, onInteract }: Props) {
  const [snap, setSnap] = useState<Snap>("collapsed");
  const [dragging, setDragging] = useState(false);
  const height = useMotionValue(collapsedHeight);
  const readyRef = useRef(false);
  const didDragRef = useRef(false);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const fullHeight = () => {
    const vh = window.visualViewport?.height ?? window.innerHeight;
    return Math.max(collapsedHeight + 120, Math.round(vh - FULL_TOP_GAP));
  };
  const halfHeight = () =>
    Math.round(collapsedHeight + (fullHeight() - collapsedHeight) * 0.5);

  const startRef = useRef<{
    y: number;
    h: number;
    moved: boolean;
    fromChrome: boolean;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  // Follow the stage above. While resting collapsed the sheet tracks the card
  // bottom exactly (no spring), so growing the card never lets it slide under
  // the sheet or stretch it with a lagging animation.
  useEffect(() => {
    if (!readyRef.current) {
      readyRef.current = true;
      height.set(collapsedHeight);
      return;
    }
    if (snap === "collapsed") {
      height.set(collapsedHeight);
      return;
    }
    const target = snap === "half" ? halfHeight() : fullHeight();
    const controls = animate(height, target, SPRING);
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, collapsedHeight, height]);

  const cycleSnap = () => {
    setSnap((prev) => (prev === "collapsed" ? "half" : prev === "half" ? "full" : "collapsed"));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    onInteract?.();
    const target = e.target as HTMLElement;
    const fromChrome = !!target.closest(".home-discovery-sheet__chrome");
    const scrollTop = contentRef.current?.scrollTop ?? 0;
    if (!fromChrome && scrollTop > 0) return;

    startRef.current = {
      y: e.clientY,
      h: height.get(),
      moved: false,
      fromChrome,
      lastY: e.clientY,
      lastTime: e.timeStamp || performance.now(),
      velocity: 0,
    };
    didDragRef.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    if (!s) return;
    const dy = s.y - e.clientY; // positive = dragging up

    // Inside the scroller an upward drag belongs to the content.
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

    const t = e.timeStamp || performance.now();
    const dt = t - s.lastTime;
    if (dt > 0) {
      const instant = (s.lastY - e.clientY) / dt;
      s.velocity = dt > 120 ? instant : s.velocity * 0.65 + instant * 0.35;
      s.lastY = e.clientY;
      s.lastTime = t;
    }

    const full = fullHeight();
    height.set(clamp(s.h + dy, collapsedHeight, full));
  };

  const finish = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    startRef.current = null;
    setDragging(false);
    if (!s) return;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (!s.moved) return;

    const full = fullHeight();
    const half = halfHeight();
    const h = height.get();
    const projected = clamp(h + s.velocity * 180, collapsedHeight, full);

    if (Math.abs(s.velocity) >= VELOCITY_THRESHOLD) {
      setSnap(s.velocity > 0 ? "full" : "collapsed");
      return;
    }

    const candidates: Array<[Snap, number]> = [
      ["collapsed", collapsedHeight],
      ["half", half],
      ["full", full],
    ];
    setSnap(
      candidates.reduce((best, c) =>
        Math.abs(c[1] - projected) < Math.abs(best[1] - projected) ? c : best
      )[0]
    );
  };

  // Double-click / tap on the grip cycles the snap points.
  const onGripClick = useCallback(() => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    cycleSnap();
  }, []);

  return (
    <motion.section
      className="home-discovery-sheet"
      style={{ height }}
      data-state={snap}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      aria-label="دسته‌بندی‌ها و باشگاه‌ها"
    >
      <div className="home-discovery-sheet__chrome" data-dragging={dragging}>
        <button
          type="button"
          onClick={onGripClick}
          className="home-discovery-sheet__handle no-tap-min"
          aria-label={snap === "full" ? "بستن فهرست" : "باز کردن فهرست"}
        >
          <span className="home-discovery-sheet__grip" aria-hidden />
        </button>
      </div>

      <div className="home-discovery-sheet__content hide-scrollbar" ref={contentRef}>
        <CategorySlider />
        <NearbyGymsMap />
        <PopularGyms />
        <HomeBanner />
      </div>
    </motion.section>
  );
}
