/**
 * Fitopia Home — matches reference hierarchy:
 * Header → Search → Membership → Categories → Nearby map → Popular → Coach CTA
 * Real API data only.
 */

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { HomeSearch } from "../components/HomeSearch";
import { CategorySlider } from "../components/CategorySlider";
import { NearbyGymsMap } from "../components/NearbyGymsMap";
import { PopularGyms } from "../components/PopularGyms";
import { MembershipHero } from "../components/home/MembershipHero";
import { BottomNavigation } from "../components/BottomNavigation";

export function HomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  return (
    <div className="min-h-dvh bg-[var(--fx-bg)] text-right home-with-rail">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.10),_transparent_55%)]"
      />

      <Header showGreeting />

      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-5 sm:gap-6">
          <HomeSearch />

          {/* Membership first — matches reference */}
          <MembershipHero />

          <CategorySlider />

          <NearbyGymsMap />

          <PopularGyms />

          {/* Coach discovery banner */}
          <button
            type="button"
            onClick={() => navigate("/coaches")}
            className="relative w-full overflow-hidden rounded-[1.25rem] border border-emerald-500/20 bg-gradient-to-l from-emerald-600 via-emerald-500 to-lime-400 p-4 text-right shadow-[0_12px_32px_rgba(16,185,129,0.22)] active:scale-[0.99] transition-transform"
          >
            <div className="relative z-10 flex items-center gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[15px] font-black leading-snug text-white drop-shadow-sm">
                  مربی حرفه‌ای پیدا کن
                </p>
                <p className="text-[12px] font-semibold text-white/90 leading-relaxed">
                  و برنامه‌ریزی داشته باش
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M4 20c1.5-3.5 4.2-5 8-5s6.5 1.5 8 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </span>
            </div>
          </button>
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
}
