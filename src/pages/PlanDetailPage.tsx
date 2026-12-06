/**
 * Plan details — Route: /subscriptions/:planId (direct navigation / refresh safe).
 * API: GET /subscriptions/plans/<id>/ · GET /gym/?plan=<id> (included gyms) · POST /subscriptions/purchase/
 */

import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Building2, CalendarDays, Coins, CreditCard, Loader2, MapPin, RefreshCw } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import apiClient from "../services/apiClient";
import { usePurchasePlan } from "../hooks/usePurchasePlan";
import type { SubscriptionPlan } from "../types/subscription";

interface PlanGym { id: number; name: string; address?: string }

function toList<T>(d: unknown): T[] {
  if (Array.isArray(d)) return d as T[];
  const r = (d as { results?: unknown })?.results;
  return Array.isArray(r) ? (r as T[]) : [];
}

export function PlanDetailPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const id = Number(planId);
  const valid = Number.isInteger(id) && id > 0;
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [gyms, setGyms] = useState<PlanGym[]>([]);
  const [state, setState] = useState<"loading" | "ok" | "notfound" | "error">(valid ? "loading" : "notfound");
  const { purchase, loading: buying, error: buyError } = usePurchasePlan();

  const load = useCallback(async () => {
    if (!valid) return;
    setState("loading");
    try {
      const p = await apiClient.get<SubscriptionPlan>(`/subscriptions/plans/${id}/`);
      if (!p.data || p.data.is_active === false) {
        setState("notfound");
        return;
      }
      setPlan(p.data);
      setState("ok");
      apiClient.get(`/gym/`, { params: { plan: id } }).then((r) => setGyms(toList<PlanGym>(r.data))).catch(() => setGyms([]));
    } catch (e) {
      setState((e as { response?: { status?: number } }).response?.status === 404 ? "notfound" : "error");
    }
  }, [id, valid]);

  useEffect(() => {
    document.title = "FITOPIA | جزئیات اشتراک";
    void load();
  }, [load]);

  const price = plan ? (plan.price === 0 ? "رایگان" : `${plan.price.toLocaleString("fa-IR")} تومان`) : "";

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate("/subscriptions")} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت به اشتراک‌ها">
              <ArrowRight size={20} aria-hidden />
            </button>
            <h1 className="fx-page-title font-extrabold">جزئیات اشتراک</h1>
          </div>

          {state === "loading" ? <div className="skeleton h-64 rounded-2xl" aria-busy="true" aria-label="در حال بارگذاری" /> : null}
          {state === "notfound" ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-white/10 bg-[var(--fx-surface-2)] px-5 py-10 text-center">
              <AlertCircle className="mx-auto h-9 w-9 text-white/40" aria-hidden />
              <p className="text-sm font-bold text-white">این اشتراک وجود ندارد یا دیگر فعال نیست.</p>
              <button type="button" onClick={() => navigate("/subscriptions", { replace: true })} className="btn btn-primary min-h-12 px-6 text-sm">مشاهده اشتراک‌ها</button>
            </div>
          ) : null}
          {state === "error" ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-10 text-center">
              <p className="text-sm font-bold text-white">خطا در بارگذاری اشتراک</p>
              <button type="button" onClick={() => void load()} className="btn btn-primary mx-auto inline-flex min-h-12 items-center gap-2 px-6 text-sm"><RefreshCw size={16} aria-hidden /> تلاش مجدد</button>
            </div>
          ) : null}

          {state === "ok" && plan ? (
            <>
              <section className="space-y-3 rounded-2xl border border-[var(--fx-border-strong)] bg-[var(--fx-surface-2)] p-5">
                <h2 className="text-xl font-extrabold text-white">{plan.name}</h2>
                {plan.description?.trim() ? <p className="whitespace-pre-line text-sm leading-7 text-white/65">{plan.description.trim()}</p> : null}
                <p className="text-3xl font-black tabular-nums text-primary">{price}</p>
                <ul className="grid grid-cols-1 gap-2 text-sm text-white/80 sm:grid-cols-3">
                  <li className="flex items-center gap-2"><Coins size={15} className="text-primary" aria-hidden />{(plan.token_count ?? 0).toLocaleString("fa-IR")} اعتبار ورود</li>
                  <li className="flex items-center gap-2"><CalendarDays size={15} className="text-primary" aria-hidden />{(plan.duration_days ?? 0).toLocaleString("fa-IR")} روز اعتبار</li>
                  <li className="flex items-center gap-2"><Building2 size={15} className="text-primary" aria-hidden />{(gyms.length || plan.gyms_count || 0).toLocaleString("fa-IR")} باشگاه</li>
                </ul>
                <p className="text-[10.5px] leading-relaxed text-white/60">رشته‌های هر باشگاه را در صفحه‌ی همان باشگاه ببینید؛ اشتراک بر اساس باشگاه‌ها محدود می‌شود، نه رشته.</p>
              </section>

              {gyms.length > 0 ? (
                <section className="space-y-2 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4" aria-label="باشگاه‌های اشتراک">
                  <h3 className="text-sm font-bold text-white">باشگاه‌های این اشتراک</h3>
                  <ul className="space-y-1.5">
                    {gyms.slice(0, 5).map((g) => (
                      <li key={g.id}><button type="button" onClick={() => navigate(`/gym/${g.id}`)} className="min-h-11 w-full text-right text-sm text-white/80 hover:text-white">{g.name}</button></li>
                    ))}
                  </ul>
                  {gyms.length > 5 ? <p className="text-[10.5px] text-white/60">و {(gyms.length - 5).toLocaleString("fa-IR")} باشگاه دیگر</p> : null}
                </section>
              ) : null}

              <button type="button" onClick={() => navigate(`/gym-map?plan=${plan.id}`)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] text-sm font-semibold text-white">
                <MapPin size={16} className="text-primary" aria-hidden /> مشاهده باشگاه‌های این اشتراک
              </button>

              {buyError ? (
                <div role="alert" className="flex items-start gap-2 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-4 py-3 text-sm text-[var(--fx-danger)]">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden /><p>{buyError}</p>
                </div>
              ) : null}
              <button type="button" disabled={buying} aria-busy={buying} onClick={() => void purchase(plan.id)} className="btn btn-primary inline-flex min-h-14 w-full items-center justify-center gap-2 text-sm font-bold disabled:opacity-60">
                {buying ? (<><Loader2 size={18} className="animate-spin" aria-hidden /> در حال انتقال…</>) : plan.price === 0 ? "فعال‌سازی رایگان" : (<><CreditCard size={17} aria-hidden /> خرید اشتراک</>)}
              </button>
            </>
          ) : null}
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
