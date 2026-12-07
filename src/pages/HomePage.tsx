/**
 * Fitopia Home — fixed layered stage:
 *
 *   ┌ header + search + orange membership card (static stage)
 *   └ discovery bottom sheet (fixed; never moves when the card opens)
 *
 * The card expands downward over the sheet, which stays in place. Touching the
 * sheet collapses the card again so the sheet can cover the whole stage.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { HomeSearch } from "../components/HomeSearch";
import { MembershipHero } from "../components/home/MembershipHero";
import { HomeDiscoverySheet } from "../components/home/HomeDiscoverySheet";
import { HomeGuide } from "../components/home/HomeGuide";

const SHEET_GAP = 8;

export function HomePage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [collapsedHeight, setCollapsedHeight] = useState(320);
  const [cardExpanded, setCardExpanded] = useState(false);
  const expandedRef = useRef(false);
  const settledRef = useRef(true);
  const measureTimer = useRef<number | null>(null);

  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  // The sheet is anchored to the *collapsed* card bottom only: it must not move
  // at all when the card opens, so the measurement is frozen while expanded and
  // refreshed (debounced) once the card is back in its compact state.
  const measureNow = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const bottom = stage.getBoundingClientRect().bottom;
    const next = Math.round(vh - bottom - Math.max(0, SHEET_GAP));
    setCollapsedHeight(Math.max(96, Math.min(next, vh - 96)));
  }, []);

  const scheduleMeasure = useCallback(() => {
    if (expandedRef.current || !settledRef.current) return;
    if (measureTimer.current !== null) window.clearTimeout(measureTimer.current);
    measureTimer.current = window.setTimeout(() => {
      measureTimer.current = null;
      measureNow();
    }, 90);
  }, [measureNow]);

  useEffect(() => {
    expandedRef.current = cardExpanded;
    if (cardExpanded) {
      settledRef.current = false;
      return;
    }
    // Wait for the close animation before anchoring the sheet again.
    settledRef.current = false;
    const t = window.setTimeout(() => {
      settledRef.current = true;
      measureNow();
    }, 380);
    return () => window.clearTimeout(t);
  }, [cardExpanded, measureNow]);

  useEffect(() => {
    measureNow();
    const raf = window.requestAnimationFrame(measureNow);

    const ro = new ResizeObserver(scheduleMeasure);
    if (stageRef.current) ro.observe(stageRef.current);

    const onResize = () => {
      expandedRef.current = false;
      setCardExpanded(false);
      scheduleMeasure();
    };
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);

    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      if (measureTimer.current !== null) window.clearTimeout(measureTimer.current);
    };
  }, [measureNow, scheduleMeasure]);

  return (
    <div className="home-screen">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.12),_transparent_58%)]"
      />

      <div
        className="home-screen__stage"
        data-overlay={cardExpanded ? "true" : "false"}
        ref={stageRef}
      >
        <Header showGreeting />
        <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-[clamp(0.75rem,3.5vw,1.5rem)] pb-1">
          <HomeSearch />
          <MembershipHero expanded={cardExpanded} onExpandedChange={setCardExpanded} />
        </div>
      </div>

      <HomeDiscoverySheet
        collapsedHeight={collapsedHeight}
        onInteract={() => setCardExpanded(false)}
      />

      <BottomNavigation />
      <HomeGuide />
    </div>
  );
}
