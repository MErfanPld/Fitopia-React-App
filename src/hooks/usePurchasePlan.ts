import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { paymentService, PurchaseError, rememberPendingPayment } from "../services/paymentService";

/**
 * Starts a purchase exactly once per attempt (ref lock + Idempotency-Key reused on retry of the same plan).
 * Paid → browser leaves for the gateway; the result is decided later by /subscriptions/payment/result via the API.
 */
export function usePurchasePlan() {
  const navigate = useNavigate();
  const lock = useRef(false);
  const keys = useRef(new Map<number, string>());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const purchase = useCallback(async (planId: number) => {
    if (lock.current) return;
    lock.current = true;
    setLoading(true);
    setError(null);
    let key = keys.current.get(planId);
    if (!key) {
      key = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      keys.current.set(planId, key);
    }
    try {
      const r = await paymentService.purchase(planId, key);
      if (r.kind === "redirect" && r.redirectUrl && r.paymentId) {
        rememberPendingPayment(r.paymentId);
        window.location.assign(r.redirectUrl); // keep `loading` true: the page is being replaced
        return;
      }
      if (r.paymentId) {
        rememberPendingPayment(r.paymentId);
        navigate(`/subscriptions/payment/result?payment_id=${r.paymentId}`, { replace: true });
        return;
      }
      // free plan: confirmed by the result page via /subscriptions/my/
      navigate("/subscriptions/payment/result?free=1", { replace: true, state: { planId } });
    } catch (e) {
      keys.current.delete(planId); // a failed attempt may be retried with a fresh key
      setError(e instanceof PurchaseError ? e.message : "ثبت درخواست خرید انجام نشد.");
      lock.current = false;
      setLoading(false);
    }
  }, [navigate]);

  return { purchase, loading, error };
}
