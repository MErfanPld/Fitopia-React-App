/**
 * Subscription activation — Route: /subscriptions/payment
 *
 * Backend contract (Fitopia-API, subscriptions.PurchaseSubscriptionView): POST /subscriptions/purchase/
 * takes {plan_id, use_discount} and creates the subscription immediately — there is NO payment gateway
 * and NO payment-verification endpoint. Therefore:
 *   • paid plans (price > 0) cannot be bought here: no payment is claimed or simulated;
 *   • only genuinely free plans (price === 0) can be activated, and success is shown only after
 *     GET /subscriptions/my/ confirms an active subscription.
 * Enable paid plans only after the backend ships gateway initiation + verified callback.
 */

import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Coins,
  CalendarDays,
  Building2,
  Info,
} from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import apiService from "../services/api";
import type { SubscriptionPlan } from "../types/subscription";
import { isSafeReturnPath } from "../utils/returnTo";

function formatPrice(price: number) {
  return new Intl.NumberFormat("fa-IR").format(Math.max(0, Math.round(price)));
}

interface MySub {
  is_active?: boolean;
  tokens_remaining?: number | null;
}

/** Same eligibility rule used by useUserSubscription / GymAccessTokenPage */
function isActiveSubscription(s: MySub | null | undefined): boolean {
  return Boolean(s && (s.is_active ?? s.tokens_remaining != null));
}

