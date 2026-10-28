import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import type { UserSubscription } from "../types/subscription";

function isNoSub(err: unknown): boolean {
  const e = err as { status?: number; message?: string; data?: { message?: string } };
  if (e?.status === 404) return true;
  return /اشتراک فعالی ندارید/i.test(`${e?.message || ""} ${e?.data?.message || ""}`);
}

export function useUserSubscription() {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get<UserSubscription | UserSubscription[]>("/subscriptions/my/");
      const sub = Array.isArray(data)
        ? data.find((x) => x?.is_active || x?.status === "active") || data[0] || null
        : data;
      setSubscription(sub);
    } catch (err) {
      if (isNoSub(err)) {
        setSubscription(null);
        setError(null);
      } else {
        setError((err as { message?: string })?.message || "خطا در دریافت اشتراک");
        setSubscription(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    subscription,
    loading,
    error,
    hasSubscription: subscription?.is_active ?? false,
    hasGymAccess: () => !!(subscription?.is_active),
    refresh,
  };
}
