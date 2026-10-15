/**
 * Authentication Service
 * Handles token management, storage, and refresh logic
 */

import { apiUrl } from "../config";

const TOKEN_KEY = "fitopia_access_token";
const REFRESH_TOKEN_KEY = "fitopia_refresh_token";
const TOKEN_EXPIRY_KEY = "fitopia_token_expiry";

export interface AuthTokens {
  access: string;
  refresh?: string;
}

export interface User {
  id: number;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
}

class AuthService {
  saveTokens(tokens: AuthTokens, expiryInSeconds: number = 3600): void {
    localStorage.setItem(TOKEN_KEY, tokens.access);
    if (tokens.refresh) {
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
    }
    const expiryTime = new Date().getTime() + expiryInSeconds * 1000;
    localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());
  }

  getAccessToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  isTokenExpired(): boolean {
    const expiryTime = localStorage.getItem(TOKEN_EXPIRY_KEY);
    if (!expiryTime) return true;
    return new Date().getTime() > parseInt(expiryTime, 10);
  }

  isAuthenticated(): boolean {
    const token = this.getAccessToken();
    return !!token && !this.isTokenExpired();
  }

  getAuthHeader(): string | null {
    const token = this.getAccessToken();
    return token ? `Bearer ${token}` : null;
  }

  clearTokens(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
  }

  async refreshAccessToken(): Promise<boolean> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) return false;

      const response = await fetch(apiUrl("/token/refresh/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (!response.ok) {
        this.clearTokens();
        return false;
      }

      const data = await response.json();
      this.saveTokens({
        access: data.access,
        refresh: data.refresh || refreshToken,
      });
      return true;
    } catch {
      this.clearTokens();
      return false;
    }
  }

  async login(username: string, password: string): Promise<AuthTokens | null> {
    try {
      const response = await fetch(apiUrl("/token/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error((error as { detail?: string }).detail || "Login failed");
      }

      const data = await response.json();
      this.saveTokens({ access: data.access, refresh: data.refresh });
      return { access: data.access, refresh: data.refresh };
    } catch (error) {
      console.error("Login error:", error);
      return null;
    }
  }

  logout(): void {
    this.clearTokens();
  }
}

export default new AuthService();
