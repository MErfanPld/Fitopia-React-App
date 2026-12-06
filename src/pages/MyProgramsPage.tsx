/**
 * My programs — Route: /my-programs
 * Training plan, diet and supplements written by the user's coach (GET /my-programs/). Read-only.
 * Programs appear when the coach has the user as a student linked to this Fitopia account.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Dumbbell, Pill, RefreshCw, Utensils } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import apiClient from "../services/apiClient";
import { coachingService, errorText, type ExerciseInfo } from "../services/coachingService";
import { Sheet } from "../components/coaching/Sheet";

interface Base { id: number; title: string; description?: string; year: number; month: number; status: string; coach_name: string; gym_name: string }
interface Training extends Base { exercises: Array<{ id: number; day_of_week: number; exercise?: number | null; exercise_name: string; exercise_image?: string | null; sets: number; reps: string; weight_kg?: string | null; tempo?: string; rest_seconds?: number; notes?: string }> }
interface Diet extends Base { daily_calories?: number | null; meals: Array<{ id: number; meal_type: string; items: string; calories?: number | null }> }
interface Supp extends Base { items: Array<{ id: number; name: string; dosage?: string; timing?: string; notes?: string }> }
interface Data { training: Training[]; diet: Diet[]; supplements: Supp[] }

const DAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const MEALS: Record<string, string> = { breakfast: "صبحانه", snack1: "میان‌وعده ۱", lunch: "ناهار", snack2: "میان‌وعده ۲", dinner: "شام", snack3: "میان‌وعده ۳" };
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
const TABS = [
  { id: "training", label: "برنامهٔ تمرینی", Icon: Dumbbell },
  { id: "diet", label: "رژیم غذایی", Icon: Utensils },
  { id: "supplements", label: "مکمل", Icon: Pill },
] as const;

function Meta({ p }: { p: Base }) {
  return (
    <p className="text-[10.5px] text-white/55">
      مربی: {p.coach_name || "—"} · {p.gym_name || "—"} · {fa(p.year)}/{fa(p.month)}
      {p.status === "completed" ? " · تمام‌شده" : ""}
    </p>
  );
}

export function MyProgramsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("training");
  const [showDone, setShowDone] = useState(false);
  const [ex, setEx] = useState<{ id: number; info: ExerciseInfo | null; err?: string } | null>(null);
  const openEx = (id: number) => {
    setEx({ id, info: null });
    coachingService.exercise(id).then((info) => setEx({ id, info })).catch((e) => setEx({ id, info: null, err: errorText(e) }));
  };

  const load = useCallback(async () => {
    setError(false);
    try {
      setData((await apiClient.get<Data>("/my-programs/")).data);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { document.title = "FITOPIA | برنامه‌های من"; void load(); }, [load]);

  const all: Base[] = data ? data[tab] : [];
  const list = all.filter((p) => (showDone ? p.status === "completed" : p.status !== "completed"));
  const doneCount = all.filter((p) => p.status === "completed").length;

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} aria-hidden /></button>
            <div><h1 className="fx-page-title font-extrabold">برنامه‌های من</h1><p className="text-[10.5px] text-white/60">برنامه‌هایی که مربی برایتان نوشته است</p></div>
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="نوع برنامه">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${tab === id ? "bg-primary text-black" : "border border-white/10 bg-white/[0.04] text-white/75"}`}>
                <Icon size={14} aria-hidden /> {label}
              </button>
            ))}
          </div>

          {doneCount ? (
            <div className="flex gap-1.5 text-xs">
              <button type="button" onClick={() => setShowDone(false)} className={`min-h-9 rounded-full px-3 font-bold ${!showDone ? "bg-white text-black" : "bg-white/[0.06] text-white/70"}`}>برنامه‌های فعلی</button>
              <button type="button" onClick={() => setShowDone(true)} className={`min-h-9 rounded-full px-3 font-bold ${showDone ? "bg-white text-black" : "bg-white/[0.06] text-white/70"}`}>تاریخچه ({fa(doneCount)})</button>
            </div>
          ) : null}
          {!data && !error ? <div className="skeleton h-40 rounded-2xl" aria-busy="true" /> : null}
          {error ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-8 text-center">
              <p className="text-sm font-bold text-white">بارگذاری برنامه‌ها انجام نشد.</p>
              <button type="button" onClick={() => void load()} className="btn btn-primary mx-auto inline-flex min-h-11 items-center gap-2 px-5 text-sm"><RefreshCw size={15} aria-hidden /> تلاش مجدد</button>
            </div>
          ) : null}
          {data && list.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] px-5 py-10 text-center">
              <p className="text-sm font-bold text-white">هنوز برنامه‌ای ثبت نشده است</p>
              <p className="text-xs leading-6 text-white/55">{showDone ? "برنامهٔ تمام‌شده‌ای ندارید." : "وقتی مربی برایتان برنامه بنویسد، اینجا نمایش داده می‌شود. از «مربیان» یک مربی انتخاب کنید و درخواست برنامه بدهید."}</p>
              {!showDone ? <button type="button" onClick={() => navigate("/coaches")} className="mx-auto mt-2 min-h-11 rounded-2xl bg-[var(--fx-brand)] px-5 text-sm font-extrabold text-black">مشاهدهٔ مربیان</button> : null}
            </div>
          ) : null}

          {data && tab === "training" ? (list as Training[]).map((p) => (
            <article key={p.id} className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
              <div className="space-y-1"><h2 className="text-base font-extrabold text-white">{p.title}</h2><Meta p={p} /></div>
              {p.description ? <p className="whitespace-pre-line text-[13px] leading-7 text-white/70">{p.description}</p> : null}
              {DAYS.map((d, i) => {
                const ex = p.exercises.filter((e) => e.day_of_week === i);
                if (!ex.length) return null;
                return (
                  <div key={d} className="space-y-1.5">
                    <p className="text-xs font-bold text-primary">{d}</p>
                    <ul className="space-y-1.5">
                      {ex.map((e) => (
                        <li key={e.id} className="rounded-xl bg-white/[0.04] px-3 py-2">
                          <button type="button" disabled={!e.exercise} onClick={() => e.exercise && openEx(e.exercise)} className="flex w-full items-center gap-2.5 text-right text-sm">
                            {e.exercise_image ? <img src={e.exercise_image} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-lg bg-white object-cover" /> : null}
                            <span className="min-w-0 flex-1 font-semibold text-white">{e.exercise_name}{e.exercise ? <span className="block text-[10.5px] font-normal text-[var(--fx-brand-light)]">نحوهٔ اجرا ←</span> : null}</span>
                            <span className="shrink-0 text-xs text-white/70">{fa(e.sets)} ست × {fa(e.reps)}</span>
                          </button>
                          {e.rest_seconds || e.weight_kg || e.tempo ? <p className="mt-1 text-[10.5px] text-white/50">{[e.weight_kg ? `وزنه ${fa(Number(e.weight_kg))} کیلو` : "", e.rest_seconds ? `استراحت ${fa(e.rest_seconds)} ثانیه` : "", e.tempo ? `تمپو ${e.tempo}` : ""].filter(Boolean).join("، ")}</p> : null}
                          {e.notes ? <p className="text-[10.5px] text-white/55">{e.notes}</p> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </article>
          )) : null}

          {data && tab === "diet" ? (list as Diet[]).map((p) => (
            <article key={p.id} className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
              <div className="space-y-1"><h2 className="text-base font-extrabold text-white">{p.title}</h2><Meta p={p} /></div>
              {p.daily_calories ? <p className="text-xs text-white/70">کالری روزانه: {fa(p.daily_calories)}</p> : null}
              {p.description ? <p className="whitespace-pre-line text-[13px] leading-7 text-white/70">{p.description}</p> : null}
              <ul className="space-y-1.5">
                {p.meals.map((m) => (
                  <li key={m.id} className="rounded-xl bg-white/[0.04] px-3 py-2">
                    <p className="flex justify-between text-xs font-bold text-primary"><span>{MEALS[m.meal_type] ?? m.meal_type}</span>{m.calories ? <span className="text-white/60">{fa(m.calories)} کالری</span> : null}</p>
                    <p className="whitespace-pre-line text-[13px] leading-6 text-white/80">{m.items}</p>
                  </li>
                ))}
              </ul>
            </article>
          )) : null}

          {data && tab === "supplements" ? (list as Supp[]).map((p) => (
            <article key={p.id} className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
              <div className="space-y-1"><h2 className="text-base font-extrabold text-white">{p.title}</h2><Meta p={p} /></div>
              <ul className="space-y-1.5">
                {p.items.map((it) => (
                  <li key={it.id} className="rounded-xl bg-white/[0.04] px-3 py-2 text-sm">
                    <span className="font-semibold text-white">{it.name}</span>
                    <span className="text-xs text-white/65">{[it.dosage, it.timing].filter(Boolean).length ? ` — ${[it.dosage, it.timing].filter(Boolean).join(" · ")}` : ""}</span>
                    {it.notes ? <p className="text-[10.5px] text-white/55">{it.notes}</p> : null}
                  </li>
                ))}
              </ul>
            </article>
          )) : null}
        </div>
      </main>
      <Sheet open={!!ex} onClose={() => setEx(null)} title={ex?.info ? ex.info.name_fa || ex.info.name : "نحوهٔ اجرای حرکت"}>
        {ex?.err ? <p className="text-sm text-[var(--fx-danger)]">{ex.err}</p> : null}
        {ex && !ex.info && !ex.err ? <div className="skeleton h-48 rounded-2xl" aria-busy="true" /> : null}
        {ex?.info ? <ExerciseDetail x={ex.info} /> : null}
      </Sheet>
      <BottomNavigation />
    </div>
  );
}

function ExerciseDetail({ x }: { x: ExerciseInfo }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (x.images.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % x.images.length), 900);
    return () => clearInterval(t);
  }, [x.images.length]);
  return (
    <div className="space-y-3">
      {x.images.length ? <div className="ex-frames">{x.images.slice(0, 2).map((src, k) => <img key={src} src={src} alt={k === 0 ? x.name : ""} style={{ opacity: k === i ? 1 : 0 }} />)}</div> : null}
      {x.name_en && x.name_fa ? <p dir="ltr" className="text-right text-xs text-white/45">{x.name_en}</p> : null}
      <div className="flex flex-wrap gap-1.5 text-[10.5px]">
        {x.primary_muscle ? <span className="rounded-full bg-[var(--fx-brand)]/15 px-2.5 py-1 text-[var(--fx-brand-light)]">{x.primary_muscle}</span> : null}
        {x.equipment ? <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-white/75">{x.equipment}</span> : null}
        {x.level ? <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-white/75">{x.level}</span> : null}
      </div>
      {x.target_muscles.length ? <p className="text-xs text-white/70"><b className="text-white">عضلات اصلی:</b> {x.target_muscles.join("، ")}</p> : null}
      {x.secondary_muscles.length ? <p className="text-xs text-white/55"><b>عضلات کمکی:</b> {x.secondary_muscles.join("، ")}</p> : null}
      {x.steps.length ? (
        <div>
          <p className="mb-1 text-sm font-extrabold text-white">اجرای صحیح</p>
          <ol dir={x.instructions_lang === "en" ? "ltr" : "rtl"} className={`list-decimal space-y-1 ps-5 text-[13px] leading-7 text-white/75 ${x.instructions_lang === "en" ? "text-left" : ""}`}>
            {x.steps.map((s, k) => <li key={k}>{s}</li>)}
          </ol>
          {x.instructions_lang === "en" ? <p className="mt-1 text-[10.5px] text-white/40">متن راهنما از منبع (انگلیسی) است.</p> : null}
        </div>
      ) : x.instructions ? <p className="whitespace-pre-line text-[13px] leading-7 text-white/75">{x.instructions}</p> : null}
      {x.video_url ? <a href={x.video_url} target="_blank" rel="noreferrer" className="inline-block text-sm font-bold text-[var(--fx-brand-light)]">مشاهدهٔ ویدیو</a> : null}
    </div>
  );
}
