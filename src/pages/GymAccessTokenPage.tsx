/**
 * Entry credit (اعتبار ورود) — one universal credit for all accessible gyms
 * Route: /gym-access/tokens
 */

import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Copy,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Clock,
  Download,
  Loader2,
  X,
  Building2,
  Ticket,
  RefreshCw,
  ChevronLeft,
  CreditCard,
} from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import apiService from "../services/api";
import { tokenService, TokenRequestError } from "../services/tokenService";
import type { Token } from "../types/token";
import { formatPersianNumber } from "../utils/formatting";
import { emitAuthExpired } from "../utils/jwt";
import { useRealtime, useRealtimeEvents } from "../context/RealtimeContext";
import { mediaUrl } from "../config";

interface ExpandedToken extends Token {
  /** absolute expiry in ms (see expiryMs) */
  expiresAt: number;
}

interface Gym {
  id: number;
  name: string;
  address: string;
  phone: string;
}

interface Subscription {
  id: number;
  plan_name: string;
  status: string;
  tokens_total: number;
  tokens_used: number;
  tokens_remaining: number;
  is_active: boolean;
  days_remaining: number;
}

/** Rule from product spec: after the gym confirms a token, a new one is blocked for 4 hours. Server stays the authority (cooldown error). */
const COOLDOWN_MS = 4 * 60 * 60 * 1000;

/** Absolute expiry (ms). Prefer the server countdown (no client-clock skew), else valid_until. */
function expiryMs(token: Token): number {
  if (typeof token.seconds_remaining === "number" && token.seconds_remaining >= 0) {
    return Date.now() + token.seconds_remaining * 1000;
  }
  const t = new Date(token.valid_until).getTime();
  return Number.isFinite(t) ? t : 0;
}

