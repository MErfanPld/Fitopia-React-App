/**
 * Activities grid — sports with icons, 2 rows × 4 columns + "همه ورزش‌ها".
 * Uses real /api/gym/sports/ data.
 */

import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dumbbell,
  Flame,
  Activity,
  Hand,
  Swords,
  HeartPulse,
  PersonStanding,
  Zap,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import { useSports } from "../hooks/useGymAPI";
import { mediaUrl } from "../config";

const SPORT_ICONS: { match: RegExp; icon: LucideIcon }[] = [
  { match: /بدنسازی|پاور|قدرت|وزن|body|strength|lifting/i, icon: Dumbbell },
  { match: /کراس|cross|فانکشنال|فانک|functional|trx|هایت/i, icon: Flame },
  { match: /پیلاتس|pilates|یوگا|yoga|کشش|استرچ|حرکات اصلاحی/i, icon: PersonStanding },
  { match: /هوازی|کاردیو|cardio|دویدن|run|پیاده|دوچرخه|شنا/i, icon: HeartPulse },
  { match: /بوکس|boxe|boxing/i, icon: Hand },
  { match: /mma|رزمی|جودو|جudo|martial|کونگ/i, icon: Swords },
  { match: /فیتنس|fitness|تناسب/i, icon: Activity },
];

function iconForSport(name: string): LucideIcon {
  for (const row of SPORT_ICONS) {
    if (row.match.test(name)) return row.icon;
  }
  return Zap;
}

const tileClass =
  "flex min-h-[4.9rem] flex-col items-center justify-center gap-1.5 rounded-[var(--fx-r-14)] border border-[var(--fx-border-default)]/60 bg-[var(--fx-surface)] px-1 py-2.5 active:scale-[0.97] transition-transform";

export function CategorySlider() {
  const navigate = useNavigate();
  const { sports, loading, error } = useSports();

  const items = useMemo(() => {
    return Array.isArray(sports) ? sports.slice(0, 7) : [];
  }, [sports]);

  if (loading) {
    return (
      <section className="space-y-3" aria-busy="true" aria-label="فعالیت‌ها">
        <div className="grid grid-cols-4 gap-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-[4.9rem] rounded-[var(--fx-r-14)]" />
          ))}
        </div>
      </section>
    );
  }

  if (error || items.length === 0) return null;

  return (
    <section className="space-y-3" id="category-slider" aria-label="فعالیت‌ها">
      <div className="grid grid-cols-4 gap-2.5">
        {items.map((sport) => {
          const Icon = iconForSport(sport.name);
          const apiIcon = mediaUrl(sport.icon_url || sport.icon || sport.image || null);
          return (
            <button
              key={sport.id}
              type="button"
              onClick={() => navigate(`/gym/all?sport=${sport.id}`)}
              className={tileClass}
            >
              <span className="relative flex h-9 w-9 items-center justify-center rounded-[var(--fx-r-12)] bg-[var(--fx-accent-soft)] text-[var(--fx-brand)]">
                <Icon size={19} strokeWidth={1.9} aria-hidden />
                {apiIcon ? (
                  <img
                    src={apiIcon}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    className="absolute inset-0 m-auto h-7 w-7 object-contain"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : null}
              </span>
              <span className="line-clamp-2 text-center text-[10.5px] font-semibold leading-tight text-[var(--fx-text-tertiary)]">
                {sport.name}
              </span>
            </button>
          );
        })}

        <button type="button" onClick={() => navigate("/gym/all")} className={tileClass}>
          <span className="flex h-9 w-9 items-center justify-center rounded-[var(--fx-r-12)] bg-[var(--fx-surface-raised)] text-[var(--fx-text-tertiary)]">
            <LayoutGrid size={18} strokeWidth={1.9} aria-hidden />
          </span>
          <span className="line-clamp-2 text-center text-[10.5px] font-semibold leading-tight text-[var(--fx-text-tertiary)]">
            همه ورزش‌ها
          </span>
        </button>
      </div>
    </section>
  );
}
