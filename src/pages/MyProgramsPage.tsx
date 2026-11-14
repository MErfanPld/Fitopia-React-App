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

interface Base { id: number; title: string; description?: string; year: number; month: number; status: string; coach_name: string; gym_name: string }
interface Training extends Base { exercises: Array<{ id: number; day_of_week: number; exercise_name: string; sets: number; reps: string; rest_seconds?: number; notes?: string }> }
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
    <p className="text-[11px] text-white/55">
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

  const load = useCallback(async () => {
    setError(false);
    try {
      setData((await apiClient.get<Data>("/my-programs/")).data);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { document.title = "FITOPIA | برنامه‌های من"; void load(); }, [load]);

  const list = data ? data[tab] : [];

  return (
    <div className="min-h-dvh bg-[#07070A] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} aria-hidden /></button>
            <div><h1 className="text-lg font-extrabold text-white">برنامه‌های من</h1><p className="text-[11px] text-white/60">برنامه‌هایی که مربی برایتان نوشته است</p></div>
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="نوع برنامه">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-xs font-bold ${tab === id ? "bg-primary text-black" : "border border-white/10 bg-white/[0.04] text-white/75"}`}>
                <Icon size={14} aria-hidden /> {label}
              </button>
            ))}
          </div>

          {!data && !error ? <div className="skeleton h-40 rounded-2xl" aria-busy="true" /> : null}
          {error ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-red-500/20 bg-red-500/5 px-5 py-8 text-center">
              <p className="text-sm font-bold text-white">بارگذاری برنامه‌ها انجام نشد.</p>
              <button type="button" onClick={() => void load()} className="btn btn-primary mx-auto inline-flex min-h-11 items-center gap-2 px-5 text-sm"><RefreshCw size={15} aria-hidden /> تلاش مجدد</button>
            </div>
          ) : null}
          {data && list.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] px-5 py-10 text-center">
              <p className="text-sm font-bold text-white">هنوز برنامه‌ای ثبت نشده است</p>
              <p className="text-xs leading-6 text-white/55">وقتی مربی شما در باشگاه برنامه بنویسد، اینجا نمایش داده می‌شود. مربی باید شمارهٔ موبایل شما را در فهرست شاگردانش ثبت کند.</p>
            </div>
          ) : null}

          {data && tab === "training" ? data.training.map((p) => (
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
                          <div className="flex items-center justify-between gap-2 text-sm"><span className="font-semibold text-white">{e.exercise_name}</span><span className="shrink-0 text-xs text-white/70">{fa(e.sets)} ست × {fa(e.reps)}</span></div>
                          {e.rest_seconds ? <p className="text-[11px] text-white/50">استراحت {fa(e.rest_seconds)} ثانیه</p> : null}
                          {e.notes ? <p className="text-[11px] text-white/55">{e.notes}</p> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </article>
          )) : null}

          {data && tab === "diet" ? data.diet.map((p) => (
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

          {data && tab === "supplements" ? data.supplements.map((p) => (
            <article key={p.id} className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
              <div className="space-y-1"><h2 className="text-base font-extrabold text-white">{p.title}</h2><Meta p={p} /></div>
              <ul className="space-y-1.5">
                {p.items.map((it) => (
                  <li key={it.id} className="rounded-xl bg-white/[0.04] px-3 py-2 text-sm">
                    <span className="font-semibold text-white">{it.name}</span>
                    <span className="text-xs text-white/65">{[it.dosage, it.timing].filter(Boolean).length ? ` — ${[it.dosage, it.timing].filter(Boolean).join(" · ")}` : ""}</span>
                    {it.notes ? <p className="text-[11px] text-white/55">{it.notes}</p> : null}
                  </li>
                ))}
              </ul>
            </article>
          )) : null}
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
