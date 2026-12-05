import { useNavigate } from "react-router-dom";
import { useGyms, Gym } from "../hooks/useGymAPI";
import { GymCard } from "./GymCard";

interface PopularGymsProps {
  onGymSelect?: (gym: Gym) => void;
}

/**
 * Home "باشگاه‌های نزدیک شما" — 2-column card grid (design refs).
 * Uses popular + nearby-ish ordering from live gym list.
 */
export function PopularGyms({ onGymSelect }: PopularGymsProps) {
  const { gyms, loading, error } = useGyms();
  const navigate = useNavigate();

  const handleGymClick = (gym: Gym) => {
    if (onGymSelect) onGymSelect(gym);
    else navigate(`/gym/${gym.id}`);
  };

  if (loading) {
    return (
      <section className="space-y-3" aria-busy="true" aria-label="در حال بارگذاری باشگاه‌ها">
        <div className="flex items-center justify-between gap-2">
          <div className="skeleton h-5 w-40 rounded" />
          <div className="skeleton h-3 w-16 rounded" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-[1.1rem] border border-[var(--fx-border)] bg-[var(--fx-surface-2)]"
            >
              <div className="skeleton aspect-[16/10] w-full rounded-none" />
              <div className="space-y-2 p-2.5">
                <div className="skeleton h-3.5 w-[80%] rounded ms-auto" />
                <div className="skeleton h-3 w-full rounded" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-2">
        <h2 className="section-title">باشگاه‌های نزدیک شما</h2>
        <div className="rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4 text-sm text-[var(--fx-text-2)]">
          خطا در بارگذاری باشگاه‌ها
        </div>
      </section>
    );
  }

  const list = [...gyms]
    .sort((a, b) => {
      if (a.is_popular !== b.is_popular) return a.is_popular ? -1 : 1;
      return (b.popularity_score || 0) - (a.popularity_score || 0);
    })
    .slice(0, 6);

  return (
    <section className="space-y-3" id="popular-gyms-section" aria-label="باشگاه‌های نزدیک شما">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title">باشگاه‌های نزدیک شما</h2>
        <button type="button" className="section-link" onClick={() => navigate("/gym/all")}>
          مشاهده همه
        </button>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4 text-sm text-[var(--fx-text-2)]">
          باشگاهی یافت نشد
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {list.map((gym) => (
            <GymCard key={gym.id} gym={gym} compact onClick={() => handleGymClick(gym)} />
          ))}
        </div>
      )}
    </section>
  );
}
