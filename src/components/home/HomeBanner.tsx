/**
 * Home banner — reads active banners from GET /core/home-sliders/.
 * Falls back to the local coach artwork only when the API returns no active banner.
 */

import { type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useHomeSliders } from "../../hooks/useHomeSliders";
import { mediaUrl } from "../../config";
import coachBanner from "../../assets/images/coach-banner.jpg";

export function HomeBanner() {
  const navigate = useNavigate();
  const { sliders, loading } = useHomeSliders();
  const slide = sliders[0];

  if (loading) {
    return (
      <section aria-busy="true" aria-label="بنر پیشنهادی">
        <div className="skeleton min-h-[6.75rem] w-full rounded-[var(--fx-radius-hero)]" />
      </section>
    );
  }

  const image = mediaUrl(slide?.image ?? null) ?? coachBanner;
  const title = slide?.title?.trim() || "مربی حرفه‌ای پیدا کن";
  const description = slide?.description?.trim() || "و برنامه‌ریزی داشته باش";
  const cta = slide?.button_text?.trim() || "مشاهده مربیان";
  const target = slide?.url?.trim() || "/coaches";
  const external = /^https?:\/\//i.test(target);

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (external) return;
    e.preventDefault();
    navigate(target);
  };

  return (
    <section aria-label="بنر پیشنهادی" className="w-full">
      <a
        href={external ? target : "#"}
        onClick={open}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className="relative block w-full overflow-hidden rounded-[var(--fx-radius-hero)] text-right no-underline active:scale-[0.99] transition-transform"
      >
        <img
          src={image}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== coachBanner) e.currentTarget.src = coachBanner;
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(to_left,rgba(9,26,20,0.72)_0%,rgba(9,26,20,0.35)_45%,transparent_80%)]"
        />
        <div className="relative z-10 flex min-h-[6.75rem] flex-col justify-center gap-1 p-4">
          <p className="fx-title font-extrabold text-[var(--fx-white)]">{title}</p>
          <p className="fx-body text-[var(--fx-white)]/85">{description}</p>
          <span className="mt-1 inline-flex items-center gap-1 self-start rounded-[var(--fx-radius-pill)] bg-[var(--fx-white)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-canvas)]">
            {cta}
            <ChevronLeft size={12} aria-hidden />
          </span>
        </div>
      </a>
    </section>
  );
}
