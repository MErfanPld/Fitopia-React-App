/**
 * Onboarding — Route: /onboarding. Shown once after registration (flag persisted in localStorage);
 * re-openable from Profile. Finishing leads to the nearby-gyms map (which asks for location itself and
 * falls back to a default centre when permission is denied).
 */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Dumbbell, KeyRound, MapPin, Ticket } from "lucide-react";
import { markOnboardingDone } from "../utils/onboarding";

const SLIDES = [
  { icon: MapPin, title: "باشگاه‌های اطراف تو", body: "روی نقشه ببین کدام باشگاه‌ها نزدیک توست و فاصله، ساعت کار و امکانات هر کدام را مقایسه کن." },
  { icon: Dumbbell, title: "رشته‌ها و امکانات", body: "رشته‌های ورزشی، مربیان، برنامه‌ی کلاس‌ها و محدودیت جنسیتی هر رشته را قبل از رفتن ببین." },
  { icon: Ticket, title: "اشتراک و اعتبار ورود", body: "با یک اشتراک، تعدادی اعتبار ورود می‌گیری و می‌توانی در باشگاه‌های همان اشتراک تمرین کنی." },
  { icon: KeyRound, title: "کد ورود ۵رقمی", body: "در باشگاه، کد ۵رقمی را به پذیرش بگو. پس از تأیید باشگاه، یک اعتبار از اشتراکت کم می‌شود." },
] as const;

export function OnboardingPage() {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const { icon: Icon, title, body } = SLIDES[i];

  useEffect(() => {
    document.title = "FITOPIA | معرفی";
  }, []);

  const finish = (to: string) => {
    markOnboardingDone();
    navigate(to, { replace: true });
  };

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#07070A] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] text-right" dir="rtl">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,_rgba(255,106,0,0.18),_transparent_65%)]" />
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-xl font-black text-primary">FITOPIA</span>
        {!last ? (
          <button type="button" onClick={() => finish("/home")} className="min-h-11 px-3 text-sm font-semibold text-white/70">
            رد کردن
          </button>
        ) : <span className="min-h-11" />}
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
        <div key={i} className="flex flex-col items-center gap-6 animate-[fadeIn_.35s_ease-out]">
          <div className="flex h-28 w-28 items-center justify-center rounded-[2rem] border border-primary/30 bg-gradient-to-br from-primary/25 to-transparent shadow-[0_12px_48px_rgba(255,106,0,0.25)]">
            <Icon size={46} className="text-primary" aria-hidden />
          </div>
          <h1 className="text-2xl font-extrabold text-white">{title}</h1>
          <p className="max-w-xs text-sm leading-7 text-white/65">{body}</p>
        </div>
      </main>

      <div className="relative z-10 mx-auto w-full max-w-md space-y-4">
        <div className="flex items-center justify-center gap-2" role="tablist" aria-label="مراحل معرفی">
          {SLIDES.map((_, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`مرحله ${k + 1}`} onClick={() => setI(k)} className="no-tap-min flex h-8 w-7 items-center justify-center">
              <span className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-primary" : "w-1.5 bg-white/25"}`} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2.5">
          {i > 0 ? (
            <button type="button" onClick={() => setI(i - 1)} className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-4 text-sm font-semibold text-white/85">
              <ArrowRight size={16} aria-hidden /> قبلی
            </button>
          ) : null}
          {last ? (
            <button type="button" onClick={() => finish("/gym-map")} className="btn btn-primary inline-flex min-h-12 flex-1 items-center justify-center gap-2 text-sm font-bold">
              <MapPin size={17} aria-hidden /> پیدا کردن باشگاه‌های نزدیک
            </button>
          ) : (
            <button type="button" onClick={() => setI(i + 1)} className="btn btn-primary inline-flex min-h-12 flex-1 items-center justify-center gap-2 text-sm font-bold">
              بعدی <ArrowLeft size={16} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
