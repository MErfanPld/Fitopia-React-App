import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import apiClient from "../services/apiClient";
import { API_BASE_URL } from "../config";
import { RealtimeClient, type RealtimeHandler, type RealtimeStatus } from "../services/realtime";

interface RealtimeCtx {
  status: RealtimeStatus;
  /** true while the socket is open (callers can stop polling) */
  connected: boolean;
  subscribe: (h: RealtimeHandler) => () => void;
}

const Ctx = createContext<RealtimeCtx>({ status: "idle", connected: false, subscribe: () => () => {} });

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const clientRef = useRef<RealtimeClient | null>(null);
  if (!clientRef.current) clientRef.current = new RealtimeClient({
    apiBase: API_BASE_URL,
    origin: window.location.origin,
    getTicket: async () => {
      const d = (await apiClient.post<{ enabled?: boolean; ticket?: string }>("/realtime/ticket/")).data;
      return d.enabled === false || !d.ticket ? null : d.ticket;
    },
  });
  const [status, setStatus] = useState<RealtimeStatus>("idle");

  useEffect(() => {
    const c = clientRef.current!;
    const off = c.onStatus(setStatus);
    return off;
  }, []);

  useEffect(() => {
    const c = clientRef.current!;
    if (isAuthenticated) c.start();
    else c.stop();
    return () => c.stop();
  }, [isAuthenticated]);

  // after giving up (server without WebSocket), try again only when the tab returns / network comes back, at most every 5 min
  useEffect(() => {
    const c = clientRef.current!;
    const onWake = () => {
      if (document.visibilityState === "visible") c.resume();
    };
    window.addEventListener("online", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      window.removeEventListener("online", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, []);

  const value = useMemo<RealtimeCtx>(
    () => ({ status, connected: status === "open", subscribe: (h) => clientRef.current!.subscribe(h) }),
    [status],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRealtime() {
  return useContext(Ctx);
}

/** Subscribe to events for the component's lifetime (handler may change; cleanup on unmount). */
export function useRealtimeEvents(handler: RealtimeHandler) {
  const { subscribe } = useRealtime();
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => subscribe((m) => ref.current(m)), [subscribe]);
}
