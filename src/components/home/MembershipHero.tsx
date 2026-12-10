/**
 * Membership card — starts as a compact orange rectangle under the search bar
 * and expands downward when pulled down (drag on the grip/header, or tap).
 * It shows the plan, the credit-code action and the remaining days / credits.
 * The credit code, errors and cooldowns render inline — no modal, no sheet.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  QrCode,
  Plus,
  Ticket,
  Loader2,
  Copy,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronLeft,
} from "lucide-react";
import { useUserSubscription } from "../../hooks/useUserSubscription";
import { useTokens } from "../../hooks/useTokens";
import apiService from "../../services/api";
import { tokenService, TokenRequestError } from "../../services/tokenService";
import type { Token } from "../../types/token";

const EXPAND_DISTANCE = 26;
const DRAG_SLOP = 6;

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

  const [expanded, setExpanded] = useState(false);
  const [activeToken, setActiveToken] = useState<Token | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const dragRef = useRef<{ y: number; startExpanded: boolean; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  const loading = subLoading || tokLoading;

  // Pick up an already active token so the action can reveal it immediately.
  useEffect(() => {
    let cancelled = false;
    void tokenService
      .getActiveToken()
      .then((t) => {
        if (!cancelled) setActiveToken(t);
      })
      .catch(() => {
        if (!cancelled) setActiveToken(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counting = showCode || cooldownUntil !== null;
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  useEffect(() => {
    if (cooldownUntil !== null && cooldownUntil <= now) setCooldownUntil(null);
  }, [now, cooldownUntil]);

  // Collapse the expanded card as soon as the page/panel starts scrolling, so
  // the card folds up and the body section scrolls normally.
  useEffect(() => {
    if (!expanded) return;
    const collapse = () => setExpanded(false);
    const panel = document.querySelector<HTMLElement>(".home-discovery-sheet__content");
    let lastTop = panel ? panel.scrollTop : 0;
    const onPanelScroll = () => {
      if (!panel) return;
      if (panel.scrollTop > lastTop + 2) collapse();
      lastTop = panel.scrollTop;
    };
    const onWindowScroll = () => {
      if (window.scrollY > 4) collapse();
    };
    panel?.addEventListener("scroll", onPanelScroll, { passive: true });
    window.addEventListener("scroll", onWindowScroll, { passive: true });
    return () => {
      panel?.removeEventListener("scroll", onPanelScroll);
      window.removeEventListener("scroll", onWindowScroll);
    };
  }, [expanded]);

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
      setExpanded(true);
      let newToken: Token | null = null;
      try {
        newToken = (await tokenService.purchaseToken(null)).token;
      } catch (purchaseErr) {
        if (purchaseErr instanceof TokenRequestError && purchaseErr.code) throw purchaseErr;
        const data = await apiService.get<{ gyms?: Gym[] }>(
          "/subscriptions/subscriptions/me/gyms/"
        );
        const gyms = data?.gyms ?? [];
        if (gyms.length === 0) {
          throw new Error("باشگاه قابل دسترسی برای صدور اعتبار یافت نشد");
        }
        newToken = await apiService.post<Token>("/tokens/request/", { gym_id: gyms[0].id });
      }
      if (!newToken) throw new Error("پاسخ نامعتبر از سرور");
      setActiveToken(newToken);
      setShowCode(true);
      setNow(Date.now());
      await refetchTokens();
      const didCopy = await copyText(newToken.token_code);
      setCopied(didCopy);
      if (!didCopy) setError("کپی انجام نشد؛ کد را به‌صورت دستی وارد کنید.");
      window.setTimeout(() => setCopied(false), 1500);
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
  }, [copyText, refetchTokens]);

  const copyCode = useCallback(async () => {
    if (!activeToken) return;
    const ok = await copyText(activeToken.token_code);
    setCopied(ok);
    if (!ok) setError("کپی انجام نشد؛ کد را به‌صورت دستی وارد کنید.");
    window.setTimeout(() => setCopied(false), 1500);
  }, [activeToken, copyText]);

  const onCodeAction = () => {
    if (showCode) {
      setShowCode(false);
      return;
    }
    if (activeToken) {
      setShowCode(true);
      return;
    }
    void requestToken();
  };

  const toggleExpanded = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setExpanded((v) => !v);
  };

  const onDragStart = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { y: e.clientY, startExpanded: expanded, moved: false };
    suppressClickRef.current = false;
  };

  const onDragMove = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dy = e.clientY - d.y; // positive = pulling down
    if (!d.moved && Math.abs(dy) > DRAG_SLOP) {
      d.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (!d.moved) return;
    if (!d.startExpanded && dy > EXPAND_DISTANCE) setExpanded(true);
    if (d.startExpanded && dy < -EXPAND_DISTANCE) setExpanded(false);
  };

  const onDragEnd = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (d?.moved) suppressClickRef.current = true;
  };

  if (loading) {
    return (
      <div
        className="skeleton h-[5.25rem] w-full rounded-[var(--fx-radius-hero)]"
        aria-busy="true"
      />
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
          if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
          return Math.min(100, Math.max(0, ((end - Date.now()) / (end - start)) * 100));
        })()
      : null;

  const remaining = subscription.tokens_remaining ?? 0;
  const cooldownMs = cooldownUntil !== null ? cooldownUntil - now : 0;
  const inCooldown = cooldownMs > 0;
  const canGenerate = remaining > 0 && !requesting && !inCooldown;
  const codeVisible = showCode && activeToken !== null;

  return (
    <motion.section
      layout
      className="fx-membership-gradient relative w-full overflow-hidden rounded-[var(--fx-radius-hero)] p-3.5 text-right shadow-[0_18px_40px_rgba(0,0,0,0.35)]"
      aria-label="اشتراک و اعتبار"
      data-expanded={expanded}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -start-8 -top-12 h-44 w-44 rounded-[999px] bg-white/30 blur-3xl"
      />

      <div className="relative z-10">
        {/* Grip + header: pulling this down reveals the full card. */}
        <div
          className="cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          style={{ touchAction: "none" }}
        >
          <button
            type="button"
            onClick={toggleExpanded}
            className="no-tap-min mx-auto flex w-full items-center justify-center pb-1.5 pt-0.5"
            aria-label={expanded ? "بستن جزئیات اشتراک" : "باز کردن جزئیات اشتراک"}
            aria-expanded={expanded}
          >
            <span
              aria-hidden
              className="h-[3px] w-10 rounded-full bg-[var(--fx-text-on-brand)]/45"
            />
          </button>

          <div
            role="button"
            tabIndex={0}
            aria-expanded={expanded}
            onClick={toggleExpanded}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setExpanded((v) => !v);
              }
            }}
            className="flex items-center justify-between gap-3"
          >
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
              {!expanded ? (
                <p className="mt-1 text-[10px] font-semibold text-[var(--fx-text-on-brand)]/60">
                  برای مشاهده جزئیات به پایین بکشید
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {statusActive ? (
                <span className="inline-flex items-center gap-1.5 rounded-[var(--fx-radius-pill)] bg-[var(--fx-canvas)]/85 px-2.5 py-1 text-[10.5px] font-bold text-[var(--fx-text-primary)]">
                  <span
                    className="h-1.5 w-1.5 rounded-[999px] bg-[var(--fx-success)]"
                    aria-hidden
                  />
                  فعال
                </span>
              ) : null}
              <span
                className="flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/25 bg-[var(--fx-canvas)]/15 text-[var(--fx-text-on-brand)] transition-transform duration-300"
                style={{ transform: expanded ? "rotate(180deg)" : "none" }}
                aria-hidden
              >
                <ChevronDown size={17} />
              </span>
            </div>
          </div>
        </div>

        <motion.div
          initial={false}
          animate={{ height: expanded ? "auto" : 0, opacity: expanded ? 1 : 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
          aria-hidden={!expanded}
        >
          <div className="mt-3 flex items-stretch gap-2">
            <button
              type="button"
              onClick={onCodeAction}
              disabled={requesting}
              className="flex min-h-12 flex-1 items-center gap-2 rounded-2xl border border-white/15 bg-black px-2 py-1.5 text-right shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-colors active:bg-black/85 disabled:opacity-70"
              aria-expanded={codeVisible}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--fx-brand)] text-black">
                {requesting ? (
                  <Loader2 size={17} className="animate-spin" aria-hidden />
                ) : (
                  <QrCode size={17} aria-hidden />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-extrabold text-white">
                  {codeVisible ? "بستن کد اعتبار" : "دریافت کد اعتبار"}
                </span>
                <span className="mt-0.5 block truncate text-[10px] font-medium text-white/60">
                  {codeVisible ? "کد فعال شما نمایش داده می‌شود" : "نمایش کد ورود باشگاه"}
                </span>
              </span>
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition-transform duration-300"
                style={{ transform: codeVisible ? "rotate(90deg)" : "none" }}
                aria-hidden
              >
                <ChevronLeft size={16} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/subscriptions")}
              className="flex w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-white/20 bg-black/25 px-1 py-1.5 backdrop-blur-sm transition-colors active:bg-black/35"
              aria-label="خرید اشتراک"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--fx-brand)] text-black">
                <Plus size={18} aria-hidden />
              </span>
              <span className="text-[9.5px] font-bold text-white">
                خرید اشتراک
              </span>
            </button>
          </div>

          {inCooldown ? (
            <p
              className="mt-2 text-[10.5px] font-bold tabular-nums text-[var(--fx-danger)]"
              role="status"
            >
              دریافت بعدی تا <span dir="ltr">{formatCountdown(cooldownMs)}</span> دیگر
            </p>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-2 flex items-start gap-1.5 rounded-xl border border-[rgba(255,138,128,0.4)] bg-[var(--fx-danger-soft)] px-2.5 py-1.5 text-[10.5px] text-[var(--fx-danger)]"
            >
              <AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden />
              <p className="text-right leading-relaxed">{error}</p>
            </div>
          ) : null}

          {codeVisible && activeToken ? (
            <div className="mt-2.5 rounded-2xl border border-white/20 bg-black p-3 text-center">
              <p className="text-[10px] font-semibold text-white/60">کد اعتبار شما</p>
              <code
                dir="ltr"
                className="mt-1 block font-mono text-[24px] font-black leading-none tracking-[0.28em] text-white ps-[0.28em]"
                aria-label={`کد ${activeToken.token_code}`}
              >
                {activeToken.token_code}
              </code>
              <div className="mt-2.5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--fx-brand)] px-4 text-[11.5px] font-bold text-black"
                  aria-live="polite"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 size={14} aria-hidden /> کپی شد
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden /> کپی کد
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCode(false)}
                  className="inline-flex min-h-10 items-center rounded-full border border-white/25 px-3 text-[11px] font-bold text-white/85"
                >
                  بستن
                </button>
              </div>
              <p className="mt-2 text-[9.5px] leading-relaxed text-white/55">
                این کد را به باشگاه‌دار بدهید. تا تأیید باشگاه از اعتبار شما کم نمی‌شود.
              </p>
            </div>
          ) : (
            <>
              {!activeToken ? (
                <button
                  type="button"
                  onClick={requestToken}
                  disabled={!canGenerate}
                  className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/30 bg-white/10 text-[11px] font-bold text-[var(--fx-text-on-brand)] disabled:opacity-45"
                >
                  {inCooldown ? (
                    <>تا پایان انتظار ۴ ساعته</>
                  ) : remaining <= 0 ? (
                    <>اعتبار باقی‌مانده ندارید</>
                  ) : (
                    <>
                      <Ticket size={14} aria-hidden /> ساخت کد اعتبار جدید
                    </>
                  )}
                </button>
              ) : null}

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-[14px] border border-white/35 bg-[linear-gradient(158deg,#ffc287_0%,#ff9a4a_46%,#f97316_100%)] px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_6px_14px_rgba(74,16,4,0.24)]">
                  <p className="text-[9px] font-bold text-[#4a160c]/70">روز باقی‌مانده</p>
                  <p className="mt-1 flex items-baseline gap-1 text-[#4a160c]">
                    <span className="text-[17px] font-black leading-none tabular-nums">
                      {days !== null ? Math.max(0, days).toLocaleString("fa-IR") : "—"}
                    </span>
                    {days !== null ? (
                      <span className="text-[8.5px] font-bold text-[#4a160c]/65">روز</span>
                    ) : null}
                  </p>
                  {dayProgress !== null ? (
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-[999px] bg-white/45">
                      <div
                        className="h-full rounded-[999px] bg-[#4a160c]"
                        style={{ width: `${dayProgress}%` }}
                      />
                    </div>
                  ) : null}
                </div>

                <div className="rounded-[14px] border border-white/35 bg-[linear-gradient(158deg,#ffc287_0%,#ff9a4a_46%,#f97316_100%)] px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_6px_14px_rgba(74,16,4,0.24)]">
                  <p className="text-[9px] font-bold text-[#4a160c]/70">اعتبار باقی‌مانده</p>
                  <p className="mt-1 flex items-baseline gap-1 text-[#4a160c]">
                    <span className="text-[17px] font-black leading-none tabular-nums">
                      {tokensRem !== null ? Math.max(0, tokensRem).toLocaleString("fa-IR") : "—"}
                    </span>
                    {tokensTotal !== null ? (
                      <span className="text-[8.5px] font-bold text-[#4a160c]/65">
                        از {tokensTotal.toLocaleString("fa-IR")} اعتبار
                      </span>
                    ) : null}
                  </p>
                  {tokenProgress !== null ? (
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-[999px] bg-white/45">
                      <div
                        className="h-full rounded-[999px] bg-[#4a160c]"
                        style={{ width: `${tokenProgress}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              </div>

              {typeof activeCount === "number" && activeCount > 0 ? (
                <p className="mt-2 text-[9.5px] font-semibold text-[var(--fx-text-on-brand)]/60">
                  {activeCount.toLocaleString("fa-IR")} کد اعتبار فعال
                </p>
              ) : null}
            </>
          )}
        </motion.div>
      </div>
    </motion.section>
  );
}
