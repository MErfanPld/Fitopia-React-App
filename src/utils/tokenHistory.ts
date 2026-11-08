import type { Token } from "../types/token";

/**
 * Usage history = tokens that were actually used at a gym. Backend statuses (tokens.GymToken):
 * "active" (live, shown on the credit page), "used" (approved by the gym → credit deducted), "expired".
 * Expired/unused tokens never consumed a credit, so they are hidden; used ones are always kept.
 */
export function filterUsageHistory(tokens: Token[]): Token[] {
  return tokens
    .filter((t) => t.status === "used")
    .sort((a, b) => Date.parse(b.used_at || b.issued_at) - Date.parse(a.used_at || a.issued_at));
}
