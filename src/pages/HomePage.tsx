/**
 * Fitopia Home — matches the approved board:
 * Header → Search → Membership hero → sheet (Sports → Map → Nearby gyms → Coach banner)
 */

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import coachBanner from "../assets/images/coach-banner.jpg";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { HomeSearch } from "../components/HomeSearch";
import { CategorySlider } from "../components/CategorySlider";
import { NearbyGymsMap } from "../components/NearbyGymsMap";
import { PopularGyms } from "../components/PopularGyms";
import { MembershipHero } from "../components/home/MembershipHero";

export function HomePage() {
  const navigate = useNavigate();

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

              <button
                type="button"
                onClick={() => navigate("/coaches")}
                className="relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] text-right active:scale-[0.99] transition-transform"
              >
                <img
                  src={coachBanner}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[linear-gradient(to_left,rgba(9,26,20,0.72)_0%,rgba(9,26,20,0.35)_45%,transparent_80%)]"
                />
                <div className="relative z-10 flex min-h-[6.75rem] flex-col justify-center gap-1 p-4">
                  <p className="fx-title font-extrabold text-[var(--fx-white)]">
                    مربی حرفه‌ای پیدا کن
                  </p>
                  <p className="fx-body text-[var(--fx-white)]/85">
                    و برنامه‌ریزی داشته باش
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 self-start rounded-[var(--fx-radius-pill)] bg-[var(--fx-white)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-canvas)]">
                    مشاهده مربیان
                    <ChevronLeft size={12} aria-hidden />
                  </span>
                </div>
              </button>
            </div>
          </section>
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
}
