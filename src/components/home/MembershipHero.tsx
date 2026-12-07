/**
 * Membership hero — shown as a bottom sheet (Design System: brand gradient).
 */

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  QrCode,
  Plus,
  ChevronLeft,
  CreditCard,
  Ticket,
  Loader2,
  Copy,
  CheckCircle2,
  X,
  AlertCircle,
} from "lucide-react";
import { useUserSubscription } from "../../hooks/useUserSubscription";
import { useTokens } from "../../hooks/useTokens";
import { Sheet } from "../coaching/Sheet";
import apiService from "../../services/api";
import { tokenService, TokenRequestError } from "../../services/tokenService";
import type { Token } from "../../types/token";

function daysLabel(days: number | string | undefined): number | null {
  if (days === undefined || days === null || days === "") return null;
  const n = typeof days === "string" ? parseInt(days, 10) : days;
  return Number.isFinite(n) ? n : null;
}

function toFaDigits(v: string): string {
  return v.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  const txt = h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  return toFaDigits(txt);
}

interface Gym {
  id: number;
  name: string;
}

export function MembershipHero() {
  const navigate = useNavigate();
  const { subscription, loading: subLoading, hasSubscription, isStacked } =
    useUserSubscription();
  const { activeCount, loading: tokLoading, refetch: refetchTokens } = useTokens();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [accessibleGyms, setAccessibleGyms] = useState<Gym[]>([]);
  const [activeToken, setActiveToken] = useState<Token | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const loading = subLoading || tokLoading;

  const loadActiveToken = useCallback(async () => {
    try {
      const t = await tokenService.getActiveToken();
      setActiveToken(t);
    } catch {
      setActiveToken(null);
    }
  }, []);

  const openCodeModal = useCallback(async () => {
    setError(null);
    setCodeOpen(true);
    await loadActiveToken();
    try {
      const data = await apiService.get<{ gyms?: Gym[] }>("/subscriptions/subscriptions/me/gyms/");
      setAccessibleGyms(data?.gyms ?? []);
    } catch {
      setAccessibleGyms([]);
    }
  }, [loadActiveToken]);

  const closeCodeModal = useCallback(() => {
    setCodeOpen(false);
    setError(null);
  }, []);

  const counting = activeToken !== null || cooldownUntil !== null;
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  useEffect(() => {
    if (cooldownUntil !== null && cooldownUntil <= now) setCooldownUntil(null);
  }, [now, cooldownUntil]);

  const requestToken = useCallback(async () => {
    try {
      setRequesting(true);
      setError(null);
      let newToken: Token | null = null;
      try {
        newToken = (await tokenService.purchaseToken(null)).token;
      } catch (purchaseErr) {
        if (purchaseErr instanceof TokenRequestError && purchaseErr.code) throw purchaseErr;
        if (accessibleGyms.length > 0) {
          newToken = await apiService.post<Token>("/tokens/request/", {
            gym_id: accessibleGyms[0].id,
          });
        } else {
          throw new Error("باشگاه قابل دسترسی برای صدور اعتبار یافت نشد");
        }
      }
      if (!newToken) throw new Error("پاسخ نامعتبر از سرور");
      setActiveToken(newToken);
      setNow(Date.now());
      await refetchTokens();
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(newToken.token_code);
        } else {
          const ta = document.createElement("textarea");
          ta.value = newToken.token_code;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        setCopyFeedback(true);
        window.setTimeout(() => setCopyFeedback(false), 1500);
      } catch {
        /* ignore */
      }
    } catch (err: unknown) {
      if (err instanceof TokenRequestError && err.code === "cooldown") {
        const until = err.unlock_at
          ? new Date(err.unlock_at).getTime()
          : err.seconds_remaining != null
            ? Date.now() + err.seconds_remaining * 1000
            : NaN;
        if (Number.isFinite(until)) setCooldownUntil(until);
      }
      const msg = err instanceof Error ? err.message : "خطا در دریافت اعتبار";
      setError(msg);
    } finally {
      setRequesting(false);
    }
  }, [accessibleGyms, refetchTokens]);

  const copyCode = useCallback(async () => {
    if (!activeToken) return;
    const text = activeToken.token_code;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      /* try fallback */
    }
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
    }
    setCopyFeedback(ok);
    if (!ok) setError("کپی انجام نشد؛ کد را به‌صورت دستی وارد کنید.");
    window.setTimeout(() => setCopyFeedback(false), 1500);
  }, [activeToken]);

  useEffect(() => {
    if (!codeOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCodeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [codeOpen, closeCodeModal]);

  if (loading) {
    return (
      <section aria-busy="true" className="w-full">
        <div className="skeleton h-[5.5rem] w-full rounded-[var(--fx-radius-hero)]" />
      </section>
    );
  }

  if (!hasSubscription || !subscription) {
    return (
      <button
        type="button"
        onClick={() => navigate("/subscriptions")}
        className="fx-card relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] p-4 text-right"
      >
        <p className="fx-caption">اشتراک شما</p>
        <h2 className="fx-title mt-2 font-extrabold leading-snug text-[var(--fx-text-primary)]">
          هنوز اشتراک فعالی نداری
        </h2>
        <p className="fx-body mt-2 leading-relaxed">
          با تهیه اشتراک به باشگاه‌ها و اعتبار دسترسی وصل شو.
        </p>
        <span className="btn btn-primary mt-4 inline-flex min-h-12 w-full items-center justify-center">
          مشاهده اشتراک‌ها
        </span>
      </button>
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
          const nowT = Date.now();
          if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
          return Math.min(100, Math.max(0, ((end - nowT) / (end - start)) * 100));
        })()
      : null;

  const remaining = subscription.tokens_remaining ?? 0;
  const cooldownMs = cooldownUntil !== null ? cooldownUntil - now : 0;
  const inCooldown = cooldownMs > 0;
  const canGenerate = remaining > 0 && !activeToken && !requesting && !inCooldown;

  const trigger = (
    <button
      type="button"
      onClick={() => setSheetOpen(true)}
      className="fx-membership-gradient relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] p-3.5 text-right shadow-[0_16px_38px_rgba(0,0,0,0.38)] active:scale-[0.99] transition-transform"
      aria-label="مشاهده وضعیت اشتراک"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -start-8 -top-12 h-44 w-44 rounded-[999px] bg-white/30 blur-3xl"
      />
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold text-[var(--fx-text-on-brand)]/70">
            اشتراک شما
          </p>
          <h2 className="mt-1 flex items-baseline gap-1 text-[18px] font-extrabold leading-tight text-[var(--fx-text-on-brand)]">
            <span className="truncate">{planName}</span>
            {isStacked ? (
              <span className="shrink-0 text-[10.5px] font-bold opacity-60">· چند پلن</span>
            ) : null}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {statusActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-[var(--fx-radius-pill)] bg-[var(--fx-canvas)]/85 px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-text-primary)]">
              <span className="h-1.5 w-1.5 rounded-[999px] bg-[var(--fx-success)]" aria-hidden />
              فعال
            </span>
          ) : null}
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/25 bg-[var(--fx-canvas)]/15 text-[var(--fx-text-on-brand)]">
            <ChevronLeft size={16} aria-hidden />
          </span>
        </div>
      </div>
      <p className="relative z-10 mt-2 text-[10.5px] font-semibold text-[var(--fx-text-on-brand)]/65">
        برای جزئیات و دریافت کد اعتبار ضربه بزنید
      </p>
    </button>
  );

  const sheetContent = (
    <div className="fx-membership-gradient relative -m-5 overflow-hidden rounded-3xl p-3.5 text-right shadow-[0_16px_38px_rgba(0,0,0,0.38)]">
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
          onClick={openCodeModal}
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
            onClick={() => {
              setSheetOpen(false);
              navigate("/subscriptions");
            }}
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
    </div>
  );

  return (
    <>
      {trigger}

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="وضعیت اشتراک">
        {sheetContent}
      </Sheet>

      {codeOpen ? (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="دریافت کد اعتبار"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-label="بستن"
            onClick={closeCodeModal}
          />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[var(--fx-surface-2)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 sm:hidden" aria-hidden />
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-white">دریافت کد اعتبار</h3>
              <button
                type="button"
                onClick={closeCodeModal}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-white/80"
                aria-label="بستن"
              >
                <X size={18} />
              </button>
            </div>

            {activeToken ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[var(--fx-brand)]/35 bg-gradient-to-b from-[var(--fx-brand)]/[0.08] to-[var(--fx-surface)] p-4 text-center">
                  <p className="text-[10.5px] text-white/60 mb-2">کد اعتبار شما</p>
                  <code
                    className="block text-3xl sm:text-4xl font-black font-mono text-white tracking-[0.3em] ps-[0.3em]"
                    dir="ltr"
                    aria-label={`کد ${activeToken.token_code}`}
                  >
                    {activeToken.token_code}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--fx-brand)] text-sm font-bold text-black shadow-lg shadow-[var(--fx-brand)]/20 active:scale-[0.98] transition-transform"
                  aria-live="polite"
                >
                  {copyFeedback ? (
                    <>
                      <CheckCircle2 size={18} aria-hidden /> کپی شد
                    </>
                  ) : (
                    <>
                      <Copy size={18} aria-hidden /> کپی کد
                    </>
                  )}
                </button>
                <p className="text-[11px] text-white/50 text-center leading-relaxed">
                  این کد را به باشگاه‌دار بدهید. تا تأیید باشگاه، از تعداد اعتبار شما کم نمی‌شود.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--fx-brand)]/25 to-[var(--fx-brand)]/10 text-[var(--fx-brand)] border border-[var(--fx-brand)]/20">
                  <Ticket size={28} strokeWidth={1.75} aria-hidden />
                </div>
                <p className="text-xs text-white/60 leading-relaxed">
                  با زدن دکمه، یک کد اعتبار صادر می‌شود.
                </p>
                {inCooldown ? (
                  <p className="text-xs font-bold text-[var(--fx-warn)] tabular-nums" role="status">
                    دریافت بعدی تا <span dir="ltr">{formatCountdown(cooldownMs)}</span> دیگر
                  </p>
                ) : null}
                {error ? (
                  <div role="alert" className="flex items-start gap-2 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-4 py-3 text-sm text-[var(--fx-danger)]">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden />
                    <p className="leading-relaxed text-right">{error}</p>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={requestToken}
                  disabled={!canGenerate}
                  className="btn btn-primary w-full min-h-14 text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 shadow-lg shadow-[var(--fx-brand)]/20"
                >
                  {requesting ? (
                    <>
                      <Loader2 size={20} className="animate-spin" aria-hidden /> در حال صدور…
                    </>
                  ) : inCooldown ? (
                    "در بازه‌ی انتظار ۴ ساعته"
                  ) : remaining <= 0 ? (
                    "اعتبار باقی‌مانده ندارید"
                  ) : (
                    <>
                      <Ticket size={20} aria-hidden /> دریافت کد اعتبار
                    </>
                  )}
                </button>
              </div>
            )}

            {activeToken && !requesting ? (
              <button
                type="button"
                onClick={closeCodeModal}
                className="mt-3 inline-flex w-full min-h-11 items-center justify-center rounded-xl bg-white/[0.05] text-xs font-semibold text-white/80"
              >
                بستن
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
