import { Token } from "../types/token";
import { apiUrl } from "../config";

const getAuthToken = (): string => {
  return (
    localStorage.getItem("accessToken") ||
    localStorage.getItem("access") ||
    sessionStorage.getItem("access") ||
    ""
  );
};

const handleApiError = async (response: Response): Promise<never> => {
  let errorMessage = "مشکلی در ارتباط با سرور پیش آمده است.";
  try {
    const errorData = await response.json();
    if (errorData.detail) errorMessage = errorData.detail;
    else if (errorData.message) errorMessage = errorData.message;
  } catch {
    if (response.status === 401) errorMessage = "لطفاً دوباره وارد حساب کاربری خود شوید.";
    else if (response.status === 404) errorMessage = "اعتباری یافت نشد.";
  }
  throw new Error(errorMessage);
};

export const tokenService = {
  async getMyTokens(): Promise<Token[]> {
    const token = getAuthToken();
    const response = await fetch(apiUrl("/tokens/my/"), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });
    if (!response.ok) await handleApiError(response);
    return response.json();
  },

  async getActiveTokensCount(): Promise<number> {
    try {
      const tokens = await this.getMyTokens();
      return tokens.filter((t) => t.status === "active" && t.is_valid === true).length;
    } catch {
      return 0;
    }
  },

  async purchaseToken(gymId?: number | null): Promise<Token> {
    const token = getAuthToken();
    const body: Record<string, unknown> =
      gymId === undefined || gymId === null ? {} : { gym_id: gymId };

    const response = await fetch(apiUrl("/tokens/request/"), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) await handleApiError(response);
    return response.json();
  },
};
