/**
 * Test checkout — Route: /subscriptions/payment/test?payment_id=<id>
 * Only reachable through a backend-created TEST transaction (PAYMENT_MODE=test). This page never decides anything:
 * the buttons ask the backend (POST payments/<id>/test-complete/) which records the decision, verifies and activates.
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, FlaskConical, Loader2 } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { paymentService, type PaymentState } from "../services/paymentService";

export const TEST_NOTICE = "پرداخت آزمایشی — این خرید بدون کسر وجه واقعی انجام می‌شود.";

export function PaymentTestPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = Number(params.get("payment_id"));
  const valid = Number.isInteger(id) && id > 0;
  const [pay, setPay] = useState<PaymentState | null>(null);
  const [error, setError] = useState<string | null>(valid ? null : "شناسه‌ی پرداخت نامعتبر است.");
  const [busy, setBusy] = useState<null | "approve" | "fail" | "cancel">(null);

  useEffect(() => {
    document.title = "FITOPIA | پرداخت آزمایشی";
    if (!valid) return;
    paymentService.getPayment(id).then((p) => {
      if (!p.is_test || p.status !== "pending") navigate(`/subscriptions/payment/result?payment_id=${id}`, { replace: true });
      else setPay(p);
    }).catch(() => setError("تراکنش پیدا نشد یا دسترسی ندارید."));
  }, [id, valid, navigate]);

  const act = async (action: "approve" | "fail" | "cancel") => {
    if (busy) return;
    setBusy(action);
    setError(null);
    try {
      await paymentService.completeTest(id, action);
      navigate(`/subscriptions/payment/result?payment_id=${id}`, { replace: true });
    } catch (e) {
      const st = (e as { response?: { status?: number } }).response?.status;
      setError(st === 404 ? "پرداخت آزمایشی در این محیط فعال نیست." : "انجام عملیات ممکن نشد. دوباره تلاش کنید.");
      setBusy(null);
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4 pt-2">
          <div role="note" className="flex items-start gap-2.5 rounded-2xl border border-[rgba(255,179,92,0.35)] bg-[var(--fx-warn-soft)] px-4 py-3">
            <FlaskConical size={18} className="mt-0.5 shrink-0 text-[var(--fx-warn)]" aria-hidden />
            <p className="text-sm font-bold leading-relaxed text-[var(--fx-warn)]">{TEST_NOTICE}</p>
          </div>

          <section className="space-y-3 rounded-2xl border border-[var(--fx-border-strong)] bg-[var(--fx-surface-2)] p-5">
            <h1 className="fx-page-title font-extrabold">تأیید خرید اشتراک</h1>
            {pay ? (
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-white/60">اشتراک</dt><dd className="font-bold text-white">{pay.plan_name}</dd></div>
                <div className="flex justify-between"><dt className="text-white/60">مبلغ</dt><dd className="font-bold tabular-nums text-primary">{pay.amount.toLocaleString("fa-IR")} تومان</dd></div>
                <div className="flex justify-between"><dt className="text-white/60">نوع تراکنش</dt><dd className="font-bold text-[var(--fx-warn)]">TEST</dd></div>
              </dl>
            ) : !error ? <div className="skeleton h-20 rounded-xl" aria-busy="true" /> : null}
          </section>

          {error ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-4 py-3 text-sm text-[var(--fx-danger)]">
              <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden /><p>{error}</p>
            </div>
          ) : null}

          {pay ? (
            <div className="space-y-2.5">
              <button type="button" disabled={!!busy} onClick={() => void act("approve")} className="btn btn-primary inline-flex min-h-14 w-full items-center justify-center gap-2 text-sm font-bold disabled:opacity-60">
                {busy === "approve" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : null} تأیید و تکمیل خرید آزمایشی
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" disabled={!!busy} onClick={() => void act("fail")} className="min-h-12 rounded-xl border border-white/15 bg-white/[0.05] text-sm font-semibold text-white/85 disabled:opacity-60">شبیه‌سازی پرداخت ناموفق</button>
                <button type="button" disabled={!!busy} onClick={() => void act("cancel")} className="min-h-12 rounded-xl border border-white/15 bg-white/[0.05] text-sm font-semibold text-white/85 disabled:opacity-60">انصراف</button>
              </div>
            </div>
          ) : null}
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
