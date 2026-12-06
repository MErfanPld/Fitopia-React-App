/**
 * Subscriptions marketplace — plan discovery + purchase
 * Route: /subscriptions
 * API: useSubscriptionPlans + useUserSubscription (real data only)
 */

import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  RefreshCw,
  ChevronDown,
  Ticket,
  CreditCard,
  Sparkles,
} from "lucide-react";
import { useSubscriptionPlans } from "../hooks/useSubscriptionPlans";
import { useUserSubscription } from "../hooks/useUserSubscription";
import { useSubscriptionHistory } from "../hooks/useSubscriptionHistory";
import HistoryItem from "../components/subscription/HistoryItem";
import PlanCard from "../components/subscription/PlanCard";
import PlanCardSkeleton from "../components/subscription/PlanCardSkeleton";
import { BottomNavigation } from "../components/BottomNavigation";
import { Header } from "../components/Header";

const FAQ_ITEMS = [
  {
    q: "اعتبار چگونه کار می‌کند؟",
    a: "هر ورود به باشگاه معادل یک اعتبار ورود است. یک اعتبار برای همه باشگاه‌های قابل دسترس اشتراک شما معتبر است.",
  },
  {
    q: "آیا اعتبار منقضی می‌شود؟",
    a: "بله، اعتبارهای هر اشتراک معمولاً هم‌زمان با پایان اشتراک منقضی می‌شوند. جزئیات هر اشتراک را روی کارت ببین.",
  },
  {
    q: "چطور وارد باشگاه شویم؟",
    a: "از صفحه اعتبار یک اعتبار ورود صادر کن و QR یا کد آن را در پذیرش باشگاه نشان بده.",
  },
];

function daysLabel(days: number | string | null | undefined): number | null {
  if (days == null) return null;
  const n = typeof days === "string" ? parseInt(days, 10) : days;
  return Number.isFinite(n) ? n : null;
}

