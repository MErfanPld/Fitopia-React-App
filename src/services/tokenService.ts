// src/services/tokenService.ts
import type { Token } from "../types/token";
import { API_BASE_URL } from "../config";

const getAuthToken = (): string => {
  return (
    localStorage.getItem("accessToken") ||
    localStorage.getItem("access") ||
    localStorage.getItem("fitopia_auth_token") ||
    localStorage.getItem("fitopia_access_token") ||
    ""
  );
};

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

async function parseError(response: Response): Promise<TokenRequestError> {
  let errorData: Record<string, unknown> = {};
  try {
    errorData = await response.json();
  } catch {
    errorData = {};
  }

  const message =
    (typeof errorData.message === "string" && errorData.message) ||
    (typeof errorData.detail === "string" && errorData.detail) ||
    (Array.isArray(errorData.non_field_errors) &&
      String(errorData.non_field_errors[0])) ||
    (response.status === 401
      ? "لطفاً دوباره وارد حساب کاربری خود شوید."
      : response.status === 403
        ? "اجازه صدور اعتبار ندارید."
        : "امکان دریافت اعتبار نیست.");

  let code = (errorData.code as TokenErrorCode | undefined) || undefined;
  if (
    !code &&
    /۴\s*ساعت|4\s*hour|ساعت.*صدور|صدور.*ساعت|cooldown|too soon/i.test(message)
  ) {
    code = "cooldown";
  }
  if (!code && /اشتراک|subscription/i.test(message) && /ندار|no /i.test(message)) {
    code = "no_subscription";
  }
  if (!code && /اعتبار|token/i.test(message) && /ندار|کافی|no /i.test(message)) {
    code = "no_tokens";
  }

  const ra =
    errorData.retry_after_seconds ??
    errorData.retry_after ??
    errorData.seconds_remaining ??
    errorData.wait_seconds;

  let seconds_remaining: number | null = null;
  if (typeof ra === "number" && ra > 0) seconds_remaining = ra;
  if (typeof ra === "string" && !Number.isNaN(Number(ra))) {
    seconds_remaining = Number(ra);
  }

  return new TokenRequestError(message, {
    status: response.status,
    code,
    seconds_remaining,
    unlock_at:
      typeof errorData.unlock_at === "string" ? errorData.unlock_at : null,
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
    const token = getAuthToken();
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

  /**
   * GET /api/tokens/my/active/
   * Single object or list of active tokens.
   */
  async getActiveToken(): Promise<Token | null> {
    const token = getAuthToken();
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

  /**
   * POST /api/tokens/request/
   * - {} → universal
   * - { gym_id } → gym-specific
   * 200 = existing active, 201 = new
   * 400 = business error (cooldown, no tokens, …) — throws TokenRequestError
   */
  async purchaseToken(gymId?: number | null): Promise<{ token: Token; status: number }> {
    const token = getAuthToken();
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