/** Digit-for-digit conversion (keeps leading zeros and ":" — formatPersianNumber would parse it as a number) */
function toFaDigits(v: string): string {
  return v.replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

/** mm:ss (or h:mm:ss when ≥ 1h) in Persian digits */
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

/** «شنبه ۲۰ آبان ۱۴۰۵ · ساعت ۱۸:۳۰» — the moment it was used, else when it was issued */
function historyWhen(t: { used_at?: string | null; issued_at: string }): string {
  const d = new Date(t.used_at || t.issued_at);
  if (Number.isNaN(d.getTime())) return "—";
  const date = d.toLocaleDateString("fa-IR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
  return `${date} · ساعت ${time}`;
}

function historyKind(status: string): string {
  if (status === "used") return "ورود تأییدشده — یک اعتبار از اشتراک کم شد";
  if (status === "expired") return "کد استفاده نشد و منقضی شد — اعتباری کم نشد";
  if (status === "active") return "کد صادرشده، در انتظار تأیید باشگاه";
  return "درخواست اعتبار ورود";
}

function statusMeta(status: string) {
  switch (status) {
    case "active":
      return {
        label: "فعال",
        className: "bg-[var(--fx-brand)]/15 text-[var(--fx-brand-light)] border-[var(--fx-brand)]/35",
        Icon: CheckCircle2,
      };
    case "used":
      return {
        label: "استفاده‌شده",
        className: "bg-white/8 text-white/55 border-white/10",
        Icon: Clock,
      };
    case "expired":
      return {
        label: "منقضی",
        className: "bg-[var(--fx-danger-soft)] text-[var(--fx-danger)] border-[rgba(255,138,128,0.35)]",
        Icon: AlertCircle,
      };
    default:
      return {
        label: status,
        className: "bg-white/8 text-white/55 border-white/10",
        Icon: Clock,
      };
  }
}


function isNoSubErr(err: unknown): boolean {
  const e = err as { status?: number; message?: string; data?: { message?: string } };
  if (e?.status === 404) return true;
  const msg = `${e?.message || ""} ${e?.data?.message || ""}`;
  return /اشتراک فعالی ندارید/i.test(msg);
}

export function GymAccessTokenPage() {
  const navigate = useNavigate();
  const paymentSuccess = Boolean((useLocation().state as { paymentSuccess?: boolean } | null)?.paymentSuccess);
  const { connected } = useRealtime();
  const [accessibleGyms, setAccessibleGyms] = useState<Gym[]>([]);
  const [activeToken, setActiveToken] = useState<ExpandedToken | null>(null);
  const [pastTokens, setPastTokens] = useState<ExpandedToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<Subscription | null>(null);
  const [noSubscription, setNoSubscription] = useState(false);
  const [authExpired, setAuthExpired] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);

  const loadData = useCallback(async (silent = false) => {
    // Once the subscription is confirmed active, later failures (e.g. /tokens/my/ 404) must not flip to "no subscription"
    let subscriptionConfirmed = false;
    try {
      if (!silent) {
        setLoading(true);
        setError(null);
        setNoSubscription(false);
        setAuthExpired(false);
      }
      const subscription = await apiService.get<Subscription>("/subscriptions/my/");
      // Same eligibility rule as useUserSubscription: explicit is_active, else presence of tokens_remaining
      const isActive = subscription?.is_active ?? subscription?.tokens_remaining != null;
      if (!subscription || !isActive) {
        setNoSubscription(true);
        setError(null); // UI below guides to /subscriptions
        setSubscriptionInfo(null);
        setAccessibleGyms([]);
        setActiveToken(null);
        setPastTokens([]);
        return;
      }
      subscriptionConfirmed = true;
      setSubscriptionInfo(subscription);
      const subscriptionGymsData = await apiService.get<{ gyms?: Gym[] }>(
        "/subscriptions/subscriptions/me/gyms/",
      );
      setAccessibleGyms(subscriptionGymsData?.gyms ?? []);
      let tokens: Token[] = [];
      try {
        const activeOnly = await tokenService.getActiveToken();
        if (activeOnly) {
          tokens = [activeOnly as Token];
        } else {
          tokens = await tokenService.getMyTokens();
        }
      } catch {
        tokens = await apiService.get<Token[]>("/tokens/my/");
      }
      const expanded: ExpandedToken[] = (tokens || []).map((token) => ({
        ...token,
        expiresAt: expiryMs(token),
      }));
      // is_valid may be absent in the payload; only an explicit false disqualifies a token
      const active =
        expanded.find((t) => t.status === "active" && t.is_valid !== false && t.expiresAt > Date.now()) || null;
      // 4h cooldown starts when the gym confirmed (used_at) the most recent token
      const lastUsed = expanded
        .map((t) => (t.used_at ? new Date(t.used_at).getTime() : NaN))
        .filter((t) => Number.isFinite(t))
        .sort((x, y) => y - x)[0];
      setCooldownUntil(lastUsed && lastUsed + COOLDOWN_MS > Date.now() ? lastUsed + COOLDOWN_MS : null);
      const past = expanded
        .filter((t) => t.status !== "active")
        .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime())
        .slice(0, 6);
      setActiveToken(active);
      setPastTokens(past);
    } catch (err: unknown) {
      if (silent) return; // background refresh: keep the current UI
      if (!subscriptionConfirmed && isNoSubErr(err)) {
        // 404 / «اشتراک فعالی ندارید» = definitively no subscription
        setNoSubscription(true);
        setSubscriptionInfo(null);
        setAccessibleGyms([]);
        setActiveToken(null);
        setPastTokens([]);
      } else if (!subscriptionConfirmed && (err as { status?: number })?.status === 401) {
        setAuthExpired(true);
      } else {
        // Network/server failure: subscription status is UNKNOWN — never treat as "no subscription"
        setError((err as { message?: string })?.message || "خطا در بارگذاری اطلاعات");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial load (also runs again when the user navigates away and comes back → token stays visible)
  useEffect(() => {
    document.title = "FITOPIA | اعتبار ورود";
    loadData();
  }, [loadData]);

  // Tick every second only while something is counting down
  const counting = activeToken !== null || cooldownUntil !== null;
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  // Token expired locally → resync with the server
  useEffect(() => {
    if (activeToken && activeToken.expiresAt <= now) {
      setActiveToken(null);
      loadData(true);
    }
    if (cooldownUntil !== null && cooldownUntil <= now) setCooldownUntil(null);
  }, [now, activeToken, cooldownUntil, loadData]);

  // Realtime (WebSocket) is the primary channel: any of these events means "refetch the REST state".
  useRealtimeEvents((m) => {
    if (["token.created", "token.approved", "token.rejected", "token.expired", "credits.updated", "access.changed", "subscription.updated"].includes(m.event)) {
      loadData(true);
    }
  });

  // Fallback: while a token waits for the gym's confirmation and the socket is NOT connected, poll quietly
  // (single interval, cleaned up on unmount/inactive/connected). Never polls when no token is active.
  const hasActiveToken = activeToken !== null;
  useEffect(() => {
    if (!hasActiveToken || connected) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") loadData(true);
    }, 15000);
    return () => window.clearInterval(id);
  }, [hasActiveToken, connected, loadData]);

  // Back in the foreground → resync once
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible") loadData(true);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [loadData]);

  useEffect(() => {
    if (!showQRModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowQRModal(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [showQRModal]);

  const requestUniversalToken = async () => {
    try {
      setRequesting(true);
      setError(null);
      let newToken: Token | null = null;
      try {
        newToken = (await tokenService.purchaseToken(null)).token;
      } catch (purchaseErr) {
        // Business errors (cooldown, no credits, no subscription…) must reach the user,
        // not be retried against another gym.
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
      const expanded: ExpandedToken = { ...newToken, expiresAt: expiryMs(newToken) };
      setActiveToken(expanded);
      setNow(Date.now());
      // Credits are NOT changed locally: the server decrements only after the gym confirms.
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
  };

  /** Copy immediately. navigator.clipboard needs HTTPS; fall back to execCommand on plain-HTTP origins. */
  const copyToClipboard = async () => {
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
  };

  const downloadQr = (token: ExpandedToken) => {
    if (!token.qr_code) return;
    const link = document.createElement("a");
    link.href = mediaUrl(token.qr_code) ?? token.qr_code;
    link.target = "_blank";
    link.rel = "noopener";
    link.download = `credit-${token.token_code}.png`;
    link.click();
  };

  const remaining = subscriptionInfo?.tokens_remaining ?? 0;
  const cooldownMs = cooldownUntil !== null ? cooldownUntil - now : 0;
  const inCooldown = cooldownMs > 0;
  const canGenerate = remaining > 0 && !activeToken && !requesting && !inCooldown;

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto w-full max-w-md sm:max-w-lg md:max-w-xl flex flex-col gap-6 sm:gap-7">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white hover:bg-white/[0.08] transition-colors" aria-label="بازگشت">
              <ArrowRight size={20} aria-hidden />
            </button>
            <div className="min-w-0 flex-1 text-right">
              <h1 className="fx-page-title font-extrabold tracking-tight">اعتبار ورود</h1>
              <p className="text-[10.5px] sm:text-xs text-white/60 mt-0.5 truncate">یک اعتبار برای همه باشگاه‌های قابل دسترس</p>
            </div>
            <button type="button" onClick={() => loadData()} disabled={loading} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/80 disabled:opacity-50 hover:bg-white/[0.08] transition-colors" aria-label="بروزرسانی">
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} aria-hidden />
            </button>
          </div>

          {paymentSuccess && !loading ? (
            <div role="status" className="flex items-start gap-2 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-white">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
              <p className="leading-relaxed">پرداخت توسط سرور تأیید و اشتراک شما فعال شد.</p>
            </div>
          ) : null}

          {loading ? (
            <div className="space-y-3" aria-busy="true" aria-label="در حال بارگذاری">
              <div className="skeleton h-28 w-full rounded-2xl" />
              <div className="skeleton h-44 w-full rounded-2xl" />
              <div className="skeleton h-14 w-full rounded-2xl" />
            </div>
          ) : null}

          {!loading && noSubscription ? (
            <section
              className="rounded-2xl border border-primary/30 bg-gradient-to-b from-primary/[0.10] to-[var(--fx-surface)] px-5 py-9 text-center space-y-4"
              aria-labelledby="no-sub-title"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
                <Ticket className="h-7 w-7 text-primary" aria-hidden />
              </div>
              <div className="space-y-1.5">
                <h2 id="no-sub-title" className="text-base font-extrabold text-white">برای دریافت اعتبار ورود، اشتراک فعال لازم است</h2>
                <p className="text-xs sm:text-sm leading-relaxed text-white/55">
                  شما در حال حاضر اشتراک فعالی ندارید. یکی از اشتراک‌ها را فعال کنید تا بتوانید اعتبار ورود به باشگاه‌ها را دریافت کنید.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-center">
                <button type="button" onClick={() => navigate("/subscriptions", { state: { from: "/gym-access/tokens" } })} className="btn btn-primary min-h-12 px-6 text-sm font-bold inline-flex items-center justify-center gap-2">
                  <CreditCard size={16} aria-hidden /> مشاهده اشتراک‌ها
                </button>
                <button type="button" onClick={() => navigate("/home")} className="min-h-12 rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.04] px-5 text-sm font-semibold text-white/80 hover:bg-white/[0.08] transition-colors">
                  بازگشت به خانه
                </button>
              </div>
            </section>
          ) : null}

          {!loading && authExpired ? (
            <div role="alert" className="rounded-2xl border border-[rgba(255,179,92,0.35)] bg-[var(--fx-warn-soft)] px-5 py-9 text-center space-y-4">
              <AlertCircle className="mx-auto h-10 w-10 text-[var(--fx-warn)]" aria-hidden />
              <p className="text-sm font-semibold text-white">نشست شما منقضی شده است. لطفاً دوباره وارد شوید.</p>
              <button type="button" onClick={() => emitAuthExpired()} className="btn btn-primary min-h-12 px-6 text-sm">ورود مجدد</button>
            </div>
          ) : null}

          {!loading && error && !subscriptionInfo && !noSubscription && !authExpired ? (
            <div className="rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-10 text-center space-y-4">
              <AlertCircle className="mx-auto h-10 w-10 text-[var(--fx-danger)]" aria-hidden />
              <p className="text-sm font-semibold text-white">{error}</p>
              <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2 pt-1">
                <button type="button" onClick={() => loadData()} className="btn btn-primary min-h-12 px-5 text-sm inline-flex items-center justify-center gap-2">
                  <RefreshCw size={16} aria-hidden /> تلاش مجدد
                </button>
                <button type="button" onClick={() => navigate("/home")} className="min-h-12 rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.04] px-5 text-sm font-semibold text-white/80">
                  بازگشت به خانه
                </button>
              </div>
            </div>
          ) : null}

          {!loading && subscriptionInfo ? (
            <section className="relative overflow-hidden rounded-2xl p-1 sm:p-2">
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--fx-brand)]/15 px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-brand-light)]">
                  <Ticket size={12} aria-hidden />
                  {subscriptionInfo.plan_name || "اشتراک فعال"}
                </span>
                {subscriptionInfo.days_remaining != null ? (
                  <span className="text-xs font-semibold text-primary">
                    {formatPersianNumber(subscriptionInfo.days_remaining)} روز باقی
                  </span>
                ) : null}
              </div>
              <div className="relative z-10 mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl bg-white/[0.04] px-2 py-3 text-center">
                  <p className="text-[10.5px] sm:text-[10.5px] text-white/60">باقی‌مانده</p>
                  <p className="mt-1 text-xl sm:text-2xl font-black text-primary tabular-nums">{formatPersianNumber(subscriptionInfo.tokens_remaining ?? 0)}</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] px-2 py-3 text-center">
                  <p className="text-[10.5px] sm:text-[10.5px] text-white/60">مصرف‌شده</p>
                  <p className="mt-1 text-xl sm:text-2xl font-black text-white tabular-nums">{formatPersianNumber(subscriptionInfo.tokens_used ?? 0)}</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] px-2 py-3 text-center">
                  <p className="text-[10.5px] sm:text-[10.5px] text-white/60">کل اعتبار</p>
                  <p className="mt-1 text-xl sm:text-2xl font-black text-white tabular-nums">{formatPersianNumber(subscriptionInfo.tokens_total ?? 0)}</p>
                </div>
              </div>
            </section>
          ) : null}

          {!loading && error && subscriptionInfo ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-4 py-3 text-sm text-[var(--fx-danger)]">
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
              <p className="leading-relaxed">{error}</p>
            </div>
          ) : null}

          {!loading && subscriptionInfo ? (
            <section>
              {activeToken ? (
                <article className="rounded-2xl border border-[var(--fx-brand)]/35 bg-gradient-to-b from-[var(--fx-brand)]/[0.08] to-[var(--fx-surface)] p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--fx-brand-light)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--fx-brand)] animate-pulse" aria-hidden /> در انتظار تأیید باشگاه
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-white/85 tabular-nums" dir="ltr" aria-label="زمان باقی‌مانده اعتبار">
                      <Clock size={13} aria-hidden /> {formatCountdown(activeToken.expiresAt - now)}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-black/40 border border-[var(--fx-border)] px-3 py-5 text-center">
                    <p className="text-[10.5px] text-white/60 mb-2">کد اعتبار شما</p>
                    <code className="block text-4xl sm:text-5xl font-black font-mono text-white tracking-[0.35em] ps-[0.35em]" dir="ltr" aria-label={`کد ${activeToken.token_code}`}>{activeToken.token_code}</code>
                  </div>
                  <p className="text-[13px] text-white/50 text-center leading-relaxed px-2">
                    این کد را به باشگاه‌دار بدهید. تا زمانی که باشگاه تأیید نکند، از تعداد اعتبار شما کم نمی‌شود. این کد تا پایان زمان بالا معتبر است.
                  </p>
                  <div className={`grid gap-2.5 ${activeToken.qr_code ? "grid-cols-3" : "grid-cols-1"}`}>
                    <button type="button" onClick={copyToClipboard} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-black shadow-lg shadow-primary/20 active:scale-[0.98] transition-transform" aria-live="polite">
                      {copyFeedback ? (<><CheckCircle2 size={18} aria-hidden /> کپی شد</>) : (<><Copy size={18} aria-hidden /> کپی کد</>)}
                    </button>
                    {activeToken.qr_code ? (
                      <>
                        <button type="button" onClick={() => { setQrFailed(false); setShowQRModal(true); }} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.05] text-sm font-semibold text-white/85">
                          <QrCode size={18} aria-hidden /> QR
                        </button>
                        <button type="button" onClick={() => downloadQr(activeToken)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.05] text-sm font-semibold text-white/85" aria-label="دانلود QR">
                          <Download size={18} aria-hidden />
                        </button>
                      </>
                    ) : null}
                  </div>
                </article>
              ) : (
                <article className="rounded-2xl border border-[var(--fx-border-strong)] bg-[var(--fx-surface-2)] p-5 sm:p-6 text-center space-y-5">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/25 to-primary/10 text-primary border border-primary/20">
                    <Ticket size={32} strokeWidth={1.75} aria-hidden />
                  </div>
                  <div className="space-y-1.5 px-1">
                    <h2 className="text-base sm:text-lg font-extrabold text-white">صدور اعتبار ورود</h2>
                    <p className="text-xs sm:text-[13px] text-white/50 leading-relaxed max-w-sm mx-auto">با زدن دکمه، یک کد اعتبار ۱۵ دقیقه‌ای صادر می‌شود. پس از تأیید باشگاه، تا ۴ ساعت نمی‌توانید کد جدید بگیرید.</p>
                    {inCooldown ? (
                      <p className="text-xs font-bold text-[var(--fx-warn)] tabular-nums" role="status">
                        دریافت بعدی تا <span dir="ltr">{formatCountdown(cooldownMs)}</span> دیگر
                      </p>
                    ) : null}
                  </div>
                  <button type="button" onClick={requestUniversalToken} disabled={!canGenerate} className="btn btn-primary w-full min-h-14 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 shadow-lg shadow-primary/20">
                    {requesting ? (<><Loader2 size={20} className="animate-spin" aria-hidden /> در حال صدور…</>) : inCooldown ? ("در بازه‌ی انتظار ۴ ساعته") : remaining <= 0 ? ("اعتبار باقی‌مانده ندارید") : (<><Ticket size={20} aria-hidden /> دریافت کد اعتبار</>)}
                  </button>
                  <button type="button" onClick={() => navigate("/subscriptions", { state: { from: "/gym-access/tokens" } })} className="inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-xl bg-primary/15 text-sm font-bold text-primary hover:bg-primary/25 active:scale-[0.98] transition-all">
                    <CreditCard size={18} aria-hidden /> مشاهده اشتراک‌ها
                  </button>
                </article>
              )}
              <button type="button" onClick={() => navigate("/gym-access/history")} className="mt-3 inline-flex w-full min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] text-xs font-semibold text-white/80 hover:bg-white/[0.07]">
                تاریخچه‌ی استفاده <ChevronLeft size={14} aria-hidden />
              </button>
            </section>
          ) : null}

          {!loading && subscriptionInfo ? (
            <section className="rounded-2xl p-1 sm:p-2">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-white">باشگاه‌های قابل دسترس</h3>
                <span className="text-[10.5px] text-white/60">{accessibleGyms.length > 0 ? `${formatPersianNumber(accessibleGyms.length)} باشگاه` : "—"}</span>
              </div>
              {accessibleGyms.length === 0 ? (
                <p className="text-xs text-white/60 py-2">باشگاهی در اشتراک شما نیست.</p>
              ) : (
                <ul className="space-y-2 max-h-40 overflow-y-auto">
                  {accessibleGyms.slice(0, 8).map((g) => (
                    <li key={g.id} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2">
                      <Building2 size={14} className="text-primary shrink-0" aria-hidden />
                      <span className="text-xs text-white/85 truncate">{g.name}</span>
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" onClick={() => navigate("/gym-map?access=mine")} className="mt-3 w-full min-h-11 rounded-xl bg-white/[0.05] text-xs font-semibold text-white/80 hover:bg-white/[0.07] transition-colors inline-flex items-center justify-center gap-1.5">
                مشاهده همه <ChevronLeft size={14} aria-hidden />
              </button>
            </section>
          ) : null}

          {!loading && pastTokens.length > 0 ? (
            <section className="space-y-3">
              <h3 className="text-sm font-bold text-white px-0.5">سوابق اعتبار ورود</h3>
              <ul className="space-y-2.5">
                {pastTokens.map((t) => {
                  const meta = statusMeta(t.status);
                  const StatusIcon = meta.Icon;
                  return (
                    <li key={t.id} className="rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1 text-right">
                          <p className="flex items-center gap-1.5 truncate text-sm font-bold text-white">
                            <Building2 size={14} className="shrink-0 text-primary" aria-hidden />
                            {t.gym_name || (t.is_universal || t.gym == null ? "همهٔ باشگاه‌های اشتراک" : "باشگاه")}
                          </p>
                          <p className="text-xs text-white/60">{historyWhen(t)}</p>
                          <p className="text-[10.5px] text-white/45">{historyKind(t.status)}</p>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${meta.className}`}>
                          <StatusIcon size={11} aria-hidden />
                          {meta.label}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </div>
      </main>

      {showQRModal && activeToken ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="کد QR اعتبار">
          <button type="button" className="absolute inset-0 bg-black/75 backdrop-blur-sm" aria-label="بستن" onClick={() => setShowQRModal(false)} />
          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-white/10 bg-[var(--fx-surface-2)] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">کد QR اعتبار</h2>
              <button type="button" onClick={() => setShowQRModal(false)} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-white/60" aria-label="بستن">
                <X size={18} />
              </button>
            </div>
            <div className="mx-auto flex aspect-square w-full max-w-[280px] items-center justify-center rounded-2xl bg-white p-3">
              {activeToken.qr_code && !qrFailed ? (
                <img
                  src={mediaUrl(activeToken.qr_code) ?? activeToken.qr_code}
                  alt="QR Code"
                  className="h-full w-full object-contain"
                  onError={() => setQrFailed(true)}
                />
              ) : (
                <p className="px-2 text-center text-sm font-semibold text-black/70">QR در دسترس نیست؛ کد زیر را به باشگاه‌دار بدهید.</p>
              )}
            </div>
            <code className="mt-4 block text-center font-mono text-3xl font-black tracking-[0.3em] text-white" dir="ltr">{activeToken.token_code}</code>
            <p className="mt-3 text-center text-xs text-white/50">این کد را برای ورود به باشگاه نشان دهید</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={copyToClipboard} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-black">
                {copyFeedback ? (<><CheckCircle2 size={18} aria-hidden /> کپی شد</>) : (<><Copy size={18} aria-hidden /> کپی کد</>)}
              </button>
              <button type="button" onClick={() => setShowQRModal(false)} className="min-h-12 rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.05] text-sm font-semibold text-white/85">بستن</button>
            </div>
          </div>
        </div>
      ) : null}

      <BottomNavigation />
    </div>
  );
}
