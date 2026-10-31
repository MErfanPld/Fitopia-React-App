// src/services/tokenService.ts
import type { Token } from "../types/token";
import { API_BASE_URL } from "../config";
import { getFreshAccessToken } from "../utils/jwt";

/** Fresh (auto-refreshed) access token from either storage; "" if the session is gone. */
const getAuthToken = async (): Promise<string> => (await getFreshAccessToken()) ?? "";

export type TokenErrorCode =
  | "cooldown"
  | "no_tokens"
  | "no_subscription"
  | "gym_not_in_plan"
  | "plan_has_no_gyms"
  | string;

export class TokenRequestError extends Error {
  status: number;
  code?: TokenErrorCode;
  seconds_remaining?: number | null;
  unlock_at?: string | null;
  data?: unknown;

  constructor(
    message: string,
    opts: {
      status: number;
      code?: TokenErrorCode;
      seconds_remaining?: number | null;
      unlock_at?: string | null;
      data?: unknown;
    },
  ) {
    super(message);
    this.name = "TokenRequestError";
    this.status = opts.status;
    this.code = opts.code;
    this.seconds_remaining = opts.seconds_remaining ?? null;
    this.unlock_at = opts.unlock_at ?? null;
    this.data = opts.data;
  }
}

/** Django often returns scalar fields as single-element arrays */
function firstOf(v: unknown): unknown {
  if (Array.isArray(v)) return v.length > 0 ? v[0] : undefined;
  return v;
}

function asString(v: unknown): string | null {
  const x = firstOf(v);
  if (typeof x === "string" && x.trim()) return x;
  if (typeof x === "number") return String(x);
  return null;
}

function asNumber(v: unknown): number | null {
  const x = firstOf(v);
  if (typeof x === "number" && Number.isFinite(x)) return x;
  if (typeof x === "string" && x.trim() && !Number.isNaN(Number(x))) {
    return Number(x);
  }
  return null;
}

async function parseError(response: Response): Promise<TokenRequestError> {
  let errorData: Record<string, unknown> = {};
  try {
    errorData = await response.json();
  } catch {
    errorData = {};
  }

  const nested =
    errorData.errors && typeof errorData.errors === "object"
      ? (errorData.errors as Record<string, unknown>)
      : {};

  const message =
    asString(errorData.message) ||
    asString(nested.message) ||
    asString(errorData.detail) ||
    asString(errorData.non_field_errors) ||
    (response.status === 401
      ? "لطفاً دوباره وارد حساب کاربری خود شوید."
      : response.status === 403
        ? "اجازه صدور اعتبار ندارید."
        : "امکان دریافت اعتبار نیست.");

  let code =
    (asString(errorData.code) as TokenErrorCode | null) ||
    (asString(nested.code) as TokenErrorCode | null) ||
    undefined;

  if (
    !code &&
    /۴\s*ساعت|4\s*ساعت|4\s*hour|ساعت.*صدور|صدور.*ساعت|cooldown|too soon/i.test(
      message,
    )
  ) {
    code = "cooldown";
  }
  if (!code && /اشتراک|subscription/i.test(message) && /ندار|no /i.test(message)) {
    code = "no_subscription";
  }
  if (!code && /اعتبار|token/i.test(message) && /ندار|کافی|no /i.test(message)) {
    code = "no_tokens";
  }

  const seconds_remaining =
    asNumber(errorData.seconds_remaining) ??
    asNumber(nested.seconds_remaining) ??
    asNumber(errorData.retry_after_seconds) ??
    asNumber(errorData.retry_after) ??
    asNumber(errorData.wait_seconds);

  const unlock_at =
    asString(errorData.unlock_at) || asString(nested.unlock_at) || null;

  return new TokenRequestError(message, {
    status: response.status,
    code,
    seconds_remaining,
    unlock_at,
    data: errorData,
  });
}

function unwrapToken(data: unknown): Token | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d.token_code || d.id) return data as Token;
  if (d.token && typeof d.token === "object") return d.token as Token;
  if (d.data && typeof d.data === "object") return d.data as Token;
  return null;
}

export const tokenService = {
  async getMyTokens(): Promise<Token[]> {
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/tokens/my/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    if (!response.ok) throw await parseError(response);
    const data = await response.json();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.tokens)) return data.tokens;
    return [];
  },

  async getActiveToken(): Promise<Token | null> {
    const token = await getAuthToken();
    const response = await fetch(`${API_BASE_URL}/tokens/my/active/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    if (response.status === 404) return null;
    if (!response.ok) {
      if (response.status === 405 || response.status === 501) return null;
      throw await parseError(response);
    }
    const data = await response.json();
    if (Array.isArray(data)) {
      return this.pickActive(data);
    }
    if (data && Array.isArray(data.results)) return this.pickActive(data.results);
    if (data && Array.isArray(data.tokens)) return this.pickActive(data.tokens);
    return unwrapToken(data);
  },

  pickActive(list: Token[]): Token | null {
    const first = list.find(
      (x) =>
        x &&
        x.token_code &&
        (x.status === "active" || x.is_valid !== false) &&
        (typeof x.seconds_remaining !== "number" || x.seconds_remaining > 0),
    );
    return first ? unwrapToken(first) : null;
  },

  async purchaseToken(gymId?: number | null): Promise<{ token: Token; status: number }> {
    const token = await getAuthToken();
    const body: Record<string, unknown> =
      gymId === undefined || gymId === null ? {} : { gym_id: gymId };

    const response = await fetch(`${API_BASE_URL}/tokens/request/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) throw await parseError(response);
    const data = await response.json();
    const parsed = unwrapToken(data);
    if (!parsed) throw new Error("پاسخ نامعتبر از سرور");
    return { token: parsed, status: response.status };
  },
};

export default tokenService;
