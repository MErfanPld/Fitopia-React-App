/**
 * API Service — token injection, refresh, env-based base URL
 */

import { API_BASE_URL } from "../config";
import {
  getAccessTokenFromStorage,
  getRefreshTokenFromStorage,
  getRememberMeFromStorage,
} from "../utils/jwt";

export { API_BASE_URL };

export interface ApiRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

const isDev = import.meta.env.DEV;

class ApiService {
  private getToken(): string | null {
    return getAccessTokenFromStorage();
  }

  private getRefreshToken(): string | null {
    return getRefreshTokenFromStorage();
  }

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

  private getHeaders(options?: ApiRequestOptions): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    };

    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    return headers;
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
        console.error("API Error:", response.status, error);
      }

      if (response.status === 401) {
        const refreshToken = this.getRefreshToken();
        if (refreshToken) {
          const refreshed = await this.refreshAccessToken();
          if (refreshed) {
            throw new Error("TOKEN_REFRESHED");
          }
        }
      }

      const message =
        (error.detail as string) ||
        (error.message as string) ||
        (Array.isArray(error.non_field_errors) ? String(error.non_field_errors[0]) : null) ||
        "API Error";

      throw {
        status: response.status,
        message,
        data: error,
      };
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  private async refreshAccessToken(): Promise<boolean> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) return false;

      const response = await fetch(`${API_BASE_URL}/accounts/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (!response.ok) return false;

      const data = await response.json();
      if (!data?.access) return false;

      const remember = getRememberMeFromStorage();
      const store = remember ? localStorage : sessionStorage;
      store.setItem("access", data.access);
      store.setItem("fitopia_auth_token", data.access);
      if (data.refresh) {
        store.setItem("refresh", data.refresh);
        store.setItem("fitopia_refresh_token", data.refresh);
      }

      return true;
    } catch {
      return false;
    }
  }

  async get<T = unknown>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    try {
      const url = this.buildUrl(endpoint, options?.params);
      const response = await fetch(url, {
        ...options,
        method: "GET",
        headers: this.getHeaders(options),
      });
      return this.handleResponse<T>(response);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "TOKEN_REFRESHED") {
        const url = this.buildUrl(endpoint, options?.params);
        const response = await fetch(url, {
          ...options,
          method: "GET",
          headers: this.getHeaders(options),
        });
        return this.handleResponse<T>(response);
      }
      throw error;
    }
  }

  async post<T = unknown>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    try {
      const url = this.buildUrl(endpoint, options?.params);
      const response = await fetch(url, {
        ...options,
        method: "POST",
        headers: this.getHeaders(options),
        body: data != null ? JSON.stringify(data) : undefined,
      });
      return this.handleResponse<T>(response);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "TOKEN_REFRESHED") {
        const url = this.buildUrl(endpoint, options?.params);
        const response = await fetch(url, {
          ...options,
          method: "POST",
          headers: this.getHeaders(options),
          body: data != null ? JSON.stringify(data) : undefined,
        });
        return this.handleResponse<T>(response);
      }
      throw error;
    }
  }

  async put<T = unknown>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    try {
      const url = this.buildUrl(endpoint, options?.params);
      const response = await fetch(url, {
        ...options,
        method: "PUT",
        headers: this.getHeaders(options),
        body: data != null ? JSON.stringify(data) : undefined,
      });
      return this.handleResponse<T>(response);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "TOKEN_REFRESHED") {
        const url = this.buildUrl(endpoint, options?.params);
        const response = await fetch(url, {
          ...options,
          method: "PUT",
          headers: this.getHeaders(options),
          body: data != null ? JSON.stringify(data) : undefined,
        });
        return this.handleResponse<T>(response);
      }
      throw error;
    }
  }

  async patch<T = unknown>(endpoint: string, data?: unknown, options?: ApiRequestOptions): Promise<T> {
    try {
      const url = this.buildUrl(endpoint, options?.params);
      const response = await fetch(url, {
        ...options,
        method: "PATCH",
        headers: this.getHeaders(options),
        body: data != null ? JSON.stringify(data) : undefined,
      });
      return this.handleResponse<T>(response);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "TOKEN_REFRESHED") {
        const url = this.buildUrl(endpoint, options?.params);
        const response = await fetch(url, {
          ...options,
          method: "PATCH",
          headers: this.getHeaders(options),
          body: data != null ? JSON.stringify(data) : undefined,
        });
        return this.handleResponse<T>(response);
      }
      throw error;
    }
  }

  async delete<T = unknown>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
    try {
      const url = this.buildUrl(endpoint, options?.params);
      const response = await fetch(url, {
        ...options,
        method: "DELETE",
        headers: this.getHeaders(options),
      });
      return this.handleResponse<T>(response);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === "TOKEN_REFRESHED") {
        const url = this.buildUrl(endpoint, options?.params);
        const response = await fetch(url, {
          ...options,
          method: "DELETE",
          headers: this.getHeaders(options),
        });
        return this.handleResponse<T>(response);
      }
      throw error;
    }
  }
}

export default new ApiService();
