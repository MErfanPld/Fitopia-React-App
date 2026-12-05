/**
 * Membership hero — orange gradient card matching Fitopia design references.
 * Shows plan, active badge, credit CTA, buy plan, remaining days & tokens.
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
        <div className="skeleton h-[11.5rem] w-full rounded-[1.35rem]" />
      </section>
    );
  }

  if (!hasSubscription || !subscription) {
    return (
      <section className="relative w-full overflow-hidden rounded-[1.35rem] border border-white/10 bg-[var(--fx-surface-2)] p-4 sm:p-5 text-right">
        <p className="text-[11px] font-semibold text-[var(--fx-text-3)]">اشتراک شما</p>
        <h2 className="mt-2 text-lg font-extrabold text-white leading-snug">
          هنوز اشتراک فعالی نداری
        </h2>
        <p className="mt-2 text-sm text-[var(--fx-text-2)] leading-relaxed">
          با تهیه اشتراک به باشگاه‌ها و اعتبار دسترسی وصل شو.
        </p>
        <button
          type="button"
          onClick={() => navigate("/subscriptions")}
          className="btn btn-primary mt-4 min-h-12 w-full px-5 text-sm"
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
      className="relative w-full overflow-hidden rounded-[1.35rem] p-4 sm:p-5 text-right shadow-[0_16px_40px_rgba(255,106,0,0.22)]"
      aria-label="وضعیت اشتراک"
      style={{
        background:
          "linear-gradient(145deg, #FFB35C 0%, #FF8A24 42%, #FF6A00 78%, #E85A00 100%)",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full bg-white/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-8 bottom-0 h-28 w-28 rounded-full bg-black/10 blur-2xl"
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-black/55">اشتراک شما</p>
          <h2 className="mt-0.5 text-[clamp(1.05rem,4.2vw,1.2rem)] font-black text-[#0B0C0E] leading-snug truncate">
            {planName}
            {isStacked ? (
              <span className="ms-1 text-[11px] font-bold text-black/50">· چند پلن</span>
            ) : null}
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {statusActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/80 px-2.5 py-1 text-[11px] font-bold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3DDC84]" aria-hidden />
              فعال
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-bold text-white/85">
              {subscription.status === "expired" ? "منقضی" : "غیرفعال"}
            </span>
          )}
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/15 text-[#0B0C0E]">
            <CreditCard size={18} strokeWidth={2} aria-hidden />
          </span>
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate("/subscriptions")}
          className="flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/25 text-[#0B0C0E] backdrop-blur-sm active:scale-95 transition-transform"
          aria-label="خرید اشتراک"
        >
          <Plus size={18} strokeWidth={2.4} aria-hidden />
          <span className="text-[9px] font-bold leading-none">خرید اشتراک</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/gym-access/tokens")}
          className="flex min-h-12 flex-1 items-center justify-between gap-2 rounded-2xl bg-[#0B0C0E]/88 px-3.5 text-white shadow-lg active:scale-[0.99] transition-transform"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10">
            <QrCode size={16} aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-right">
            <span className="block text-[13px] font-extrabold leading-tight">دریافت کد اعتبار</span>
            <span className="block text-[10px] font-medium text-white/55 leading-tight mt-0.5">
              نمایش کد ورود باشگاه
            </span>
          </span>
          <ChevronLeft size={16} className="opacity-50 shrink-0" aria-hidden />
        </button>
      </div>

      <div className="relative z-10 mt-3.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-black/20 px-3 py-2.5 backdrop-blur-[2px]">
          <p className="text-[10px] font-semibold text-white/75">روز باقی‌مانده</p>
          <p className="mt-0.5 text-[1.35rem] font-black tabular-nums text-white leading-none">
            {days !== null ? Math.max(0, days).toLocaleString("fa-IR") : "—"}
            {days !== null ? (
              <span className="ms-1 text-[11px] font-bold text-white/70">
                روز
              </span>
            ) : null}
          </p>
          {dayProgress !== null ? (
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full bg-white/90"
                style={{ width: `${dayProgress}%` }}
              />
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl bg-black/20 px-3 py-2.5 backdrop-blur-[2px]">
          <p className="text-[10px] font-semibold text-white/75">اعتبار باقی‌مانده</p>
          <p className="mt-0.5 text-[1.35rem] font-black tabular-nums text-white leading-none">
            {tokensRem !== null ? Math.max(0, tokensRem).toLocaleString("fa-IR") : "—"}
            {tokensTotal !== null ? (
              <span className="ms-1 text-[11px] font-bold text-white/70">
                از {tokensTotal.toLocaleString("fa-IR")}
              </span>
            ) : null}
          </p>
          {tokenProgress !== null ? (
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full bg-white/90"
                style={{ width: `${tokenProgress}%` }}
              />
            </div>
          ) : null}
        </div>
      </div>

      {typeof activeCount === "number" && activeCount > 0 ? (
        <p className="relative z-10 mt-2 text-[11px] font-semibold text-black/55">
          {activeCount.toLocaleString("fa-IR")} کد اعتبار فعال
        </p>
      ) : null}
    </section>
  );
}
