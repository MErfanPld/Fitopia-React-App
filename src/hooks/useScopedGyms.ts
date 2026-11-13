import { useCallback, useEffect, useState } from "react";
import apiClient from "../services/apiClient";
import type { Gym } from "../types/gym";
import { type GymScope } from "../utils/gymScope";

function toList(d: unknown): Gym[] {
  if (Array.isArray(d)) return d as Gym[];
  const r = (d as { results?: unknown })?.results;
  return Array.isArray(r) ? (r as Gym[]) : [];
}

/** Server-side filtered gyms: GET /gym/?plan=<id> or GET /gym/?access=mine (no client-side filtering). */
/** `all: true` (and no scope) loads every gym: GET /gym/ */
export function useScopedGyms(scope: GymScope, all = false) {
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = scope ? (scope.kind === "plan" ? `p${scope.planId}` : "mine") : all ? "all" : "";

  const fetchGyms = useCallback(async () => {
    if (!scope && !all) return;
    setLoading(true);
    setError(null);
    try {
      const params = !scope ? undefined : scope.kind === "plan" ? { plan: scope.planId } : { access: "mine" };
      const r = await apiClient.get("/gym/", { params });
      setGyms(toList(r.data));
    } catch (e) {
      const st = (e as { response?: { status?: number } }).response?.status;
      setGyms([]);
      setError(st === 404 ? "این اشتراک پیدا نشد یا دیگر فعال نیست." : st === 400 ? "شناسه‌ی اشتراک نامعتبر است." : "خطا در دریافت باشگاه‌ها");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    void fetchGyms();
  }, [fetchGyms]);

  return { gyms, loading, error, refetch: fetchGyms };
}
