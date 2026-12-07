/**
 * Membership hero — the orange subscription/credit card is itself a bottom
 * sheet: collapsed it is the compact card, dragging it up expands it into a
 * full-height panel with subscription details and in-place credit code issuing.
 * No separate modal or Sheet is used.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { animate, motion, useMotionValue } from "motion/react";
import {
  QrCode,
  Plus,
  ChevronLeft,
  CreditCard,
  Ticket,
  Loader2,
  Copy,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useUserSubscription } from "../../hooks/useUserSubscription";
import { useTokens } from "../../hooks/useTokens";
import apiService from "../../services/api";
import { tokenService, TokenRequestError } from "../../services/tokenService";
import type { Token } from "../../types/token";

type Snap = "collapsed" | "half" | "full";

const SPRING = { type: "spring" as const, stiffness: 330, damping: 34, mass: 0.8 };
const FULL_TOP_GAP = 10;
const DRAG_THRESHOLD = 4;
const VELOCITY_THRESHOLD = 0.4;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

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

/** Distance from the viewport bottom to the sheet's bottom edge. */
function sheetBottomOffset() {
  if (typeof window === "undefined") return 94;
  return window.matchMedia("(min-width: 768px)").matches ? 20 : 94;
}

export function MembershipHero() {
  const navigate = useNavigate();
  const { subscription, loading: subLoading, hasSubscription, isStacked } =
    useUserSubscription();
  const { activeCount, loading: tokLoading, refetch: refetchTokens } = useTokens();

  const [snap, setSnap] = useState<Snap>("collapsed");
  const [heights, setHeights] = useState<{
    collapsed: number;
    half: number;
    full: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const height = useMotionValue(0);
  const readyRef = useRef(false);
  const didDragRef = useRef(false);
  const chromeRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const [activeToken, setActiveToken] = useState<Token | null>(null);
  const [accessibleGyms, setAccessibleGyms] = useState<Gym[]>([]);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const loading = subLoading || tokLoading;

  const startRef = useRef<{
    y: number;
    h: number;
    moved: boolean;
    allowed: boolean;
    fromChrome: boolean;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);

  // Measure the card and the viewport to derive the three snap heights.
  const measure = useCallback(() => {
    const vh = window.visualViewport?.height ?? window.innerHeight;
    // + borders, so the whole card stays visible when collapsed.
    const collapsed = Math.round((chromeRef.current?.offsetHeight ?? 150) + 4);
    const full = Math.round(vh - sheetBottomOffset() - FULL_TOP_GAP);
    const half = Math.round(
      clamp(collapsed + (full - collapsed) * 0.45, collapsed + 80, full - 80)
    );
    setHeights({ collapsed, half, full });
  }, []);

  useEffect(() => {
    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
    };
  }, [measure]);

  // Re-measure whenever the card's content can change its natural height.
  useEffect(() => {
    if (loading) return;
    const id = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(id);
  }, [measure, loading, subscription, activeCount, activeToken, snap]);

  // Animate to the active snap point (jump on the first measured frame).
  useEffect(() => {
    if (!heights) return;
    if (!readyRef.current) {
      readyRef.current = true;
      height.set(heights[snap]);
      return;
    }
    const controls = animate(height, heights[snap], SPRING);
    return () => controls.stop();
  }, [snap, heights, height]);

  const cycleSnap = () => {
    setSnap((prev) => (prev === "collapsed" ? "half" : prev === "half" ? "full" : "collapsed"));
  };

  const toggleFromCard = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    setSnap((prev) => (prev === "collapsed" ? "half" : "collapsed"));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!heights) return;
    const target = e.target as HTMLElement;
    const fromChrome = !!target.closest(".membership-sheet__chrome");
    const scrollTop = panelRef.current?.scrollTop ?? 0;

    startRef.current = {
      y: e.clientY,
      h: height.get(),
      moved: false,
      allowed: fromChrome || scrollTop <= 0,
      fromChrome,
      lastY: e.clientY,
      lastTime: e.timeStamp || performance.now(),
      velocity: 0,
    };
    didDragRef.current = false;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    if (!s || !heights) return;
    if (!s.allowed) {
      startRef.current = null;
      return;
    }

    const dy = s.y - e.clientY; // positive = dragging up
    // Inside the panel an upward drag belongs to its scroller.
    if (!s.fromChrome && dy > 0 && Math.abs(dy) > DRAG_THRESHOLD) {
      startRef.current = null;
      return;
    }

    if (!s.moved && Math.abs(dy) > DRAG_THRESHOLD) {
      s.moved = true;
      didDragRef.current = true;
      setDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (!s.moved) return;

    const t = e.timeStamp || performance.now();
    const dt = t - s.lastTime;
    if (dt > 0) {
      const instant = (s.lastY - e.clientY) / dt;
      s.velocity = dt > 120 ? instant : s.velocity * 0.65 + instant * 0.35;
      s.lastY = e.clientY;
      s.lastTime = t;
    }

    height.set(clamp(s.h + dy, heights.collapsed, heights.full));
  };

  const finish = (e: React.PointerEvent<HTMLElement>) => {
    const s = startRef.current;
    startRef.current = null;
    setDragging(false);
    if (!s || !heights) return;

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }

    if (!s.moved) return;

    const h = height.get();
    const projected = clamp(h + s.velocity * 180, heights.collapsed, heights.full);

    let next: Snap;
    if (Math.abs(s.velocity) >= VELOCITY_THRESHOLD) {
      next = s.velocity > 0 ? "full" : "collapsed";
      if (s.velocity > 0 && h >= heights.half - 24) next = "full";
      if (s.velocity < 0 && h <= heights.half + 24) next = "collapsed";
    } else {
      const candidates: Array<[Snap, number]> = [
        ["collapsed", heights.collapsed],
        ["half", heights.half],
        ["full", heights.full],
      ];
      next = candidates.reduce((best, c) =>
        Math.abs(c[1] - projected) < Math.abs(best[1] - projected) ? c : best
      )[0];
    }
    setSnap(next);
  };

  // Load the active token and accessible gyms once the panel is opened.
  useEffect(() => {
    if (snap === "collapsed") return;
    let cancelled = false;
    void (async () => {
      try {
        const t = await tokenService.getActiveToken();
        if (!cancelled) setActiveToken(t);
      } catch {
        if (!cancelled) setActiveToken(null);
      }
      try {
        const data = await apiService.get<{ gyms?: Gym[] }>(
          "/subscriptions/subscriptions/me/gyms/"
        );
        if (!cancelled) setAccessibleGyms(data?.gyms ?? []);
      } catch {
        if (!cancelled) setAccessibleGyms([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [snap]);

  const counting = activeToken !== null || cooldownUntil !== null;
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  useEffect(() => {
    if (cooldownUntil !== null && cooldownUntil <= now) setCooldownUntil(null);
  }, [now, cooldownUntil]);

  const copyText = useCallback(async (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* try fallback */
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }, []);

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
      const copied = await copyText(newToken.token_code);
      setCopyFeedback(copied);
      if (!copied) setError("کپی انجام نشد؛ کد را به‌صورت دستی وارد کنید.");
      window.setTimeout(() => setCopyFeedback(false), 1500);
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
  }, [accessibleGyms, copyText, refetchTokens]);

  const copyCode = useCallback(async () => {
    if (!activeToken) return;
    const ok = await copyText(activeToken.token_code);
    setCopyFeedback(ok);
    if (!ok) setError("کپی انجام نشد؛ کد را به‌صورت دستی وارد کنید.");
    window.setTimeout(() => setCopyFeedback(false), 1500);
  }, [activeToken, copyText]);

  if (loading) {
    return (
      <div className="membership-sheet membership-sheet--static" aria-busy="true">
        <div className="skeleton h-[5.5rem] w-full rounded-[var(--fx-radius-hero)]" />
      </div>
    );
  }

  if (!hasSubscription || !subscription) {
    return (
      <div className="membership-sheet membership-sheet--static">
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
      </div>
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

  return (
    <motion.section
      className="membership-sheet"
      style={{ height }}
      data-state={snap}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      aria-label="اشتراک و اعتبار"
    >
      {/* The orange card itself — dragging it is what opens the sheet. */}
      <div className="membership-sheet__chrome" data-dragging={dragging} ref={chromeRef}>
        <button
          type="button"
          className="membership-sheet__handle no-tap-min"
          aria-label={snap === "collapsed" ? "باز کردن جزئیات اشتراک" : "بستن جزئیات اشتراک"}
          onClick={cycleSnap}
        >
          <span className="membership-sheet__grip" aria-hidden />
        </button>

        <div
          role="button"
          tabIndex={0}
          onClick={toggleFromCard}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSnap((prev) => (prev === "collapsed" ? "half" : "collapsed"));
            }
          }}
          className="fx-membership-gradient relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] p-3.5 text-right shadow-[0_16px_38px_rgba(0,0,0,0.38)]"
          aria-expanded={snap !== "collapsed"}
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
              <span
                className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/25 bg-[var(--fx-canvas)]/15 text-[var(--fx-text-on-brand)] transition-transform duration-300"
                style={{ transform: snap === "collapsed" ? "none" : "rotate(-90deg)" }}
                aria-hidden
              >
                <ChevronLeft size={16} />
              </span>
            </div>
          </div>
          <p className="relative z-10 mt-2 text-[10.5px] font-semibold text-[var(--fx-text-on-brand)]/65">
            برای جزئیات و دریافت کد اعتبار بکشید
          </p>
        </div>
      </div>

      <div
        className="membership-sheet__panel hide-scrollbar"
        ref={panelRef}
        aria-hidden={snap === "collapsed"}
        inert={snap === "collapsed"}
      >
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[var(--fx-radius-card)] border border-white/10 bg-white/[0.04] px-3 py-2.5">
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
              <div className="mt-2 h-1 w-full overflow-hidden rounded-[999px] bg-white/15">
                <div
                  className="h-full rounded-[999px] bg-[var(--fx-brand)]"
                  style={{ width: `${dayProgress}%` }}
                />
              </div>
            ) : null}
          </div>

          <div className="rounded-[var(--fx-radius-card)] border border-white/10 bg-white/[0.04] px-3 py-2.5">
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
              <div className="mt-2 h-1 w-full overflow-hidden rounded-[999px] bg-white/15">
                <div
                  className="h-full rounded-[999px] bg-[var(--fx-brand)]"
                  style={{ width: `${tokenProgress}%` }}
                />
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-3 rounded-[var(--fx-radius-card)] border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--fx-brand)] text-black">
              <QrCode size={18} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-extrabold text-white">دریافت کد اعتبار</p>
              <p className="mt-0.5 text-[10.5px] text-white/55">کد ورود باشگاه را صادر و کپی کن</p>
            </div>
          </div>

          {activeToken ? (
            <div className="mt-3 space-y-2.5">
              <div className="rounded-2xl border border-[var(--fx-brand)]/35 bg-gradient-to-b from-[var(--fx-brand)]/[0.1] to-transparent p-3 text-center">
                <p className="mb-1 text-[10px] text-white/55">کد اعتبار شما</p>
                <code
                  className="block font-mono text-2xl font-black tracking-[0.28em] text-white ps-[0.28em]"
                  dir="ltr"
                  aria-label={`کد ${activeToken.token_code}`}
                >
                  {activeToken.token_code}
                </code>
              </div>
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--fx-brand)] text-[13px] font-bold text-black shadow-lg shadow-[var(--fx-brand)]/20 active:scale-[0.98] transition-transform"
                aria-live="polite"
              >
                {copyFeedback ? (
                  <>
                    <CheckCircle2 size={17} aria-hidden /> کپی شد
                  </>
                ) : (
                  <>
                    <Copy size={17} aria-hidden /> کپی کد
                  </>
                )}
              </button>
              <p className="text-center text-[10.5px] leading-relaxed text-white/50">
                این کد را به باشگاه‌دار بدهید. تا تأیید باشگاه، از اعتبار شما کم نمی‌شود.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {inCooldown ? (
                <p className="text-center text-[11px] font-bold tabular-nums text-[var(--fx-warn)]" role="status">
                  دریافت بعدی تا <span dir="ltr">{formatCountdown(cooldownMs)}</span> دیگر
                </p>
              ) : null}
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-3 py-2 text-[11.5px] text-[var(--fx-danger)]"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden />
                  <p className="text-right leading-relaxed">{error}</p>
                </div>
              ) : null}
              <button
                type="button"
                onClick={requestToken}
                disabled={!canGenerate}
                className="btn btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 text-[13px] font-bold disabled:opacity-45 shadow-lg shadow-[var(--fx-brand)]/20"
              >
                {requesting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" aria-hidden /> در حال صدور…
                  </>
                ) : inCooldown ? (
                  "در بازه‌ی انتظار ۴ ساعته"
                ) : remaining <= 0 ? (
                  "اعتبار باقی‌مانده ندارید"
                ) : (
                  <>
                    <Ticket size={18} aria-hidden /> دریافت کد اعتبار
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate("/subscriptions")}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] text-[12.5px] font-bold text-white/85 active:scale-[0.99] transition-transform"
        >
          <Plus size={16} aria-hidden /> خرید اشتراک
        </button>

        {typeof activeCount === "number" && activeCount > 0 ? (
          <p className="mt-2 text-[10.5px] font-semibold text-white/45">
            {activeCount.toLocaleString("fa-IR")} کد اعتبار فعال
          </p>
        ) : null}
      </div>
    </motion.section>
  );
}