export default function Subscriptions() {
  const navigate = useNavigate();
  const fromState = (useLocation().state as { from?: string } | null)?.from;
  const [sp, setSp] = useSearchParams();
  const gymParam = Number(sp.get("gym"));
  const gymFilter = Number.isInteger(gymParam) && gymParam > 0 ? gymParam : null;
  const { plans, loading, error, refetch } = useSubscriptionPlans(gymFilter);
  const { subscription, loading: subLoading, hasSubscription } = useUserSubscription();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const { history, loading: historyLoading, error: historyError } = useSubscriptionHistory();
  const reserved = subscription?.reserved ?? [];

  const remainingDays = daysLabel(subscription?.days_remaining);

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />

      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 sm:gap-6 lg:max-w-4xl xl:max-w-5xl">
          <section className="space-y-1 pt-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-right">
                <h1 className="fx-page-title font-extrabold tracking-tight">
                  اشتراک‌ها
                </h1>
                <p className="mt-0.5 text-xs text-white/60 sm:text-sm leading-relaxed">
                  اشتراک مناسب خودت را انتخاب کن و به باشگاه‌ها دسترسی بگیر
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/gym-access/tokens")}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/80 hover:bg-white/[0.07] transition-colors"
                aria-label="اعتبار ورود"
              >
                <Ticket size={15} className="text-primary" aria-hidden />
                اعتبار
              </button>
            </div>
          </section>

          {!subLoading && hasSubscription && subscription ? (
            <section
              className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/[0.12] to-[var(--fx-surface)] p-4 sm:p-5"
              aria-label="اشتراک فعال"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -left-6 top-0 h-24 w-24 rounded-full bg-primary/20 blur-3xl"
              />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--fx-brand)]/15 px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-brand-light)]">
                  <Sparkles size={11} aria-hidden />
                  اشتراک فعال
                </span>
                {remainingDays != null ? (
                  <span className="text-xs font-semibold text-primary">
                    {remainingDays > 0
                      ? `${remainingDays.toLocaleString("fa-IR")} روز باقی‌مانده`
                      : "امروز آخرین روز"}
                  </span>
                ) : null}
              </div>
              <h2 className="relative z-10 mt-2 text-base font-extrabold text-white">
                {subscription.plan_name || "اشتراک فیتوپیا"}
              </h2>
              <div className="relative z-10 mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-xl bg-black/25 px-3 py-2">
                  <p className="text-[10.5px] text-white/60">اعتبار باقی‌مانده</p>
                  <p className="text-sm font-black text-white tabular-nums">
                    {(subscription.tokens_remaining ?? 0).toLocaleString("fa-IR")}
                    <span className="text-[10.5px] font-medium text-white/60">
                      {" "}
                      / {(subscription.tokens_total ?? 0).toLocaleString("fa-IR")}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-black/25 px-3 py-2">
                  <p className="text-[10.5px] text-white/60">مصرف‌شده</p>
                  <p className="text-sm font-black text-white tabular-nums">
                    {(subscription.tokens_used ?? 0).toLocaleString("fa-IR")}
                  </p>
                </div>
                {subscription.end_date ? (
                  <div className="rounded-xl bg-black/25 px-3 py-2 col-span-2 sm:col-span-1">
                    <p className="text-[10.5px] text-white/60">تاریخ پایان</p>
                    <p className="text-sm font-bold text-white/90" dir="ltr">
                      {new Date(subscription.end_date).toLocaleDateString("fa-IR")}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {!subLoading && reserved.length > 0 ? (
            <section className="space-y-2" aria-label="اشتراک‌های رزروشده">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-white">
                <span className="inline-block h-4 w-1 rounded-full bg-primary-container" aria-hidden />
                اشتراک‌های رزروشده
              </h2>
              <p className="text-xs leading-relaxed text-white/60">بعد از پایان یا اتمام اعتبار اشتراک فعلی، به‌ترتیب خودکار فعال می‌شوند و مدت هر کدام از همان لحظه شروع می‌شود.</p>
              <ul className="space-y-2">
                {reserved.map((r, i) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--fx-border-default)] bg-[var(--fx-surface)] p-3.5">
                    <div className="min-w-0 text-right">
                      <p className="truncate text-sm font-bold text-white">{r.plan_name}</p>
                      <p className="mt-0.5 text-[10.5px] text-white/60">
                        {(r.tokens_total ?? 0).toLocaleString("fa-IR")} اعتبار · {(r.duration_days ?? 0).toLocaleString("fa-IR")} روز
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[var(--fx-surface-raised)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-text-tertiary)]">نوبت {(i + 1).toLocaleString("fa-IR")}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {gymFilter ? (
            <div role="status" className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-[13px] font-semibold text-primary">
              <span>اشتراک‌های شامل این باشگاه</span>
              <button type="button" className="min-h-11 px-2 underline underline-offset-4" onClick={() => setSp({}, { replace: true })}>همهٔ اشتراک‌ها</button>
            </div>
          ) : null}

          <section aria-label="اشتراک‌ها">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-white">
                <span className="inline-block h-4 w-1 rounded-full bg-primary-container" aria-hidden />
                <CreditCard size={15} className="text-primary" aria-hidden />
                اشتراک‌ها
              </h2>
              {!loading && !error && plans.length > 0 ? (
                <span className="text-[10.5px] text-white/60">
                  {plans.length.toLocaleString("fa-IR")} اشتراک
                </span>
              ) : null}
            </div>

            {error ? (
              <div className="rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-10 text-center space-y-3">
                <AlertCircle className="mx-auto h-9 w-9 text-[var(--fx-danger)]" aria-hidden />
                <p className="text-sm font-semibold text-white">خطا در بارگذاری اشتراک‌ها</p>
                <p className="text-xs text-white/50 max-w-xs mx-auto">{error}</p>
                <button
                  type="button"
                  onClick={refetch}
                  className="btn btn-primary mx-auto mt-1 inline-flex min-h-11 items-center gap-2 px-5 text-sm"
                >
                  <RefreshCw size={16} aria-hidden />
                  تلاش مجدد
                </button>
              </div>
            ) : null}

            {loading ? (
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                aria-busy="true"
                aria-label="در حال بارگذاری اشتراک‌ها"
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <PlanCardSkeleton key={i} />
                ))}
              </div>
            ) : null}

            {!loading && !error && plans.length === 0 ? (
              <div className="rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] px-5 py-12 text-center space-y-2">
                <CreditCard className="mx-auto h-10 w-10 text-white/25" strokeWidth={1.5} aria-hidden />
                <p className="text-base font-bold text-white">اشتراکی موجود نیست</p>
                <p className="text-sm text-white/50">به‌زودی اشتراک‌های جدید اضافه می‌شوند.</p>
              </div>
            ) : null}

            {!loading && !error && plans.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {plans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    onSelect={(p) => navigate(`/subscriptions/${p.id}`, { state: { from: fromState } })}
                  />
                ))}
              </div>
            ) : null}
          </section>

          <section className="space-y-3" aria-label="تاریخچهٔ اشتراک‌ها">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-white">
              <span className="inline-block h-4 w-1 rounded-full bg-primary-container" aria-hidden />
              تاریخچهٔ اشتراک‌ها
            </h2>
            {historyLoading ? <div className="skeleton h-20 rounded-2xl" aria-busy="true" /> : null}
            {!historyLoading && historyError ? <p className="text-xs text-[var(--fx-danger)]" role="alert">تاریخچه بارگذاری نشد.</p> : null}
            {!historyLoading && !historyError && history.length === 0 ? <p className="text-xs text-white/60">هنوز اشتراکی نخریده‌اید.</p> : null}
            {!historyLoading && !historyError && history.length > 0 ? (
              <div className="space-y-2">
                {history.map((h) => <HistoryItem key={h.id} item={h} isActive={h.status === "active"} />)}
              </div>
            ) : null}
          </section>

          <section className="space-y-3" aria-label="سوالات متداول">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-white">
              <span className="inline-block h-4 w-1 rounded-full bg-primary-container" aria-hidden />
              سوالات متداول
            </h2>
            <div className="space-y-2">
              {FAQ_ITEMS.map((item, i) => {
                const open = openFaq === i;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)]"
                  >
                    <button
                      type="button"
                      className="flex w-full min-h-12 items-center justify-between gap-3 px-4 py-3 text-right"
                      onClick={() => setOpenFaq(open ? null : i)}
                      aria-expanded={open}
                    >
                      <span className="text-sm font-semibold text-white/90">{item.q}</span>
                      <ChevronDown
                        size={18}
                        className={`shrink-0 text-white/60 transition-transform ${open ? "rotate-180" : ""}`}
                        aria-hidden
                      />
                    </button>
                    {open ? (
                      <p className="px-4 pb-4 text-[13px] leading-relaxed text-white/55">
                        {item.a}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <BottomNavigation />

    </div>
  );
}
