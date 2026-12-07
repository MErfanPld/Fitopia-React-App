/**
 * Fitopia Home — fixed layered stage:
 *
 *   ┌ header + search + orange membership card (static stage)
 *   └ discovery bottom sheet (starts below the card, expands over the stage)
 *
 * The sheet content scrolls on its own; the stage never moves.
 */

import { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  // The sheet rests just below the card, so its collapsed height follows the
  // measured bottom edge of the stage (header + search + card).
  useEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const bottom = stage.getBoundingClientRect().bottom;
      const next = Math.round(vh - bottom - Math.max(0, SHEET_GAP));
      setCollapsedHeight(Math.max(180, Math.min(next, vh - 96)));
    };

    measure();
    const raf = window.requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);

    return () => {
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div className="home-screen">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.12),_transparent_58%)]"
      />

      <div className="home-screen__stage" ref={stageRef}>
        <Header showGreeting />
        <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-[clamp(0.75rem,3.5vw,1.5rem)] pb-1">
          <HomeSearch />
          <MembershipHero />
        </div>
      </div>

      <HomeDiscoverySheet collapsedHeight={collapsedHeight} />

      <BottomNavigation />
      <HomeGuide />
    </div>
  );
}
