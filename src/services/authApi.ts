/**
 * Unauthenticated account endpoints: OTP, register, OTP login, password reset.
 * Shapes follow the backend contract provided for this release; the dev OTP is fixed
 * server-side and no SMS is sent yet.
 */

import { apiUrl } from "../config";

export type OtpPurpose = "register" | "login";

export interface OtpSendResult {
  /** seconds the code stays valid (backend: 120) */
  expires_in: number;
  /** seconds until a new code may be requested (backend: 60) */
  resend_after: number;
}

export interface AuthSession {
  tokens: { access: string; refresh: string };
  user?: Record<string, unknown>;
  is_staff_user?: boolean;
}

export class AuthApiError extends Error {
  status: number;
  /** first message per field, e.g. { otp_code: "..." } */
  fields: Record<string, string>;
  /** seconds from the Retry-After header (429) */
  retryAfter: number | null;

  constructor(
    message: string,
    opts: { status: number; fields?: Record<string, string>; retryAfter?: number | null },
  ) {
    super(message);
    this.name = "AuthApiError";
    this.status = opts.status;
    this.fields = opts.fields ?? {};
    this.retryAfter = opts.retryAfter ?? null;
  }
}

function firstMessage(v: unknown): string | null {
  const x = Array.isArray(v) ? v[0] : v;
  return typeof x === "string" && x.trim() ? x : null;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthApiError("ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.", { status: 0 });
  }

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;

  if (!res.ok) {
    const fields: Record<string, string> = {};
    if (data && typeof data === "object") {
      for (const [k, v] of Object.entries(data)) {
        const m = firstMessage(v);
        if (m) fields[k] = m;
      }
    }
    const ra = Number(res.headers.get("Retry-After"));
    const message =
      firstMessage(data?.detail) ||
      firstMessage(data?.message) ||
      firstMessage(data?.error) ||
      firstMessage(data?.non_field_errors) ||
      `خطای سرور (${res.status})`;
    throw new AuthApiError(message, {
      status: res.status,
      fields,
      retryAfter: Number.isFinite(ra) && ra > 0 ? ra : null,
    });
  }
  return (data ?? {}) as T;
}

function withDefaults(r: Partial<OtpSendResult> | null | undefined): OtpSendResult {
  return {
    expires_in: typeof r?.expires_in === "number" ? r.expires_in : 120,
    resend_after: typeof r?.resend_after === "number" ? r.resend_after : 60,
  };
}

export const authApi = {
  async sendOtp(phone_number: string, purpose: OtpPurpose): Promise<OtpSendResult> {
    return withDefaults(await post<Partial<OtpSendResult>>("/accounts/otp/send/", { phone_number, purpose }));
  },

  register(payload: {
    phone_number: string;
    otp_code: string;
    gender: "male" | "female";
    /** required by the API (blank → 400) */
    full_name: string;
    /** Gregorian YYYY-MM-DD, required */
    birth_date: string;
    password?: string;
    username?: string;
  }): Promise<AuthSession> {
    return post<AuthSession>("/accounts/register/", payload);
  },

  loginOtp(payload: { phone_number: string; otp_code: string; remember_me?: boolean }): Promise<AuthSession> {
    return post<AuthSession>("/accounts/login/otp/", payload);
  },

  /** Always 200 — even for unknown numbers (never reveal whether the number exists). */
  async forgotPassword(phone_number: string): Promise<OtpSendResult> {
    return withDefaults(await post<Partial<OtpSendResult>>("/accounts/password/forgot/", { phone_number }));
  },

  resetPassword(payload: {
    phone_number: string;
    otp_code: string;
    new_password: string;
    confirm_password: string;
  }): Promise<unknown> {
    return post<unknown>("/accounts/password/reset/", payload);
  },
};

/** User-facing Persian message for an API failure. */
export function describeAuthError(err: unknown, fallback = "خطایی رخ داد. دوباره تلاش کنید."): string {
  if (!(err instanceof AuthApiError)) return fallback;
  if (err.status === 0) return err.message;
  if (err.status >= 500) return "سرویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.";
  if (err.status === 429) {
    const wait = err.retryAfter
      ? err.retryAfter >= 60
        ? ` (حدود ${Math.ceil(err.retryAfter / 60).toLocaleString("fa-IR")} دقیقه)`
        : ` (حدود ${err.retryAfter.toLocaleString("fa-IR")} ثانیه)`
      : "";
    return `تعداد تلاش‌ها بیش از حد مجاز است. چند دقیقه بعد دوباره تلاش کنید${wait}.`;
  }
  if (err.fields.otp_code) return "کد نامعتبر یا منقضی شده است.";
  if (err.fields.phone_number) return err.fields.phone_number;
  return err.message || fallback;
}

/** True when the failure means "this OTP is wrong/expired" (counts toward the 5-attempt lock). */
export function isOtpCodeError(err: unknown): boolean {
  return err instanceof AuthApiError && err.status === 400 && !!err.fields.otp_code;
}
