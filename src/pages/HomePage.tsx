/**
 * Fitopia Home:
 *   fixed stage (header + search + orange membership card) underneath,
 *   a draggable discovery sheet on top that starts collapsed below the card
 *   and can be dragged up to cover it. Bottom nav stays fixed.
 */

import { useEffect } from "react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { HomeSearch } from "../components/HomeSearch";
import { MembershipHero } from "../components/home/MembershipHero";
import { HomeBottomSheet } from "../components/home/HomeBottomSheet";
import { CategorySlider } from "../components/CategorySlider";
import { NearbyGymsMap } from "../components/NearbyGymsMap";
import { PopularGyms } from "../components/PopularGyms";
import { HomeBanner } from "../components/home/HomeBanner";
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