export function PaymentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { plan?: SubscriptionPlan; from?: string } | null;
  const plan = state?.plan ?? null;

  // one key per activation attempt: a double tap / retry cannot create a second subscription
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "activated" | "unconfirmed">("idle");

  useEffect(() => {
    document.title = "FITOPIA | فعال‌سازی اشتراک";
    if (!plan) navigate("/subscriptions", { replace: true });
  }, [plan, navigate]);

  const destination = isSafeReturnPath(state?.from) ? state!.from! : "/subscriptions/history";

  useEffect(() => {
    if (phase !== "activated") return;
    const t = window.setTimeout(() => navigate(destination, { replace: true }), 1800);
    return () => window.clearTimeout(t);
  }, [phase, destination, navigate]);

  if (!plan) {
    return (
      <div className="min-h-dvh bg-[#07070A] home-with-rail flex items-center justify-center">
        <div className="fitopia-loader-ring" aria-label="در حال بارگذاری" />
      </div>
    );
  }

  const isFree = plan.price === 0;

  const activate = async () => {
    if (!isFree || loading) return;
    setLoading(true);
    setError(null);
    try {
      // only fields the backend reads; a free plan never uses a discount
      await apiService.post(
        "/subscriptions/purchase/",
        { plan_id: Number(plan.id), use_discount: false },
        { headers: { "Idempotency-Key": idempotencyKey } },
      );
      // success is claimed only if the backend itself reports an active subscription
      const mine = await apiService.get<MySub>("/subscriptions/my/").catch(() => null);
      setPhase(isActiveSubscription(mine) ? "activated" : "unconfirmed");
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string; data?: { detail?: string; code?: string } };
      // backend: 409 free_plan_already_used · 503 payment_unavailable (paid plans) — show its Persian detail
      setError(
        e?.status === 503
          ? "فعال‌سازی در حال حاضر ممکن نیست."
          : e?.data?.detail || e?.message || "فعال‌سازی انجام نشد.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (phase !== "idle") {
    const ok = phase === "activated";
    return (
      <div className="min-h-dvh bg-[#07070A] text-right home-with-rail">
        <Header />
        <main className="relative z-10 home-shell home-pad flex min-h-[70dvh] items-center justify-center pb-[calc(6.75rem+env(safe-area-inset-bottom))]">
          <div
            role="status"
            className={`mx-auto w-full max-w-md space-y-4 rounded-2xl border bg-[var(--fx-surface-2)] px-6 py-10 text-center ${
              ok ? "border-[#FF6A00]/30" : "border-amber-500/30"
            }`}
          >
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border ${ok ? "border-[#FF6A00]/30 bg-[#FF6A00]/10" : "border-amber-500/30 bg-amber-500/10"}`}>
              {ok ? <CheckCircle2 className="h-8 w-8 text-[#FF6A00]" aria-hidden /> : <Info className="h-8 w-8 text-amber-300" aria-hidden />}
            </div>
            <h2 className="text-xl font-extrabold text-white">{ok ? "اشتراک رایگان فعال شد" : "فعال‌سازی تأیید نشد"}</h2>
            <p className="text-sm leading-relaxed text-white/60">
              {ok
                ? "سرور فعال‌بودن اشتراک را تأیید کرد. در حال انتقال…"
                : "درخواست ارسال شد اما سرور هنوز اشتراک فعالی نشان نمی‌دهد. وضعیت را در تاریخچه‌ی اشتراک بررسی کنید."}
            </p>
            {!ok ? (
              <button type="button" onClick={() => navigate("/subscriptions/history", { replace: true })} className="btn btn-primary min-h-12 w-full text-sm">
                مشاهده تاریخچه اشتراک
              </button>
            ) : null}
          </div>
        </main>
        <BottomNavigation />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#07070A] text-right home-with-rail">
      <Header />

      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4 sm:gap-5">
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF8A4C]"
              aria-label="بازگشت"
            >
              <ArrowRight size={20} aria-hidden />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                {isFree ? "فعال‌سازی اشتراک رایگان" : "خرید اشتراک"}
              </h1>
              <p className="mt-0.5 text-[11px] text-white/60">بررسی پلن انتخاب‌شده</p>
            </div>
          </div>

          <section className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4 sm:p-5">
            <h2 className="text-base font-extrabold leading-snug text-white">{plan.name}</h2>
            {plan.description?.trim() ? <p className="text-xs leading-relaxed text-white/55">{plan.description.trim()}</p> : null}
            <p className="text-2xl font-black tabular-nums text-[#FF6A00]">
              {isFree ? "رایگان" : <>{formatPrice(plan.price)} <span className="text-sm font-semibold text-white/55">تومان</span></>}
            </p>
            <ul className="grid grid-cols-1 gap-2 text-[12px] text-white/70 sm:grid-cols-3">
              <li className="flex items-center gap-2"><Coins size={14} className="text-[#FF6A00]" aria-hidden />{(plan.token_count ?? 0).toLocaleString("fa-IR")} اعتبار ورود</li>
              <li className="flex items-center gap-2"><CalendarDays size={14} className="text-[#FF6A00]" aria-hidden />{(plan.duration_days ?? 0).toLocaleString("fa-IR")} روز</li>
              {(plan.gyms_count ?? 0) > 0 ? (
                <li className="flex items-center gap-2"><Building2 size={14} className="text-[#FF6A00]" aria-hidden />تا {plan.gyms_count.toLocaleString("fa-IR")} باشگاه</li>
              ) : null}
            </ul>
          </section>

          {error ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
              <p className="leading-relaxed">{error}</p>
            </div>
          ) : null}

          {isFree ? (
            <button
              type="button"
              onClick={activate}
              disabled={loading}
              className="btn btn-primary inline-flex min-h-14 w-full items-center justify-center gap-2 text-sm font-bold disabled:opacity-50"
            >
              {loading ? (<><Loader2 size={18} className="animate-spin" aria-hidden /> در حال فعال‌سازی…</>) : "فعال‌سازی اشتراک رایگان"}
            </button>
          ) : (
            <section role="status" className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 sm:p-5">
              <div className="flex items-start gap-2.5">
                <Info size={18} className="mt-0.5 shrink-0 text-amber-300" aria-hidden />
                <div className="space-y-1.5">
                  <h2 className="text-sm font-extrabold text-white">پرداخت آنلاین هنوز فعال نشده است</h2>
                  <p className="text-xs leading-relaxed text-white/60">
                    خرید اشتراک‌های پولی بعد از اتصال به درگاه پرداخت و تأیید تراکنش امکان‌پذیر می‌شود. تا آن زمان هیچ مبلغی دریافت یا اشتراکی فعال نمی‌شود.
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => navigate("/subscriptions", { replace: true })} className="min-h-12 w-full rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.05] text-sm font-semibold text-white/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FF8A4C]">
                بازگشت به پلن‌ها
              </button>
            </section>
          )}
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
}
