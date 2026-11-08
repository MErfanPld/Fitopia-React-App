/**
 * Legacy route /subscriptions/payment — the purchase flow now lives on the plan details page
 * (/subscriptions/:planId). Kept so old links and history entries still work.
 */
import { Navigate, useLocation } from "react-router-dom";

export function PaymentPage() {
  const state = useLocation().state as { planId?: number; plan?: { id?: number } } | null;
  const id = state?.planId ?? state?.plan?.id;
  return <Navigate to={id ? `/subscriptions/${id}` : "/subscriptions"} replace />;
}
