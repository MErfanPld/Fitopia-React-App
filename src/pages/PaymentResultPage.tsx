/**
 * Payment result — Route: /subscriptions/payment/result?payment_id=<id>
 * The gateway/callback query parameters (status, success, …) are IGNORED: the outcome is read only from
 * GET /subscriptions/payments/<id>/ (backend verified server-to-server). Success additionally requires
 * GET /subscriptions/my/ to show an active subscription before redirecting to the credits page.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw, XCircle } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import apiClient from "../services/apiClient";
import { MAX_POLLS, pollDelayMs } from "../utils/paymentPolling";
import { forgetPendingPayment, paymentService, recallPendingPayment, type PaymentStatus } from "../services/paymentService";

type Phase = "checking" | "pending" | PaymentStatus | "paid_unconfirmed" | "no_payment" | "error";


async function hasActiveSubscription(): Promise<boolean> {
  try {
    const r = await apiClient.get<{ is_active?: boolean; tokens_remaining?: number | null }>("/subscriptions/my/");
    return Boolean(r.data && (r.data.is_active ?? r.data.tokens_remaining != null));
  } catch {
    return false;
  }
}

export function PaymentResultPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const rawId = Number(params.get("payment_id"));
  const isFree = params.get("free") === "1" && !!(location.state as { planId?: number } | null)?.planId;
  const paymentId = Number.isInteger(rawId) && rawId > 0 ? rawId : recallPendingPayment();
  const [phase, setPhase] = useState<Phase>("checking");
  const alive = useRef(true);

  const succeed = useCallback(async (): Promise<boolean> => {
    if (!(await hasActiveSubscription())) return false;
    forgetPendingPayment();
    navigate("/gym-access/tokens", { replace: true, state: { paymentSuccess: true } });
    return true;
  }, [navigate]);

  const run = useCallback(async () => {
    setPhase("checking");
    if (isFree) {
      if (!(await succeed()) && alive.current) setPhase("paid_unconfirmed");
      return;
    }
    if (!paymentId) {
      setPhase("no_payment");
      return;
    }
    for (let n = 0; n < MAX_POLLS && alive.current; n++) {
      try {
        const s = await paymentService.getPayment(paymentId);
        if (!alive.current) return;
        if (s.status === "paid") {
          if (!(await succeed()) && alive.current) setPhase("paid_unconfirmed");
          return;
        }
        if (s.status === "failed" || s.status === "expired" || s.status === "cancelled") {
          forgetPendingPayment();
          setPhase(s.status);
          return;
        }
        setPhase("pending");
      } catch {
        if (alive.current) setPhase("error");
        return;
      }
      await new Promise((r) => setTimeout(r, pollDelayMs(n)));
    }
  }, [isFree, paymentId, succeed]);

  useEffect(() => {
    document.title = "FITOPIA | نتیجه پرداخت";
    alive.current = true;
    void run();
    return () => {
      alive.current = false;
    };
  }, [run]);

  const view: Record<Phase, { icon: React.ReactNode; title: string; body: string; actions: "retry" | "plans" | "history" | "none" }> = {
    checking: { icon: <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />, title: "در حال بررسی پرداخت…", body: "نتیجه از سرور تأیید می‌شود؛ لطفاً صفحه را نبندید.", actions: "none" },
    pending: { icon: <Clock className="h-8 w-8 text-[var(--fx-warn)]" aria-hidden />, title: "پرداخت هنوز تأیید نشده است", body: "هنوز پاسخی از درگاه تأیید نشده. اگر مبلغی کسر شده، چند دقیقه بعد دوباره بررسی کنید؛ اشتراک فقط پس از تأیید سرور فعال می‌شود.", actions: "retry" },
    paid: { icon: <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />, title: "پرداخت تأیید شد", body: "در حال انتقال به صفحه‌ی اعتبار…", actions: "none" },
    paid_unconfirmed: { icon: <Clock className="h-8 w-8 text-[var(--fx-warn)]" aria-hidden />, title: "اشتراک هنوز نمایش داده نمی‌شود", body: "پرداخت ثبت شده اما اشتراک فعال هنوز دریافت نشد. دوباره بررسی کنید.", actions: "retry" },
    failed: { icon: <XCircle className="h-8 w-8 text-[var(--fx-danger)]" aria-hidden />, title: "پرداخت ناموفق بود یا لغو شد", body: "مبلغی از شما ثبت نشده و اشتراکی فعال نشد. می‌توانید دوباره تلاش کنید.", actions: "plans" },
    cancelled: { icon: <XCircle className="h-8 w-8 text-white/50" aria-hidden />, title: "پرداخت لغو شد", body: "این خرید لغو شد و اشتراکی فعال نشد.", actions: "plans" },
    expired: { icon: <XCircle className="h-8 w-8 text-[var(--fx-danger)]" aria-hidden />, title: "مهلت پرداخت تمام شد", body: "این تراکنش منقضی شد. برای خرید دوباره اشتراک را انتخاب کنید.", actions: "plans" },
    no_payment: { icon: <AlertCircle className="h-8 w-8 text-white/50" aria-hidden />, title: "تراکنشی پیدا نشد", body: "شناسه‌ی پرداخت معتبری وجود ندارد.", actions: "history" },
    error: { icon: <AlertCircle className="h-8 w-8 text-[var(--fx-danger)]" aria-hidden />, title: "خطا در بررسی پرداخت", body: "ارتباط با سرور برقرار نشد. دوباره تلاش کنید؛ این بررسی امن و تکرارپذیر است.", actions: "retry" },
  };
  const v = view[phase];

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad flex min-h-[70dvh] items-center justify-center pb-[calc(6.75rem+env(safe-area-inset-bottom))]">
        <div role="status" aria-live="polite" className="mx-auto w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-[var(--fx-surface-2)] px-6 py-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">{v.icon}</div>
          <h1 className="fx-page-title font-extrabold">{v.title}</h1>
          <p className="text-sm leading-relaxed text-white/60">{v.body}</p>
          {v.actions === "retry" ? <button type="button" onClick={() => void run()} className="btn btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 text-sm"><RefreshCw size={16} aria-hidden /> بررسی دوباره</button> : null}
          {v.actions === "plans" ? <button type="button" onClick={() => navigate("/subscriptions", { replace: true })} className="btn btn-primary min-h-12 w-full text-sm">بازگشت به اشتراک‌ها</button> : null}
          {v.actions === "history" || v.actions === "retry" ? <button type="button" onClick={() => navigate("/subscriptions/history", { replace: true })} className="min-h-11 w-full text-xs font-semibold text-white/70 underline underline-offset-4">تاریخچه‌ی اشتراک</button> : null}
          {phase === "paid" ? <CheckCircle2 className="sr-only" aria-hidden /> : null}
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
