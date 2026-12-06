/**
 * Fitopia Home — matches the approved board:
 * Header → Search → Membership hero → sheet (Sports → Map → Nearby gyms → Coach banner)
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

      <main className="relative z-10 pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-[var(--fx-space-16)] px-3 pt-1 sm:px-4">
          <HomeSearch />
          <MembershipHero />
        </div>

        <div className="mx-auto mt-[var(--fx-space-16)] w-full max-w-lg">
          <section
            aria-label="کشف باشگاه"
            className="rounded-t-[var(--fx-radius-sheet)] border-t border-[var(--fx-border-default)]/50 bg-[color-mix(in_srgb,var(--fx-surface)_52%,var(--fx-canvas))] px-3 pb-2 pt-2.5 sm:px-4"
          >
            <div
              aria-hidden
              className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-[var(--fx-text-tertiary)]/30"
            />

            <div className="flex flex-col gap-[var(--fx-space-24)]">
              <CategorySlider />
              <NearbyGymsMap />
              <PopularGyms />
              <HomeBanner />
            </div>
          </section>
        </div>
      </main>

      <BottomNavigation />
      <HomeGuide />
    </div>
  );
}
