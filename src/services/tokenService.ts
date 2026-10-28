import type { Token } from "../types/token";
import { API_BASE_URL } from "../config";

const getAuthToken = (): string =>
  localStorage.getItem("accessToken") ||
  localStorage.getItem("access") ||
  localStorage.getItem("fitopia_auth_token") ||
  localStorage.getItem("fitopia_access_token") ||
  "";

async function parseError(response: Response): Promise<Error> {
  let errorMessage = "مشکلی در ارتباط با سرور پیش آمده است.";
  let retryAfter: number | null = null;
  try {
    const errorData = await response.json();
    if (typeof errorData.detail === "string") errorMessage = errorData.detail;
    else if (typeof errorData.message === "string") errorMessage = errorData.message;
    else if (Array.isArray(errorData.non_field_errors))
      errorMessage = errorData.non_field_errors.join(" ");
    const ra =
      errorData.retry_after_seconds ??
      errorData.retry_after ??
      errorData.seconds_remaining ??
      errorData.wait_seconds;
    if (typeof ra === "number" && ra > 0) retryAfter = ra;
    if (typeof ra === "string" && !Number.isNaN(Number(ra))) retryAfter = Number(ra);
  } catch {
    if (response.status === 401) errorMessage = "لطفاً دوباره وارد حساب کاربری خود شوید.";
    else if (response.status === 404) errorMessage = "اعتباری یافت نشد.";
    else if (response.status === 403) errorMessage = "اجازه صدور اعتبار ندارید.";
  }
  if (/۴\s*ساعت|4\s*hour|ساعت.*صدور|صدور.*ساعت|cooldown|too soon/i.test(errorMessage)) {
    if (!/ساعت|دقیقه|minute|hour/i.test(errorMessage)) {
      errorMessage = "پس از تأیید باشگاه، تا ۴ ساعت امکان صدور اعتبار جدید وجود ندارد.";
    }
  }
  const err = new Error(errorMessage) as Error & { retry_after_seconds?: number | null; status?: number };
  err.retry_after_seconds = retryAfter;
  err.status = response.status;
  return err;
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
    const response = await fetch(`${API_BASE_URL}/tokens/my/`, {
      headers: { Authorization: `Bearer ${getAuthToken()}`, Accept: "application/json" },
    });
    if (!response.ok) throw await parseError(response);
    const data = await response.json();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.tokens)) return data.tokens;
    return [];
  },

  async getActiveToken(): Promise<Token | null> {
    const response = await fetch(`${API_BASE_URL}/tokens/my/active/`, {
      headers: { Authorization: `Bearer ${getAuthToken()}`, Accept: "application/json" },
    });
    if (response.status === 404) return null;
    if (!response.ok) {
      if (response.status === 405 || response.status === 501) return null;
      throw await parseError(response);
    }
    return unwrapToken(await response.json());
  },

  async getActiveTokensCount(): Promise<number> {
    try {
      if (await this.getActiveToken()) return 1;
      const tokens = await this.getMyTokens();
      return tokens.filter((t) => t.status === "active" && (t.is_valid === undefined || t.is_valid)).length;
    } catch {
      return 0;
    }
  },

  async purchaseToken(gymId?: number | null): Promise<Token> {
    const body: Record<string, unknown> =
      gymId === undefined || gymId === null ? {} : { gym_id: gymId };
    const response = await fetch(`${API_BASE_URL}/tokens/request/`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getAuthToken()}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw await parseError(response);
    const parsed = unwrapToken(await response.json());
    if (!parsed) throw new Error("پاسخ نامعتبر از سرور");
    return parsed;
  },
};

export default tokenService;
