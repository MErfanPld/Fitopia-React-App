/**
 * API Service — fetch wrapper with token injection and a single, bounded refresh+retry.
 *
 * 401 policy: refresh once (shared single-flight in utils/jwt.ts) and retry the request once.
 * If it is still 401 (or the refresh fails) the session is expired: the auth-expired event is
 * emitted and a normal `{status, message, data}` error is thrown — never an internal marker.
 */

import { API_BASE_URL } from "../config";
import {
  emitAuthExpired,
  getFreshAccessToken,
  getRefreshTokenFromStorage,
  isPublicAuthEndpoint,
  isTokenAuthFailure,
  lastRefreshFailedTransiently,
  tryRefreshAccessToken,
} from "../utils/jwt";

export { API_BASE_URL };

export interface ApiRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

/** Shape thrown for every failed request (HTTP error, expired session, network failure) */
export interface ApiError {
  status: number;
  message: string;
  data: unknown;
}

const isDev = import.meta.env.DEV;

const SESSION_EXPIRED_MESSAGE = "نشست شما منقضی شده است. دوباره وارد شوید.";
const NETWORK_MESSAGE = "ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.";

class ApiService {
  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean>): string {
    const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    let url = `${API_BASE_URL}${path}`;

    if (params) {
      const queryString = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        queryString.append(key, String(value));
      });
      url += `?${queryString.toString()}`;
    }

    return url;
  }

  private buildHeaders(options: ApiRequestOptions | undefined, token: string): Record<string, string> {
    const isForm = typeof FormData !== "undefined" && options?.body instanceof FormData;
    return {
      // multipart bodies need the browser-generated boundary: never force a Content-Type on them
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...((options?.headers as Record<string, string> | undefined) || {}),
      Authorization: `Bearer ${token}`,
    };
  }

  private sessionExpired(): ApiError {
    emitAuthExpired();
    return { status: 401, message: SESSION_EXPIRED_MESSAGE, data: null };
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      let error: Record<string, unknown> = {};

      try {
        error = await response.json();
      } catch {
        error = { detail: `HTTP ${response.status}: ${response.statusText}` };
      }

      if (isDev) {
        // status only — response bodies may contain account data
        console.error("API Error:", response.status, response.url);
      }

      const message =
        (error.detail as string) ||
        (error.message as string) ||
        (typeof error.error === "string" ? error.error : null) ||
        (Array.isArray(error.non_field_errors) ? String(error.non_field_errors[0]) : null) ||
        "API Error";

      throw { status: response.status, message, data: error } satisfies ApiError;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  /**
   * Authenticated fetch with the shared lifecycle: fresh token, ONE refresh+retry on a genuine token 401,
   * session-expired / network failures as `ApiError`. Returns the raw Response (any HTTP status other than the
   * handled 401) so callers with custom response handling (FormData uploads, domain error parsing) can reuse it.
   */
  async authFetch(endpoint: string, options: ApiRequestOptions = {}): Promise<Response> {
    const url = this.buildUrl(endpoint, options.params);
    const { params: _params, ...init } = options;
    const doFetch = (token: string) =>
      fetch(url, { ...init, headers: this.buildHeaders(options, token) });

    if (isPublicAuthEndpoint(endpoint)) {
      throw { status: 0, message: "این مسیر نباید با احراز هویت فراخوانی شود.", data: null } satisfies ApiError;
    }

    const token = await getFreshAccessToken();
    if (!token) {
      // transient refresh failure (offline / 5xx) is NOT an expired session
      if (lastRefreshFailedTransiently()) throw { status: 0, message: NETWORK_MESSAGE, data: null } satisfies ApiError;
      throw this.sessionExpired();
    }

    let response: Response;
    try {
      response = await doFetch(token);

      if (response.status === 401) {
        // only genuine token failures are refreshed; an application-level 401 is returned as is
        const body = await response.clone().json().catch(() => null);
        if (isTokenAuthFailure(body)) {
          const refresh = getRefreshTokenFromStorage();
          const fresh = refresh ? await tryRefreshAccessToken(refresh) : null;
          if (fresh) response = await doFetch(fresh);
          else if (lastRefreshFailedTransiently()) throw { status: 0, message: NETWORK_MESSAGE, data: null } satisfies ApiError;
          if (!fresh || response.status === 401) throw this.sessionExpired();
        }
      }
    } catch (err) {
      if (err && typeof err === "object" && "status" in err) throw err; // already an ApiError
      throw { status: 0, message: NETWORK_MESSAGE, data: null } satisfies ApiError;
    }
    return response;
  }

  private async send<T>(
    method: string,
    endpoint: string,
    data?: unknown,
    options?: ApiRequestOptions,
  ): Promise<T> {
    const body = data != null ? JSON.stringify(data) : undefined;
    const response = await this.authFetch(endpoint, { ...options, method, body });
    return this.handleResponse<T>(response);
  }

  get<T = unknown>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    return this.send<T>("GET", endpoint, undefined, options);
  }

  post<T = unknown>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    return this.send<T>("POST", endpoint, data, options);
  }

  put<T = unknown>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    return this.send<T>("PUT", endpoint, data, options);
  }

  patch<T = unknown>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    return this.send<T>("PATCH", endpoint, data, options);
  }

  delete<T = unknown>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    return this.send<T>("DELETE", endpoint, undefined, options);
  }
}

export default new ApiService();
