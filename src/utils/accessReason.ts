/** Why a user cannot use a sport — derived from backend fields only (sports-access + subscriptions/my). */
export type AccessReason =
  | "ok"
  | "login_required"
  | "no_subscription"
  | "expired_subscription"
  | "no_credits"
  | "gym_not_in_plan";

export interface AccessInput {
  isAuthenticated: boolean;
  hasAccess: boolean; // sports-access has_access (source of truth)
  subscription: { status?: string; gym_access?: boolean; end_date?: string | null } | null; // sports-access.subscription
  mySubscription: { tokens_remaining?: number | null; is_active?: boolean } | null; // GET /subscriptions/my/
  now?: number;
}

export function resolveAccessReason(i: AccessInput): AccessReason {
  if (!i.isAuthenticated) return "login_required";
  if (i.hasAccess) return "ok";
  const sub = i.subscription;
  if (!sub) {
    // sports-access only returns active subscriptions: none → none or expired
    return i.mySubscription ? "no_credits" : "no_subscription";
  }
  if (sub.end_date && Date.parse(sub.end_date) <= (i.now ?? Date.now())) return "expired_subscription";
  if (sub.status && sub.status !== "active") return "expired_subscription";
  if (sub.gym_access === false) return "gym_not_in_plan";
  if (i.mySubscription && (i.mySubscription.tokens_remaining ?? 0) <= 0) return "no_credits";
  return "gym_not_in_plan";
}

export const ACCESS_REASON_TEXT: Record<Exclude<AccessReason, "ok">, { title: string; body: string }> = {
  login_required: { title: "ورود لازم است", body: "برای استفاده از این رشته ابتدا وارد حساب کاربری شوید." },
  no_subscription: { title: "اشتراک فعال ندارید", body: "برای استفاده از این رشته به یک اشتراک فعال نیاز دارید." },
  expired_subscription: { title: "اشتراک شما منقضی شده است", body: "اشتراک قبلی تمام شده است؛ برای ادامه پلن جدید تهیه کنید." },
  no_credits: { title: "اعتبار ورود شما تمام شده است", body: "اعتبار اشتراک فعلی شما مصرف شده؛ برای ورود دوباره پلن تهیه کنید." },
  gym_not_in_plan: { title: "این رشته در اشتراک شما فعال نیست", body: "پلن فعلی شما این باشگاه را پوشش نمی‌دهد؛ پلنی که این باشگاه را شامل شود تهیه کنید." },
};
