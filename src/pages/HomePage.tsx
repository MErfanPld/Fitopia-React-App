/**
 * Fitopia Home — one scrolling page:
 *
 *   header + search + orange membership card, then the discovery panel.
 *
 * The whole page scrolls together (the card scrolls away with the header); only
 * the bottom navigation stays fixed. Expanding the card simply pushes the
 * discovery panel down instead of moving it independently.
 */

import { useEffect } from "react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { HomeSearch } from "../components/HomeSearch";
import { MembershipHero } from "../components/home/MembershipHero";
import { HomeDiscoverySheet } from "../components/home/HomeDiscoverySheet";
import { HomeGuide } from "../components/home/HomeGuide";

export function HomePage() {
  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  return (
    <div className="home-screen">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.12),_transparent_58%)]"
      />

      <div className="home-screen__stage">
        <Header showGreeting />
        <div className="mx-auto flex w-full max-w-lg flex-col gap-3 px-[clamp(0.75rem,3.5vw,1.5rem)] pb-1">
          <HomeSearch />
          <MembershipHero />
        </div>
      </div>

      <HomeDiscoverySheet />

      <BottomNavigation />
      <HomeGuide />
    </div>
  );
}
