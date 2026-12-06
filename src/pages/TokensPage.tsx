/**
 * Usage history — Route: /gym-access/history
 * API: GET /tokens/my/ (array, or {results} when paginated). Only tokens with status "used" (approved by the
 * gym → a credit was deducted) are history; "active" tokens live on the credit page and "expired" ones never
 * consumed a credit, so both are hidden (see utils/tokenHistory.ts).
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, History, RefreshCw } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { tokenService } from "../services/tokenService";
import { useRealtimeEvents } from "../context/RealtimeContext";
import { filterUsageHistory } from "../utils/tokenHistory";
import type { Token } from "../types/token";

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
}
function fmtTime(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

export function TokensPage() {
  const navigate = useNavigate();
  const [tokens, setTokens] = useState<Token[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTokens(await tokenService.getMyTokens());
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در بارگذاری تاریخچه");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "FITOPIA | تاریخچه‌ی استفاده";
    void load();
  }, [load]);

  useRealtimeEvents((m) => {
    if (m.event === "token.approved") void load();
  });

  const history = useMemo(() => filterUsageHistory(tokens), [tokens]);

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate("/gym-access/tokens")} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت به اعتبار">
              <ArrowRight size={20} aria-hidden />
            </button>
            <div>
              <h1 className="fx-page-title font-extrabold">تاریخچه‌ی استفاده</h1>
              <p className="text-[10.5px] text-white/60">ورودهایی که باشگاه تأیید کرده است</p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2" aria-busy="true" aria-label="در حال بارگذاری">
              {[0, 1, 2].map((i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}
            </div>
          ) : null}

          {!loading && error ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-8 text-center">
              <p className="text-sm font-bold text-white">{error}</p>
              <button type="button" onClick={() => void load()} className="btn btn-primary mx-auto inline-flex min-h-12 items-center gap-2 px-6 text-sm"><RefreshCw size={16} aria-hidden /> تلاش مجدد</button>
            </div>
          ) : null}

          {!loading && !error && history.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] px-5 py-12 text-center">
              <History className="mx-auto h-10 w-10 text-white/25" strokeWidth={1.5} aria-hidden />
              <p className="text-base font-bold text-white">هنوز ورودی ثبت نشده است</p>
              <p className="text-sm text-white/55">بعد از تأیید ورود در باشگاه، اینجا نمایش داده می‌شود.</p>
              <button type="button" onClick={() => navigate("/gym-access/tokens")} className="btn btn-primary mt-3 min-h-12 px-6 text-sm">دریافت اعتبار ورود</button>
            </div>
          ) : null}

          {!loading && !error && history.length > 0 ? (
            <ul className="space-y-2" aria-label="ورودهای تأییدشده">
              {history.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
                  <div className="min-w-0 text-right">
                    <p className="truncate text-sm font-bold text-white">{t.gym_name || "باشگاه"}</p>
                    <p className="mt-1 text-xs text-white/60">
                      {fmtDate(t.used_at || t.issued_at)} · ساعت {fmtTime(t.used_at || t.issued_at)}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-[10.5px] font-bold text-primary">
                    <CheckCircle2 size={12} aria-hidden /> استفاده‌شده
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
