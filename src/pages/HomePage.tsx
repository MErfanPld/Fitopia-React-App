/**
 * Fitopia Home — Header → Search → discovery content in normal page flow,
 * with the membership card itself acting as the bottom sheet.
 */

import { useEffect } from "react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { HomeSearch } from "../components/HomeSearch";
import { CategorySlider } from "../components/CategorySlider";
import { NearbyGymsMap } from "../components/NearbyGymsMap";
import { PopularGyms } from "../components/PopularGyms";
import { MembershipHero } from "../components/home/MembershipHero";
import { HomeBanner } from "../components/home/HomeBanner";
import { HomeGuide } from "../components/home/HomeGuide";

export function HomePage() {
  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--fx-bg)] text-right home-with-rail">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.12),_transparent_58%)]"
      />

      <Header showGreeting />

      <main className="relative z-10 pb-[calc(16rem+env(safe-area-inset-bottom))] md:pb-28">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-[var(--fx-space-16)] px-3 pt-1 sm:px-4">
          <HomeSearch />
          <CategorySlider />
          <NearbyGymsMap />
          <PopularGyms />
          <HomeBanner />
        </div>
      </main>

      <MembershipHero />

      <BottomNavigation />
      <HomeGuide />
    </div>
  );
}
