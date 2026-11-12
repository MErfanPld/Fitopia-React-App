/**
 * @file subscription.ts
 * @description Type definitions for user subscriptions (supports stacked/aggregated plans)
 */

export interface SubscriptionPlan {
  id: number;
  name: string;
  description: string;
  price: number;
  duration_days: number;
  token_count: number;
  gyms_count: number;
  is_active: boolean;
  order: number;
}

/** Aggregated view across all active stacked subscriptions */
export interface SubscriptionAggregated {
  tokens_remaining: number;
  tokens_total: number;
  tokens_used: number;
  end_date?: string | null;
  days_remaining?: number | string | null;
  stacked_count?: number;
  active_subscription_ids?: number[];
  plan_name?: string;
  start_date?: string | null;
  is_active?: boolean;
  status?: string;
}

export interface UserSubscription {
  id: number;
  plan: number;
  plan_name: string;
  status: "active" | "reserved" | "expired" | "cancelled" | string;
  start_date: string;
  end_date: string;
  tokens_total: number;
  tokens_used: number;
  tokens_remaining: number;
  is_active: boolean;
  days_remaining: number | string;
  paid_amount?: number;
  discount_applied?: number;
  created_at?: string;
  /** always 1 now: subscriptions are no longer merged; extra purchases are queued as "reserved" */
  stacked_count?: number;
  duration_days?: number;
  /** purchased subscriptions waiting for the current one to end (GET /subscriptions/my/) */
  reserved?: ReservedSubscription[];
  reserved_count?: number;
  active_subscription_ids?: number[];
}

export interface ReservedSubscription {
  id: number;
  plan: number;
  plan_name: string;
  status: "reserved";
  tokens_total: number;
  duration_days: number;
  paid_amount?: number;
  created_at?: string;
}

export type UserSubscriptionResponse = UserSubscription;

/** Alias used by history / active plan components */
export type MySubscription = UserSubscription & {
  discount_remaining?: number;
};

/** History list item shape */
export type SubscriptionHistoryItem = UserSubscription;

/** POST /subscriptions/purchase/ response */
export interface PurchaseSubscriptionResponse {
  message?: string;
  subscription?: UserSubscription;
  aggregated?: SubscriptionAggregated;
  stacked_with?: number[];
  final_price?: number;
}

/**
 * Prefer aggregated totals when present (stacked plans).
 * Falls back to single subscription fields.
 */
export function fromAggregated(
  aggregated?: SubscriptionAggregated | null,
  fallback?: Partial<UserSubscription> | null,
): UserSubscription | null {
  if (!aggregated && !fallback) return null;
  if (aggregated) {
    const ids = aggregated.active_subscription_ids;
    const id = ids?.[0] ?? fallback?.id ?? 0;
    return {
      id,
      plan: fallback?.plan ?? 0,
      plan_name: aggregated.plan_name || fallback?.plan_name || "اشتراک فیتوپیا",
      status: (aggregated.status as UserSubscription["status"]) || "active",
      start_date: aggregated.start_date || fallback?.start_date || "",
      end_date: aggregated.end_date || fallback?.end_date || "",
      tokens_total: Number(aggregated.tokens_total ?? 0),
      tokens_used: Number(aggregated.tokens_used ?? 0),
      tokens_remaining: Number(aggregated.tokens_remaining ?? 0),
      is_active: aggregated.is_active !== false,
      days_remaining: aggregated.days_remaining ?? fallback?.days_remaining ?? 0,
      paid_amount: fallback?.paid_amount,
      discount_applied: fallback?.discount_applied,
      created_at: fallback?.created_at,
      stacked_count: aggregated.stacked_count ?? (ids?.length ?? 1),
      active_subscription_ids: ids,
    };
  }
  return fallback as UserSubscription;
}

/** Normalize GET /subscriptions/my/ body (object | array | wrapped) */
export function normalizeMySubscription(data: unknown): UserSubscription | null {
  if (!data) return null;

  if (Array.isArray(data)) {
    const active = data.find(
      (x: UserSubscription) => x && (x.is_active || x.status === "active"),
    );
    return (active as UserSubscription) || (data[0] as UserSubscription) || null;
  }

  if (typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;

  // { aggregated, subscription } style
  if (obj.aggregated && typeof obj.aggregated === "object") {
    return fromAggregated(
      obj.aggregated as SubscriptionAggregated,
      (obj.subscription as UserSubscription) || null,
    );
  }

  // Direct aggregated-looking object (has stacked_count / tokens_remaining)
  if (
    "tokens_remaining" in obj ||
    "stacked_count" in obj ||
    "plan_name" in obj
  ) {
    return obj as unknown as UserSubscription;
  }

  return null;
}
