import axios, { type InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL } from "../config";
import {
  getFreshAccessToken,
  getRefreshTokenFromStorage,
  tryRefreshAccessToken,
  emitAuthExpired,
  isPublicAuthEndpoint,
  isTokenAuthFailure,
  lastRefreshFailedTransiently,
} from "../utils/jwt";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // login / register / otp / password / refresh never carry a (possibly stale) Bearer token
  if (isPublicAuthEndpoint(config.url ?? "")) return config;
  const token = await getFreshAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const status = error?.response?.status;
    const original = error?.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !isPublicAuthEndpoint(original.url ?? "") &&
      isTokenAuthFailure(error?.response?.data)
    ) {
      original._retry = true; // at most one refresh+retry per request
      const refresh = getRefreshTokenFromStorage();
      if (refresh) {
        const newToken = await tryRefreshAccessToken(refresh);
        if (newToken) {
          original.headers = original.headers ?? ({} as typeof original.headers);
          original.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(original);
        }
        if (lastRefreshFailedTransiently()) return Promise.reject(error); // server unreachable: keep the session
      }
      emitAuthExpired();
    }
    return Promise.reject(error);
  },
);

export default apiClient;
