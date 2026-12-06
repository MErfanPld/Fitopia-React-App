/**
 * Membership hero — brand gradient card (Design System: brand/light → brand → deep brand).
 * Layout follows the board: plan + active badge, credit CTA with buy button, remaining stats.
 */

import { useNavigate } from "react-router-dom";
import { QrCode, Plus, ChevronLeft, CreditCard } from "lucide-react";
import { useUserSubscription } from "../../hooks/useUserSubscription";
import { useTokens } from "../../hooks/useTokens";

function daysLabel(days: number | string | undefined): number | null {
  if (days === undefined || days === null || days === "") return null;
  const n = typeof days === "string" ? parseInt(days, 10) : days;
  return Number.isFinite(n) ? n : null;
}

export function MembershipHero() {
  const navigate = useNavigate();
  const { subscription, loading: subLoading, hasSubscription, isStacked } =
    useUserSubscription();
  const { activeCount, loading: tokLoading } = useTokens();

  if (subLoading || tokLoading) {
    return (
      <section aria-busy="true" className="w-full">
        <div className="skeleton h-[13.5rem] w-full rounded-[var(--fx-radius-hero)]" />
      </section>
    );
  }

  if (!hasSubscription || !subscription) {
    return (
      <section className="fx-card relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] p-4 text-right">
        <p className="fx-caption">اشتراک شما</p>
        <h2 className="fx-title mt-2 font-extrabold leading-snug text-[var(--fx-text-primary)]">
          هنوز اشتراک فعالی نداری
        </h2>
        <p className="fx-body mt-2 leading-relaxed">
          با تهیه اشتراک به باشگاه‌ها و اعتبار دسترسی وصل شو.
        </p>
        <button
          type="button"
          onClick={() => navigate("/subscriptions")}
          className="btn btn-primary mt-4 min-h-12 w-full"
        >
          مشاهده اشتراک‌ها
        </button>
      </section>
    );
  }

  const days = daysLabel(subscription.days_remaining);
  const planName = subscription.plan_name || "اشتراک فیتوپیا";
  const statusActive = subscription.is_active && subscription.status === "active";
  const tokensRem =
    subscription.tokens_remaining !== undefined && subscription.tokens_remaining !== null
      ? Number(subscription.tokens_remaining)
      : null;
  const tokensTotal =
    subscription.tokens_total !== undefined && subscription.tokens_total !== null
      ? Number(subscription.tokens_total)
      : null;

  const tokenProgress =
    tokensRem !== null && tokensTotal !== null && tokensTotal > 0
      ? Math.min(100, Math.max(0, (tokensRem / tokensTotal) * 100))
      : null;

  const dayProgress =
    days !== null && subscription.start_date && subscription.end_date
      ? (() => {
          const start = new Date(subscription.start_date).getTime();
          const end = new Date(subscription.end_date).getTime();
          const now = Date.now();
          if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
          return Math.min(100, Math.max(0, ((end - now) / (end - start)) * 100));
        })()
      : null;

  return (
    <section
      className="fx-membership-gradient relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] p-3.5 text-right shadow-[0_16px_38px_rgba(0,0,0,0.38)]"
      aria-label="وضعیت اشتراک"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -start-8 -top-12 h-44 w-44 rounded-[999px] bg-white/30 blur-3xl"
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold text-[var(--fx-text-on-brand)]/70">
            اشتراک شما
          </p>
          <h2 className="mt-1 flex items-baseline gap-1 text-[20px] font-extrabold leading-tight text-[var(--fx-text-on-brand)]">
            <span className="truncate">{planName}</span>
            {isStacked ? (
              <span className="shrink-0 text-[10.5px] font-bold opacity-60">· چند پلن</span>
            ) : null}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/25 bg-[var(--fx-canvas)]/15 text-[var(--fx-text-on-brand)]">
            <CreditCard size={17} strokeWidth={2} aria-hidden />
          </span>
          {statusActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-[var(--fx-radius-pill)] bg-[var(--fx-canvas)]/85 px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-text-primary)]">
              <span className="h-1.5 w-1.5 rounded-[999px] bg-[var(--fx-success)]" aria-hidden />
              فعال
            </span>
          ) : (
            <span className="inline-flex items-center rounded-[var(--fx-radius-pill)] bg-[var(--fx-canvas)]/50 px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-text-primary)]/85">
              {subscription.status === "expired" ? "منقضی" : "غیرفعال"}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-stretch gap-3">
        <button
          type="button"
          onClick={() => navigate("/gym-access/tokens")}
          className="flex min-h-[3.9rem] flex-1 items-center gap-2.5 rounded-[var(--fx-radius-card)] border border-white/10 bg-[var(--fx-canvas)] px-2.5 py-2 text-right shadow-[0_10px_24px_rgba(0,0,0,0.3)] active:scale-[0.99] transition-transform"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--fx-white)] text-[var(--fx-canvas)]">
            <QrCode size={20} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-extrabold leading-tight text-[var(--fx-white)]">
              دریافت کد اعتبار
            </span>
            <span className="mt-1 block truncate text-[10.5px] font-medium leading-tight text-[var(--fx-white)] opacity-60">
              نمایش کد ورود باشگاه
            </span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[999px] border border-white/20 bg-white/10 text-[var(--fx-white)]">
            <ChevronLeft size={16} aria-hidden />
          </span>
        </button>

        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate("/subscriptions")}
            className="flex h-14 w-14 items-center justify-center rounded-[999px] border border-white/25 bg-white/20 text-[var(--fx-text-on-brand)] backdrop-blur-sm active:scale-95 transition-transform"
            aria-label="خرید اشتراک"
          >
            <Plus size={24} strokeWidth={2.2} aria-hidden />
          </button>
          <span className="whitespace-nowrap text-[10.5px] font-bold leading-none text-[var(--fx-text-on-brand)]/85">
            خرید اشتراک
          </span>
        </div>
      </div>

      <div className="relative z-10 mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-[var(--fx-radius-card)] border border-white/15 bg-[var(--fx-canvas)]/25 px-3 py-2.5 backdrop-blur-[2px]">
          <p className="text-[10.5px] font-semibold text-[var(--fx-text-primary)]/80">
            روز باقی‌مانده
          </p>
          <p className="mt-1 flex items-baseline gap-1 text-[var(--fx-text-primary)]">
            <span className="fx-display leading-none">
              {days !== null ? Math.max(0, days).toLocaleString("fa-IR") : "—"}
            </span>
            {days !== null ? (
              <span className="text-[10.5px] font-bold opacity-80">روز</span>
            ) : null}
          </p>
          {dayProgress !== null ? (
            <div className="mt-2 h-1 w-full overflow-hidden rounded-[999px] bg-white/25">
              <div
                className="h-full rounded-[999px] bg-[var(--fx-white)]"
                style={{ width: `${dayProgress}%` }}
              />
            </div>
          ) : null}
        </div>

        <div className="rounded-[var(--fx-radius-card)] border border-white/15 bg-[var(--fx-canvas)]/25 px-3 py-2.5 backdrop-blur-[2px]">
          <p className="text-[10.5px] font-semibold text-[var(--fx-text-primary)]/80">
            اعتبار باقی‌مانده
          </p>
          <p className="mt-1 flex items-baseline gap-1 text-[var(--fx-text-primary)]">
            <span className="fx-display leading-none">
              {tokensRem !== null ? Math.max(0, tokensRem).toLocaleString("fa-IR") : "—"}
            </span>
            {tokensTotal !== null ? (
              <span className="text-[10.5px] font-bold opacity-80">
                از {tokensTotal.toLocaleString("fa-IR")} اعتبار
              </span>
            ) : null}
          </p>
          {tokenProgress !== null ? (
            <div className="mt-2 h-1 w-full overflow-hidden rounded-[999px] bg-white/25">
              <div
                className="h-full rounded-[999px] bg-[var(--fx-white)]"
                style={{ width: `${tokenProgress}%` }}
              />
            </div>
          ) : null}
        </div>
      </div>

      {typeof activeCount === "number" && activeCount > 0 ? (
        <p className="relative z-10 mt-2 text-[10.5px] font-semibold text-[var(--fx-text-on-brand)]/65">
          {activeCount.toLocaleString("fa-IR")} کد اعتبار فعال
        </p>
      ) : null}
    </section>
  );
}
