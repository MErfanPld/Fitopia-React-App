/**
 * Log a failure without leaking credentials: axios/fetch error objects carry the request config
 * (including the `Authorization: Bearer …` header), so only a label, HTTP status and message are printed.
 */
export function logError(label: string, err: unknown): void {
  const e = err as { response?: { status?: number }; status?: number; message?: string } | null;
  const status = e?.response?.status ?? e?.status;
  console.error(label, status != null ? `[${status}]` : "", typeof e?.message === "string" ? e.message : "");
}
