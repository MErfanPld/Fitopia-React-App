/**
 * @file useUserSubscription.ts
 * Fetches aggregated active subscription(s) from GET /subscriptions/my/
 * 404 + «اشتراک فعالی ندارید» → no plan (not a hard error)
 */

import { useState, useEffect, useCallback } from "react";
import api from "../services/api";
import {
  normalizeMySubscription,
  type UserSubscription,
} from "../types/subscription";

interface UseUserSubscriptionReturn {
  subscription: UserSubscription | null;
  loading: boolean;
  error: string | null;
  hasSubscription: boolean;
  isStacked: boolean;
  hasGymAccess: (gymId: number) => boolean;
  refresh: () => Promise<void>;
}

function isNoSubscriptionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as {
    status?: number;
    message?: string;
    data?: { message?: string };
  };
  if (e.status === 404) return true;
  const msg = `${e.message || ""} ${e.data?.message || ""}`;
  return /اشتراک فعالی ندارید|no active subscription|not found/i.test(msg);
}

export function useUserSubscription(): UseUserSubscriptionReturn {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserSubscription = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get<unknown>("/subscriptions/my/");
      const sub = normalizeMySubscription(data);
      setSubscription(sub);
    } catch (err: unknown) {
      if (isNoSubscriptionError(err)) {
        setSubscription(null);
        setError(null);
      } else {
        console.error("Failed to fetch user subscription:", err);
        const e = err as { message?: string };
        setError(e.message || "خطا در دریافت اشتراک");
        setSubscription(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUserSubscription();
  }, [fetchUserSubscription]);

  const hasGymAccess = (_gymId: number): boolean => {
    if (!subscription || !subscription.is_active) return false;
    if (!subscription.end_date) return !!subscription.is_active;
    return new Date(subscription.end_date) > new Date();
  };

  const stacked = Number(subscription?.stacked_count ?? 0) > 1;

  return {
    subscription,
    loading,
    error,
    hasSubscription: !!(
      subscription?.is_active ??
      (subscription && subscription.tokens_remaining != null)
    ),
    isStacked: stacked,
    hasGymAccess,
    refresh: fetchUserSubscription,
  };
}
