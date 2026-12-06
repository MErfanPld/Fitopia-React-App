/**
 * Home mini-map — illustrated Fitopia map artwork with the map CTA.
 * (The live Neshan map stays on /gym-map.)
 */

import { ChevronLeft, MapPin, Navigation } from "lucide-react";
import { useNavigate } from "react-router-dom";
import mapArt from "../assets/images/map-banner.jpg";

export function NearbyGymsMap() {
  const navigate = useNavigate();

  return (
    <section id="nearby-gyms-map" aria-label="نقشه باشگاه‌های نزدیک">
      <div className="relative w-full overflow-hidden rounded-[var(--fx-radius-card)] border border-[var(--fx-border-default)]/60 bg-[var(--fx-canvas)]">
        <img
          src={mapArt}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(10,10,12,0.92)_0%,rgba(10,10,12,0.5)_38%,transparent_72%)]"
        />

        <div className="relative z-20 flex min-h-[13rem] flex-col justify-end p-3">
          <div className="flex items-end justify-between gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/gym-map")}
              className="btn btn-primary min-h-9 shrink-0 gap-1 rounded-[var(--fx-radius-pill)] px-3 text-[10.5px] font-bold"
              aria-label="باشگاه‌های نزدیک را نشان بده"
            >
              <Navigation size={13} aria-hidden />
              باشگاه‌های نزدیکم
            </button>

            <div className="min-w-0 text-right">
              <p className="flex items-center justify-end gap-1 text-[13px] font-extrabold text-[var(--fx-white)]">
                <MapPin size={13} className="text-[var(--fx-brand)]" aria-hidden />
                باشگاه بعدی تو، همین نزدیکی‌ست
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--fx-white)]/70">
                باشگاه‌های اطراف را روی نقشه پیدا کن، مقایسه کن و همین امروز اولین جلسه‌ت را رزرو کن.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
