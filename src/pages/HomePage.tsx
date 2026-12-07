/**
 * Fitopia Home — matches the approved board:
 * Header → Search → Membership hero → draggable discovery sheet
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
import { HomeBottomSheet } from "../components/home/HomeBottomSheet";

export function HomePage() {
  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  return (
    <div className="home-screen home-with-rail relative bg-[var(--fx-bg)] text-right">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.12),_transparent_58%)]"
      />

      {/* Background layer: header, search and the membership card stay put and
          are progressively covered by the sheet above them. */}
      <div className="home-screen__stage relative z-0">
        <Header showGreeting />

        <main className="mx-auto w-full max-w-lg px-3 pt-1 sm:px-4">
          <div className="flex flex-col gap-[var(--fx-space-16)]">
            <HomeSearch />
            <MembershipHero />
          </div>
        </main>
      </div>

      <HomeBottomSheet>
        <CategorySlider />
        <NearbyGymsMap />
        <PopularGyms />
        <HomeBanner />
      </HomeBottomSheet>

      <BottomNavigation />
      <HomeGuide />
    </div>
  );
}
