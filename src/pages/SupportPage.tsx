/**
 * Support tickets — Route: /support
 * API: GET/POST /accounts/support-tickets/ (own tickets only; replies come from the Fitopia team).
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, MessageSquare, RefreshCw } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import apiClient from "../services/apiClient";

interface Ticket { id: number; subject: string; message: string; status: "open" | "answered" | "closed" | string; admin_reply?: string; created_at: string; replied_at?: string | null }
const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: "در انتظار پاسخ", cls: "bg-[var(--fx-warn-soft)] text-[var(--fx-warn)]" },
  answered: { label: "پاسخ داده شد", cls: "bg-primary/15 text-primary" },
  closed: { label: "بسته", cls: "bg-white/10 text-white/60" },
};

export function SupportPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setLoadError(false);
    try {
      const r = await apiClient.get("/accounts/support-tickets/");
      const d = r.data as Ticket[] | { results?: Ticket[] };
      setTickets(Array.isArray(d) ? d : (d.results ?? []));
    } catch { setLoadError(true); } finally { setLoading(false); }
  }, []);

  useEffect(() => { document.title = "FITOPIA | پشتیبانی"; void load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const errs: Record<string, string> = {};
    if (!subject.trim()) errs.subject = "موضوع را بنویسید.";
    if (message.trim().length < 5) errs.message = "متن پیام را کامل‌تر بنویسید.";
    setErrors(errs); setApiError(null); setSent(false);
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      await apiClient.post("/accounts/support-tickets/", { subject: subject.trim(), message: message.trim() });
      setSubject(""); setMessage(""); setSent(true);
      await load();
    } catch (err) {
      const res = (err as { response?: { status?: number; data?: Record<string, unknown> } }).response;
      const first = (k: string) => { const v = res?.data?.[k]; return Array.isArray(v) ? String(v[0]) : typeof v === "string" ? v : ""; };
      if (res?.status === 400) setErrors({ subject: first("subject"), message: first("message") });
      setApiError(res?.status === 429 ? "تعداد تیکت‌های امروز شما به سقف رسیده است. فردا دوباره تلاش کنید." : res?.status === 400 ? "اطلاعات فرم را اصلاح کنید." : "ارسال تیکت انجام نشد. دوباره تلاش کنید.");
    } finally { setSending(false); }
  };

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} aria-hidden /></button>
            <div><h1 className="fx-page-title font-extrabold">پشتیبانی فیتوپیا</h1><p className="text-[10.5px] text-white/60">سؤال یا مشکل خود را برای ما بفرستید</p></div>
          </div>

          <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
            <div className="field">
              <label htmlFor="t-subject" className="field-label">موضوع <span className="text-primary" aria-hidden>*</span></label>
              <div className={`field-control ${errors.subject ? "!border-[rgba(255,138,128,0.35)]" : ""}`}><input id="t-subject" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="مثلاً مشکل در خرید اشتراک" aria-invalid={!!errors.subject} /></div>
              {errors.subject ? <span className="field-error" role="alert">{errors.subject}</span> : null}
            </div>
            <div className="field">
              <label htmlFor="t-message" className="field-label">متن پیام <span className="text-primary" aria-hidden>*</span></label>
              <textarea id="t-message" rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={!!errors.message}
                className={`w-full rounded-xl border bg-white/[0.04] p-3 text-sm text-white outline-none focus:border-primary/50 ${errors.message ? "border-[rgba(255,138,128,0.35)]" : "border-white/10"}`} placeholder="توضیح دهید چه اتفاقی افتاد…" />
              {errors.message ? <span className="field-error" role="alert">{errors.message}</span> : null}
            </div>
            {apiError ? <p role="alert" className="flex items-start gap-2 text-sm text-[var(--fx-danger)]"><AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />{apiError}</p> : null}
            {sent ? <p role="status" className="flex items-start gap-2 text-sm text-primary"><CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden />تیکت شما ثبت شد. پاسخ در همین صفحه نمایش داده می‌شود.</p> : null}
            <button type="submit" disabled={sending} className="btn btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 text-sm font-bold disabled:opacity-60">
              {sending ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <MessageSquare size={17} aria-hidden />} ارسال تیکت
            </button>
          </form>

          <section className="space-y-2" aria-label="تیکت‌های من">
            <h2 className="text-sm font-bold text-white">تیکت‌های من</h2>
            {loading ? <div className="skeleton h-20 rounded-2xl" aria-busy="true" /> : null}
            {!loading && loadError ? (
              <div role="alert" className="space-y-2 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] p-4 text-center">
                <p className="text-sm text-white">فهرست تیکت‌ها بارگذاری نشد.</p>
                <button type="button" onClick={() => void load()} className="btn btn-primary mx-auto inline-flex min-h-11 items-center gap-2 px-5 text-sm"><RefreshCw size={15} aria-hidden /> تلاش مجدد</button>
              </div>
            ) : null}
            {!loading && !loadError && tickets.length === 0 ? <p className="text-xs text-white/60">هنوز تیکتی ثبت نکرده‌اید.</p> : null}
            {!loading && !loadError ? (
              <ul className="space-y-2">
                {tickets.map((t) => {
                  const st = STATUS[t.status] ?? STATUS.open;
                  return (
                    <li key={t.id} className="space-y-2 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 text-sm font-bold text-white">{t.subject}</p>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${st.cls}`}>{st.label}</span>
                      </div>
                      <p className="whitespace-pre-line text-xs leading-6 text-white/65">{t.message}</p>
                      <p className="text-[10.5px] text-white/45">{new Date(t.created_at).toLocaleDateString("fa-IR")}</p>
                      {t.admin_reply ? (
                        <div className="rounded-xl border border-primary/25 bg-primary/[0.07] p-3">
                          <p className="mb-1 text-[10.5px] font-bold text-primary">پاسخ پشتیبانی</p>
                          <p className="whitespace-pre-line text-xs leading-6 text-white/80">{t.admin_reply}</p>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
