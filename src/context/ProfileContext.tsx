/**
 * Single source of truth for GET /accounts/profile/ (navbar avatar, profile gate, profile page).
 * One request per session start; call refresh() after any profile change. Concurrent refreshes are de-duplicated.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { profileService, type ProfileData } from "../services/profileService";

export type Profile = ProfileData & { profile_complete?: boolean; phone_number?: string };

interface Ctx {
  profile: Profile | null;
  /** true until the first response (or failure) arrived */
  loading: boolean;
  refresh: () => Promise<void>;
}

const ProfileCtx = createContext<Ctx>({ profile: null, loading: false, refresh: async () => {} });

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const inflight = useRef<Promise<void> | null>(null);

  const refresh = useCallback((): Promise<void> => {
    if (inflight.current) return inflight.current;
    const p = (async () => {
      try {
        setProfile((await profileService.get()) as Profile);
      } catch {
        /* keep the previous profile; the gate never blocks on a failed fetch */
      } finally {
        setLoading(false);
        inflight.current = null;
      }
    })();
    inflight.current = p;
    return p;
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      void refresh();
    } else {
      setProfile(null);
      setLoading(false);
    }
  }, [isAuthenticated, refresh]);

  const value = useMemo(() => ({ profile, loading, refresh }), [profile, loading, refresh]);
  return <ProfileCtx.Provider value={value}>{children}</ProfileCtx.Provider>;
}

export function useProfile() {
  return useContext(ProfileCtx);
}
