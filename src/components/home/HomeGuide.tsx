/**
 * First-visit guide for Home — explains the important areas once per device.
 * Closing with «رد کردن» or «بلدم» stores a flag so it never shows again.
 */

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  House,
  KeyRound,
  MapPin,
  Menu,
  Ticket,
  type LucideIcon,
} from "lucide-react";

const DONE_KEY = "fitopia_home_guide_done";

type Step = {
  icon: LucideIcon;
  title: string;
  body: string;
};

const STEPS: Step[] = [
  {
    icon: House,
    title: "جست‌وجو و رشته ورزشی",
    body: "از بالای همین صفحه رشته‌ی مورد علاقه‌ات را انتخاب کن یا نام باشگاه را جست‌وجو کن.",
  },
  {
    icon: Ticket,
    title: "اشتراک و اعتبار",
    body: "کارت نارنجی وضعیت اشتراک، روزهای باقی‌مانده و تعداد اعتبار ورودت را نشان می‌دهد.",
  },
  {
    icon: KeyRound,
    title: "دریافت کد اعتبار",
    body: "برای ورود به باشگاه، از دکمه‌ی «دریافت کد اعتبار» کد ورودت را بگیر و به پذیرش نشان بده.",
  },
  {
    icon: MapPin,
    title: "باشگاه‌های نزدیک",
    body: "روی نقشه باشگاه‌های اطراف را ببین، فاصله و امکاناتشان را مقایسه کن و مسیر را انتخاب کن.",
  },
  {
    icon: Menu,
    title: "منوی بیشتر",
    body: "مربی من، مربیان، برنامه‌های من و تیکت پشتیبانی از منوی کنار لوگو در دسترس هستند.",
  },
];

function isDone(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === "1";
  } catch {
    return false;
  }
}

function markDone() {
  try {
    localStorage.setItem(DONE_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function HomeGuide() {
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isDone()) return;
    const timer = window.setTimeout(() => setVisible(true), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  const finish = () => {
    markDone();
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markDone();
        setVisible(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => primaryRef.current?.focus());

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [visible]);

  if (!visible) return null;

  const last = index === STEPS.length - 1;
  const { icon: Icon, title, body } = STEPS[index];
  const stepNo = (index + 1).toLocaleString("fa-IR");
  const total = STEPS.length.toLocaleString("fa-IR");

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center text-right">
      <button
        type="button"
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
        aria-label="بستن راهنما"
        onClick={finish}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="home-guide-title"
        className="relative w-full max-w-md rounded-t-[var(--fx-radius-sheet)] border border-white/10 bg-[var(--fx-surface-2)] px-5 pt-4 shadow-2xl"
        style={{ paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))" }}
      >
        <div aria-hidden className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />

        <div className="mb-4 flex items-start justify-between gap-3">
          <p className="text-[10.5px] font-bold text-[var(--fx-brand)]">
            {stepNo} از {total}
          </p>
          <button
            type="button"
            onClick={finish}
            className="min-h-11 px-1 text-xs font-semibold text-white/60 active:text-white"
          >
            رد کردن
          </button>
        </div>

        <div key={index} className="animate-[fadeIn_.3s_ease-out]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[var(--fx-radius-card)] border border-[var(--fx-brand)]/30 bg-[var(--fx-brand)]/15 text-[var(--fx-brand)]">
            <Icon size={26} strokeWidth={1.9} aria-hidden />
          </div>
          <h2 id="home-guide-title" className="fx-title font-extrabold text-white">
            {title}
          </h2>
          <p className="mt-2 min-h-[3.5rem] text-[13px] leading-7 text-white/65">{body}</p>
        </div>

        <div className="mt-4 flex items-center gap-2">
          {index > 0 ? (
            <button
              type="button"
              onClick={() => setIndex(index - 1)}
              className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 text-sm font-semibold text-white/85"
            >
              <ArrowRight size={16} aria-hidden /> قبلی
            </button>
          ) : null}

          {last ? (
            <button
              ref={primaryRef}
              type="button"
              onClick={finish}
              className="btn btn-primary inline-flex min-h-12 flex-1 items-center justify-center gap-2 text-sm font-bold"
            >
              بلدم، شروع کنیم
            </button>
          ) : (
            <button
              ref={primaryRef}
              type="button"
              onClick={() => setIndex(index + 1)}
              className="btn btn-primary inline-flex min-h-12 flex-1 items-center justify-center gap-2 text-sm font-bold"
            >
              بعدی <ArrowLeft size={16} aria-hidden />
            </button>
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden>
          {STEPS.map((step, i) => (
            <span
              key={step.title}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                i === index ? "w-6 bg-[var(--fx-brand)]" : "w-1.5 bg-white/25"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
