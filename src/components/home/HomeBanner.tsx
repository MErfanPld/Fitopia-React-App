/**
 * Home banner slider — plays every active banner from GET /core/home-sliders/.
 * Auto-advances, supports swipe and dot navigation; falls back to the local coach
 * artwork only when the API returns no active banner.
 */

import { type MouseEvent, type TouchEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useHomeSliders } from "../../hooks/useHomeSliders";
import { mediaUrl } from "../../config";
import type { HomeSlider } from "../../types/slider";
import coachBanner from "../../assets/images/coach-banner.jpg";

const INTERVAL_MS = 6000;

type SlideView = {
  key: string;
  image: string;
  title: string;
  description: string;
  cta: string;
  target: string;
  external: boolean;
};

const FALLBACK: SlideView = {
  key: "fallback",
  image: coachBanner,
  title: "مربی حرفه‌ای پیدا کن",
  description: "و برنامه‌ریزی داشته باش",
  cta: "مشاهده مربیان",
  target: "/coaches",
  external: false,
};

function toView(slide: HomeSlider): SlideView {
  const target = slide.url?.trim() || "/coaches";
  return {
    key: String(slide.id),
    image: mediaUrl(slide.image ?? null) ?? coachBanner,
    title: slide.title?.trim() || "مربی حرفه‌ای پیدا کن",
    description: slide.description?.trim() || "",
    cta: slide.button_text?.trim() || "مشاهده",
    target,
    external: /^https?:\/\//i.test(target),
  };
}

export function HomeBanner() {
  const navigate = useNavigate();
  const { sliders, loading } = useHomeSliders();
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const slides: SlideView[] = sliders.length ? sliders.map(toView) : [FALLBACK];
  const count = slides.length;
  const current = slides[index % count];

  useEffect(() => {
    if (count <= 1) return;
    const timer = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      INTERVAL_MS
    );
    return () => window.clearInterval(timer);
  }, [count]);

  if (loading) {
    return (
      <section aria-busy="true" aria-label="بنر پیشنهادی">
        <div className="skeleton min-h-[6.75rem] w-full rounded-[var(--fx-radius-hero)]" />
      </section>
    );
  }

  const go = (i: number) => setIndex(((i % count) + count) % count);

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    if (current.external) return;
    e.preventDefault();
    navigate(current.target);
  };

  const onTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.changedTouches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (touchStartX.current == null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 36) return;
    go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="بنر پیشنهادی"
      className="relative w-full"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <a
        href={current.external ? current.target : "#"}
        onClick={open}
        target={current.external ? "_blank" : undefined}
        rel={current.external ? "noreferrer" : undefined}
        aria-label={current.title}
        className="relative block w-full overflow-hidden rounded-[var(--fx-radius-hero)] text-right no-underline active:scale-[0.99] transition-transform"
      >
        {slides.map((slide, i) => (
          <img
            key={slide.key}
            src={slide.image}
            alt=""
            aria-hidden
            loading={i === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              i === index % count ? "opacity-100" : "opacity-0"
            }`}
            onError={(e) => {
              if (e.currentTarget.src !== coachBanner) e.currentTarget.src = coachBanner;
            }}
          />
        ))}
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(to_left,rgba(9,26,20,0.72)_0%,rgba(9,26,20,0.35)_45%,transparent_80%)]"
        />
        <div
          key={current.key}
          className="relative z-10 flex min-h-[6.75rem] flex-col justify-center gap-1 p-4 animate-[fadeIn_.35s_ease-out]"
        >
          <p className="fx-title font-extrabold text-[var(--fx-white)]">{current.title}</p>
          {current.description ? (
            <p className="fx-body text-[var(--fx-white)]/85">{current.description}</p>
          ) : null}
          <span className="mt-1 inline-flex items-center gap-1 self-start rounded-[var(--fx-radius-pill)] bg-[var(--fx-white)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-canvas)]">
            {current.cta}
            <ChevronLeft size={12} aria-hidden />
          </span>
        </div>
      </a>

      {count > 1 ? (
        <div
          className="absolute inset-x-0 bottom-1.5 z-20 flex justify-center gap-0.5"
          role="tablist"
          aria-label="انتخاب بنر"
        >
          {slides.map((slide, i) => (
            <button
              key={slide.key}
              type="button"
              role="tab"
              aria-selected={i === index % count}
              aria-label={`بنر ${i + 1}`}
              onClick={() => go(i)}
              className="no-tap-min flex h-7 items-center px-1"
            >
              <span
                aria-hidden
                className={`block h-1.5 rounded-full transition-all duration-200 ${
                  i === index % count ? "w-5 bg-[var(--fx-brand)]" : "w-1.5 bg-white/45"
                }`}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
