import apiClient from "./apiClient";
import { isSafeRedirect } from "../utils/safeRedirect";

/**
 * Backend contract (Fitopia-API subscriptions app):
 *  POST /subscriptions/purchase/ {plan_id, use_discount} (+Idempotency-Key)
 *    free plan  → 201 {subscription,…}
 *    paid plan  → 202 {payment_id, status:"pending", amount, redirect_url, expires_at}
 *    repeat key → 200/202 {payment_id, status, amount}
 *    errors     → 409 free_plan_already_used · 503 payment_unavailable · 502 gateway_error
 *  GET /subscriptions/payments/<id>/ → {payment_id, status: pending|paid|failed|expired, amount, subscription_id, expires_at}
 * The gateway callback is handled by the backend (server-to-server verify); the browser's return
 * parameters are never trusted — only GET payments/<id>/ decides the outcome.
 */

export type PaymentStatus = "pending" | "paid" | "failed" | "expired" | "cancelled";

export interface PurchaseResult {
  kind: "free_activated" | "redirect" | "pending" | "paid";
  paymentId?: number;
  redirectUrl?: string;
}

export interface PaymentState {
  payment_id: number;
  status: PaymentStatus;
  amount: number;
  subscription_id: number | null;
  expires_at?: string | null;
  is_test?: boolean;
  plan_id?: number;
  plan_name?: string;
  created_at?: string;
}

export class PurchaseError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "PurchaseError";
    this.status = status;
    this.code = code;
  }
}

const PENDING_KEY = "fitopia_pending_payment";

export function rememberPendingPayment(id: number): void {
  try {
    sessionStorage.setItem(PENDING_KEY, String(id));
  } catch {
    /* ignore */
  }
}
export function recallPendingPayment(): number | null {
  try {
    const n = Number(sessionStorage.getItem(PENDING_KEY));
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}
export function forgetPendingPayment(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

export const paymentService = {
  async purchase(planId: number, idempotencyKey: string): Promise<PurchaseResult> {
    try {
      const res = await apiClient.post(
        "/subscriptions/purchase/",
        { plan_id: planId, use_discount: false },
        { headers: { "Idempotency-Key": idempotencyKey } },
      );
      const d = (res.data ?? {}) as Record<string, unknown>;
      const id = typeof d.payment_id === "number" ? d.payment_id : undefined;
      if (res.status === 201 && !id) return { kind: "free_activated" };
      if (d.status === "paid") return { kind: "paid", paymentId: id };
      if (id && d.redirect_url !== undefined) {
        if (!isSafeRedirect(d.redirect_url, window.location.origin)) throw new PurchaseError("آدرس درگاه پرداخت نامعتبر است.", 502, "bad_redirect");
        return { kind: "redirect", paymentId: id, redirectUrl: d.redirect_url };
      }
      if (id) return { kind: "pending", paymentId: id };
      return { kind: "free_activated" };
    } catch (e) {
      if (e instanceof PurchaseError) throw e;
      const err = e as { response?: { status?: number; data?: { detail?: string; code?: string } }; message?: string };
      const status = err.response?.status ?? 0;
      const detail = err.response?.data?.detail;
      const msg =
        status === 0
          ? "ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید."
          : status === 503
            ? "پرداخت آنلاین در حال حاضر فعال نیست."
            : status >= 500
              ? detail || "ارتباط با درگاه پرداخت برقرار نشد؛ بعداً تلاش کنید."
              : detail || "ثبت درخواست خرید انجام نشد.";
      throw new PurchaseError(msg, status, err.response?.data?.code);
    }
  },

  /** Test mode only (PAYMENT_MODE=test): asks the BACKEND to approve/fail/cancel; the backend decides and activates. */
  async completeTest(id: number, action: "approve" | "fail" | "cancel"): Promise<PaymentState> {
    const res = await apiClient.post<PaymentState>(`/subscriptions/payments/${id}/test-complete/`, { action });
    return res.data;
  },

  async listPayments(): Promise<PaymentState[]> {
    const res = await apiClient.get("/subscriptions/payments/");
    const d = res.data as PaymentState[] | { results?: PaymentState[] };
    return Array.isArray(d) ? d : (d.results ?? []);
  },

  async getPayment(id: number): Promise<PaymentState> {
    const res = await apiClient.get<PaymentState>(`/subscriptions/payments/${id}/`);
    return res.data;
  },
};
