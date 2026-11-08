export type GymScope = { kind: "plan"; planId: number } | { kind: "mine" } | null;

/** Parses ?plan=<id> / ?access=mine. A present-but-invalid plan id yields {invalid:true} (never silently ignored). */
export function parseGymScope(params: URLSearchParams): { scope: GymScope; invalid: boolean } {
  const plan = params.get("plan");
  if (plan !== null) {
    const n = Number(plan);
    return Number.isInteger(n) && n > 0 && /^\d+$/.test(plan) ? { scope: { kind: "plan", planId: n }, invalid: false } : { scope: null, invalid: true };
  }
  if (params.get("access") === "mine") return { scope: { kind: "mine" }, invalid: false };
  return { scope: null, invalid: false };
}

