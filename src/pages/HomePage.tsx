/**
 * Fitopia Home — design-ref hierarchy:
 * Header → Search → Membership → Categories → Nearby → Popular → Coach CTA
 */

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { HomeSearch } from "../components/HomeSearch";
import { CategorySlider } from "../components/CategorySlider";
import { NearbyGymsMap } from "../components/NearbyGymsMap";
import { PopularGyms } from "../components/PopularGyms";
import { MembershipHero } from "../components/home/MembershipHero";
import { PageShell } from "../components/ui/PageShell";

export function HomePage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "FITOPIA | خانه";
  }, []);

  return (
    <PageShell showGreeting>
      <HomeSearch />
      <MembershipHero />
      <CategorySlider />
      <NearbyGymsMap />
      <PopularGyms />

      <button
        type="button"
        onClick={() => navigate("/coaches")}
        className="fx-glass-card relative w-full overflow-hidden p-4 text-right active:scale-[0.99] transition-transform"
      >
        <div className="relative z-10 flex items-center gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="fx-title font-extrabold leading-snug text-[var(--fx-text-primary)]">
              مربی حرفه‌ای پیدا کن
            </p>
            <p className="fx-body leading-relaxed">
              و برنامه‌ریزی داشته باش
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[var(--fx-accent-soft)] text-[var(--fx-brand)]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M4 20c1.5-3.5 4.2-5 8-5s6.5 1.5 8 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </button>
    </PageShell>
  );
}
