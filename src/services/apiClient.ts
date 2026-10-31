import axios, { type InternalAxiosRequestConfig } from "axios";
import { API_BASE_URL } from "../config";
import {
  getFreshAccessToken,
  getRefreshTokenFromStorage,
  tryRefreshAccessToken,
  emitAuthExpired,
} from "../utils/jwt";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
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

    if (status === 401 && original && !original._retry) {
      original._retry = true;
      const refresh = getRefreshTokenFromStorage();
      if (refresh) {
        const newToken = await tryRefreshAccessToken(refresh);
        if (newToken) {
          original.headers = original.headers || {};
          original.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(original);
        }
      }
      emitAuthExpired();
    }
    return Promise.reject(error);
  },
);

export default apiClient;
