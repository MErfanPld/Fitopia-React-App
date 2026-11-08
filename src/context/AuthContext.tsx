/**
 * AuthContext — session restore, JWT expiry, remember_me (10-day), force logout → welcome
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { API_BASE_URL } from "../config";
import { isEmbedded } from "../utils/embed";
import { rememberReturnTo } from "../utils/returnTo";
import {
  AUTH_EXPIRED_EVENT,
  clearAuthStorage,
  getAccessTokenFromStorage,
  getRefreshTokenFromStorage,
  isAccessTokenExpired,
  lastRefreshFailedTransiently,
  persistAuthTokens,
  tryRefreshAccessToken,
} from "../utils/jwt";

interface AuthContextType {
  isAuthenticated: boolean;
  token: string | null;
  refreshToken: string | null;
  userData: unknown;
  displayName: string;
  isLoading: boolean;
  login: (
    token: string,
    refreshToken: string,
    userData: unknown,
    displayName: string,
    rememberMe?: boolean,
  ) => void;
  logout: () => Promise<void>;
  setDisplayNameState: (name: string) => void;
  /** merge fields into the cached user object (e.g. after the profile was completed) */
  updateUserData: (patch: Record<string, unknown>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readUserName(): string | null {
  try {
    return localStorage.getItem("fitopia_user_name") || sessionStorage.getItem("fitopia_user_name");
  } catch {
    return null;
  }
}

function readUserData(): string | null {
  try {
    return localStorage.getItem("fitopia_user_data") || sessionStorage.getItem("fitopia_user_data");
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [userData, setUserData] = useState<unknown>(null);
  const [displayName, setDisplayName] = useState<string>("کاربر عزیز");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const hardLogoutLocal = useCallback(() => {
    setToken(null);
    setRefreshToken(null);
    setUserData(null);
    setDisplayName("کاربر عزیز");
    clearAuthStorage();
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        let storedToken = getAccessTokenFromStorage();
        const storedRefresh = getRefreshTokenFromStorage();
        const storedName = readUserName();
        const storedUserData = readUserData();

        if (storedToken && isAccessTokenExpired(storedToken)) {
          if (storedRefresh) {
            const fresh = await tryRefreshAccessToken(storedRefresh);
            if (!fresh && lastRefreshFailedTransiently()) {
              // could not reach the server: do not wipe a possibly valid session
              if (!cancelled) setIsLoading(false);
              return;
            }
            storedToken = fresh;
          } else {
            storedToken = null;
          }
          if (!storedToken) {
            clearAuthStorage();
          }
        }

        if (cancelled) return;

        if (storedToken) {
          setToken(storedToken);
          setRefreshToken(getRefreshTokenFromStorage());

          if (storedUserData) {
            try {
              setUserData(JSON.parse(storedUserData));
            } catch {
              /* ignore */
            }
          }

          if (storedName) {
            const cleanNum = storedName.trim().replace(/[\s\-()]/g, "");
            setDisplayName(/^\+?\d+$/.test(cleanNum) ? "کاربر فیتوپیا" : storedName);
          }
        } else {
          hardLogoutLocal();
        }
      } catch {
        hardLogoutLocal();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hardLogoutLocal]);

  useEffect(() => {
    const onExpired = () => {
      hardLogoutLocal();
      const path = window.location.pathname;
      if (
        path !== "/welcome" &&
        path !== "/login" &&
        path !== "/register" &&
        path !== "/forgot-password" &&
        path !== "/offline"
      ) {
        if (!isEmbedded()) rememberReturnTo(`${window.location.pathname}${window.location.search}`);
        // Inside the map's gym-detail iframe, leave the whole app, not just the frame
        (isEmbedded() && window.top ? window.top : window).location.replace("/welcome");
      }
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [hardLogoutLocal]);

  useEffect(() => {
    if (!token) return;

    const checkExpiry = () => {
      const current = getAccessTokenFromStorage();
      if (!current || isAccessTokenExpired(current)) {
        const refresh = getRefreshTokenFromStorage();
        if (refresh) {
          tryRefreshAccessToken(refresh).then((fresh) => {
            if (fresh) {
              setToken(fresh);
            } else {
              window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
            }
          });
        } else {
          window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
        }
      }
    };

    const id = window.setInterval(checkExpiry, 15_000);
    const onFocus = () => checkExpiry();
    const onVis = () => {
      if (document.visibilityState === "visible") checkExpiry();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    checkExpiry();

    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [token]);

  const login = (
    accessTok: string,
    refreshTok: string,
    data: unknown,
    name: string,
    rememberMe = true,
  ) => {
    const finalName = name?.trim() || "کاربر عزیز";
    setToken(accessTok);
    setRefreshToken(refreshTok);
    setUserData(data);
    setDisplayName(finalName);
    persistAuthTokens(accessTok, refreshTok, rememberMe, finalName, data);
  };

  const logout = async () => {
    const currentRefresh = refreshToken || getRefreshTokenFromStorage() || "";
    let currentAccess = token || getAccessTokenFromStorage() || "";

    try {
      // POST /accounts/logout/ needs a valid access token (IsAuthenticated) to blacklist the refresh token:
      // renew an expired one first, otherwise the refresh token would stay usable until it expires (7 days).
      if (currentRefresh && (!currentAccess || isAccessTokenExpired(currentAccess))) {
        currentAccess = (await tryRefreshAccessToken(currentRefresh)) || currentAccess;
      }
      await fetch(`${API_BASE_URL}/accounts/logout/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(currentAccess ? { Authorization: `Bearer ${currentAccess}` } : {}),
        },
        body: JSON.stringify({ refresh: currentRefresh }),
      });
    } catch {
      /* still clear local */
    } finally {
      hardLogoutLocal();
    }
  };

  const setDisplayNameState = (name: string) => {
    setDisplayName(name);
    try {
      if (localStorage.getItem("fitopia_remember_me") === "1") {
        localStorage.setItem("fitopia_user_name", name);
      } else if (sessionStorage.getItem("fitopia_remember_me") === "0") {
        sessionStorage.setItem("fitopia_user_name", name);
      } else {
        localStorage.setItem("fitopia_user_name", name);
      }
    } catch {
      /* ignore */
    }
  };

  const updateUserData = (patch: Record<string, unknown>) => {
    setUserData((prev: unknown) => {
      const next = { ...(prev && typeof prev === "object" ? (prev as Record<string, unknown>) : {}), ...patch };
      try {
        const store = sessionStorage.getItem("fitopia_user_data") && !localStorage.getItem("fitopia_user_data") ? sessionStorage : localStorage;
        store.setItem("fitopia_user_data", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const isAuthenticated =
    !!token && !isAccessTokenExpired(token || getAccessTokenFromStorage());

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        token,
        refreshToken,
        userData,
        displayName,
        isLoading,
        login,
        logout,
        setDisplayNameState,
        updateUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
