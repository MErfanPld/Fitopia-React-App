/**
 * مربی من — Route: /my-coach
 * Requests (pending / answered), and per coach: balance, the coach's bank cards (Iranian bank colours),
 * card-to-card receipt upload, receipts/payments history, chat and programmes.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, BadgeCheck, Copy, Dumbbell, ImagePlus, MessageCircle, RefreshCw, Search, Upload } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { JalaliDateSelect } from "../components/JalaliDateSelect";
import { coachingService, errorText, type CoachingRequest, type MyCoach } from "../services/coachingService";
import { BankCardView } from "../components/coaching/BankCard";
import { Sheet, inputCls, labelCls, cardCls, faNum } from "../components/coaching/Sheet";
import { formatPersianDate } from "../utils/formatting";

const REQ: Record<string, string> = { pending: "bg-[var(--fx-warn-soft)] text-[var(--fx-warn)]", accepted: "bg-[var(--fx-success-soft)] text-[var(--fx-success)]", rejected: "bg-[var(--fx-danger-soft)] text-[var(--fx-danger)]", cancelled: "bg-white/10 text-white/60" };
const REC: Record<string, [string, string]> = { pending: ["در انتظار تأیید مربی", "bg-[var(--fx-warn-soft)] text-[var(--fx-warn)]"], approved: ["تأیید شد", "bg-[var(--fx-success-soft)] text-[var(--fx-success)]"], rejected: ["رد شد", "bg-[var(--fx-danger-soft)] text-[var(--fx-danger)]"] };
const toLatin = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "");
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function MyCoachPage() {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [reqs, setReqs] = useState<CoachingRequest[] | null>(null);
  const [coaches, setCoaches] = useState<MyCoach[] | null>(null);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState<string | null>(sp.get("sent") ? "درخواست شما برای مربی ارسال شد. نتیجه همین‌جا نمایش داده می‌شود." : null);
  const [pay, setPay] = useState<MyCoach | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(false);
    try { const [r, c] = await Promise.all([coachingService.requests(), coachingService.myCoaches()]); setReqs(r); setCoaches(c); }
    catch { setError(true); }
  }, []);
  useEffect(() => { document.title = "FITOPIA | مربی من"; void load(); }, [load]);
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); setCopied(t); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ } };
  const cancel = async (r: CoachingRequest) => { try { await coachingService.cancelRequest(r.id); await load(); } catch (x) { setNotice(errorText(x)); } };
  const openReqs = (reqs ?? []).filter((r) => r.status !== "accepted" || !coaches?.some((c) => c.coach_handle === r.coach_handle));

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail" dir="rtl">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} /></button>
            <div className="min-w-0 flex-1"><h1 className="fx-page-title font-extrabold">مربی من</h1><p className="text-[10.5px] text-white/60">درخواست‌ها، پرداخت و گفتگو با مربی</p></div>
            <button type="button" onClick={() => navigate("/coaches")} className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-[var(--fx-brand)]/15 px-3 text-xs font-bold text-[var(--fx-brand-light)]"><Search size={15} /> پیدا کردن مربی</button>
          </div>
          {notice ? <p role="status" className="rounded-2xl border border-[var(--fx-brand)]/30 bg-[var(--fx-brand)]/10 px-4 py-3 text-xs leading-6 text-[var(--fx-brand-light)]">{notice}</p> : null}
          {error ? (
            <div role="alert" className="space-y-3 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-6 text-center">
              <p className="text-sm font-bold text-white">اطلاعات دریافت نشد.</p>
              <button type="button" onClick={() => void load()} className="btn btn-primary mx-auto inline-flex min-h-11 items-center gap-2 px-5 text-sm"><RefreshCw size={15} /> تلاش مجدد</button>
            </div>
          ) : null}
          {!reqs && !error ? <div className="skeleton h-40 rounded-2xl" aria-busy="true" /> : null}

          {coaches && reqs && coaches.length === 0 && reqs.length === 0 ? (
            <div className={`${cardCls} space-y-3 px-5 py-8 text-center`}>
              <p className="text-sm font-bold text-white">هنوز مربی ندارید</p>
              <p className="text-xs leading-6 text-white/55">از بین مربیان فیتوپیا یکی را انتخاب کنید و درخواست برنامه بدهید. مربی هزینه را اعلام می‌کند و بعد از واریز، برنامه را برایتان می‌نویسد.</p>
              <button type="button" onClick={() => navigate("/coaches")} className="mx-auto min-h-11 rounded-2xl bg-[var(--fx-brand)] px-6 text-sm font-extrabold text-black">مشاهدهٔ مربیان</button>
            </div>
          ) : null}

          {(coaches ?? []).map((c) => (
            <section key={c.link_id} className={`${cardCls} space-y-4 p-4`}>
              <div className="flex items-center gap-3">
                {c.coach_avatar ? <img src={c.coach_avatar} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--fx-brand)]/15 font-extrabold text-[var(--fx-brand-light)]">{c.coach_name[0]}</span>}
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 font-extrabold text-white">{c.coach_name}{c.is_verified ? <BadgeCheck size={15} className="text-[var(--fx-brand)]" /> : null}</p>
                  <p className="text-[10.5px] text-white/55">{c.gym_name || "مربی آنلاین"}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => navigate(`/my-coach/chat/${c.link_id}`)} className="relative inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-bold text-white">
                  <MessageCircle size={16} /> گفتگو{c.unread ? <span className="absolute -top-1.5 left-2 rounded-full bg-[var(--fx-brand)] px-1.5 text-[10.5px] font-extrabold text-black">{faNum(c.unread)}</span> : null}
                </button>
                <button type="button" onClick={() => navigate("/my-programs")} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-bold text-white"><Dumbbell size={16} /> برنامه‌ها</button>
              </div>

              <div className="rounded-2xl bg-white/[0.04] p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white/65">{c.balance > 0 ? "مبلغ قابل پرداخت" : "وضعیت حساب"}</span>
                  <b className={c.balance > 0 ? "text-[var(--fx-brand-light)]" : "text-[var(--fx-success)]"}>{c.balance > 0 ? `${faNum(c.balance)} تومان` : "تسویه"}</b>
                </div>
                {c.due ? <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><i className="block h-full rounded-full bg-[var(--fx-brand)]" style={{ width: `${Math.min(100, (c.paid / c.due) * 100)}%` }} /></div> : null}
                {c.fees.map((f) => (
                  <p key={f.id} className="mt-2 flex justify-between text-xs text-white/60"><span>{f.title}</span><span>{faNum(f.paid)} از {faNum(f.amount)}</span></p>
                ))}
              </div>

              {c.balance > 0 ? (
                c.cards.length ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-white/70">کارت‌به‌کارت به کارت مربی:</p>
                    {c.cards.map((k) => (
                      <div key={k.id} className="space-y-1.5">
                        <BankCardView number={k.card_number} holder={k.holder_name} bankCode={k.bank_code} compact />
                        <button type="button" onClick={() => void copy(k.card_number)} className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-white/[0.06] px-3 text-xs text-white/80">
                          <Copy size={13} /> {copied === k.card_number ? "کپی شد" : "کپی شمارهٔ کارت"}
                        </button>
                      </div>
                    ))}
                    <button type="button" onClick={() => setPay(c)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--fx-brand)] font-extrabold text-black"><Upload size={17} /> ارسال فیش واریز</button>
                  </div>
                ) : <p className="text-xs leading-6 text-white/55">مربی هنوز کارت بانکی ثبت نکرده است؛ از طریق گفتگو شمارهٔ کارت را بپرسید و سپس فیش را ارسال کنید.
                  <button type="button" onClick={() => setPay(c)} className="mr-1 font-bold text-[var(--fx-brand-light)] underline">ارسال فیش</button></p>
              ) : null}

              {c.receipts.length ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-white/70">فیش‌های ارسالی</p>
                  {c.receipts.map((r) => (
                    <div key={r.id} className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-xs">
                      <span className="min-w-0 flex-1"><b className="text-white">{faNum(r.amount)} تومان</b><span className="text-white/50"> — {formatPersianDate(r.paid_at)}</span>
                        {r.status === "rejected" && r.coach_note ? <span className="block text-[var(--fx-danger)]">دلیل: {r.coach_note}</span> : null}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 ${REC[r.status][1]}`}>{REC[r.status][0]}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {c.payments.length ? (
                <details className="text-xs text-white/60"><summary className="cursor-pointer font-bold text-white/70">تاریخچهٔ پرداخت‌ها ({faNum(c.payments.length)})</summary>
                  {c.payments.map((p) => <p key={p.id} className="mt-1.5 flex justify-between"><span>{formatPersianDate(p.paid_at)}، {p.method}</span><span>{faNum(p.amount)} تومان</span></p>)}
                </details>
              ) : null}
            </section>
          ))}

          {openReqs.length ? (
            <section className="space-y-2">
              <h2 className="text-sm font-extrabold text-white">درخواست‌های من</h2>
              {openReqs.map((r) => (
                <div key={r.id} className={`${cardCls} space-y-1.5 p-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <button type="button" onClick={() => navigate(`/coaches/${r.coach_handle}`)} className="text-sm font-bold text-white">{r.coach_name} — {r.kind_label}</button>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] ${REQ[r.status]}`}>{r.status_label}</span>
                  </div>
                  <p className="text-[10.5px] text-white/50">{formatPersianDate(r.created_at)}</p>
                  {r.status === "rejected" && r.coach_note ? <p className="text-xs text-white/70">پاسخ مربی: {r.coach_note}</p> : null}
                  {r.status === "pending" ? <button type="button" onClick={() => void cancel(r)} className="text-xs font-bold text-[var(--fx-danger)]">لغو درخواست</button> : null}
                </div>
              ))}
            </section>
          ) : null}
        </div>
      </main>
      {pay ? <ReceiptSheet coach={pay} onClose={() => setPay(null)} onDone={() => { setPay(null); setNotice("فیش ارسال شد؛ بعد از تأیید مربی، پرداخت ثبت می‌شود."); void load(); }} /> : null}
      <BottomNavigation />
    </div>
  );
}

function ReceiptSheet({ coach, onClose, onDone }: { coach: MyCoach; onClose: () => void; onDone: () => void }) {
  const open = coach.fees.filter((f) => f.paid < f.amount);
  const [f, setF] = useState({ amount: coach.balance > 0 ? String(coach.balance) : "", paid_at: todayIso(), ref: "", note: "", fee: open[0] ? String(open[0].id) : "",
    card: coach.cards.find((c) => c.is_default)?.id ? String(coach.cards.find((c) => c.is_default)!.id) : "" });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const pick = (x: File | null) => {
    if (x && (x.size > 8 * 1024 * 1024 || !x.type.startsWith("image/"))) { setErr("تصویر فیش باید عکس و کمتر از ۸ مگابایت باشد."); return; }
    setErr(null); setFile(x); setPreview((p) => { if (p) URL.revokeObjectURL(p); return x ? URL.createObjectURL(x) : null; });
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) { setErr("تصویر فیش را انتخاب کنید."); return; }
    if (!Number(f.amount)) { setErr("مبلغ واریزی را وارد کنید."); return; }
    setSending(true); setErr(null);
    const fd = new FormData();
    fd.append("link_id", String(coach.link_id)); fd.append("amount", f.amount); fd.append("paid_at", f.paid_at || todayIso()); fd.append("image", file);
    if (f.ref) fd.append("ref_number", f.ref); if (f.note) fd.append("note", f.note); if (f.fee) fd.append("fee", f.fee); if (f.card) fd.append("card", f.card);
    try { await coachingService.sendReceipt(fd); onDone(); } catch (x) { setErr(errorText(x)); } finally { setSending(false); }
  };
  return (
    <Sheet open onClose={onClose} title={`ارسال فیش برای ${coach.coach_name}`}>
      <form onSubmit={send}>
        {preview ? <img src={preview} alt="پیش‌نمایش فیش" className="max-h-60 w-full rounded-2xl object-contain bg-white/[0.04]" /> : null}
        <label className="mt-1 flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-white/[0.03] text-sm font-bold text-white/80">
          <ImagePlus size={18} /> {file ? "تغییر تصویر فیش" : "انتخاب تصویر فیش"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </label>
        <label className={labelCls} htmlFor="am">مبلغ واریزی (تومان)</label>
        <input id="am" dir="ltr" inputMode="numeric" className={inputCls} value={f.amount ? Number(f.amount).toLocaleString("en-US") : ""} onChange={(e) => setF((x) => ({ ...x, amount: toLatin(e.target.value).slice(0, 10) }))} />
        {open.length > 1 ? (<><label className={labelCls} htmlFor="fe">بابت</label>
          <select id="fe" className={inputCls} value={f.fee} onChange={(e) => setF((x) => ({ ...x, fee: e.target.value }))}>{open.map((x) => <option key={x.id} value={x.id}>{x.title} — {faNum(x.amount - x.paid)} تومان</option>)}</select></>) : null}
        {coach.cards.length > 1 ? (<><label className={labelCls} htmlFor="cd">به کارت</label>
          <select id="cd" className={inputCls} value={f.card} onChange={(e) => setF((x) => ({ ...x, card: e.target.value }))}>{coach.cards.map((k) => <option key={k.id} value={k.id}>{k.bank_name} — {k.card_number.slice(-4)}</option>)}</select></>) : null}
        <span className={labelCls}>تاریخ واریز</span>
        <JalaliDateSelect id="pd" value={f.paid_at} onChange={(iso) => setF((x) => ({ ...x, paid_at: iso }))} />
        <label className={labelCls} htmlFor="rf">شمارهٔ پیگیری (اختیاری)</label>
        <input id="rf" dir="ltr" inputMode="numeric" className={inputCls} maxLength={40} value={f.ref} onChange={(e) => setF((x) => ({ ...x, ref: toLatin(e.target.value) }))} />
        <label className={labelCls} htmlFor="nt">توضیح (اختیاری)</label>
        <input id="nt" className={inputCls} maxLength={255} value={f.note} onChange={(e) => setF((x) => ({ ...x, note: e.target.value }))} />
        {err ? <p role="alert" className="mt-2 text-xs text-[var(--fx-danger)]">{err}</p> : null}
        <button type="submit" disabled={sending} className="mt-4 min-h-12 w-full rounded-2xl bg-[var(--fx-brand)] font-extrabold text-black disabled:opacity-50">{sending ? "در حال ارسال…" : "ارسال فیش"}</button>
      </form>
    </Sheet>
  );
}
