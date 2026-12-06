/**
 * پروفایل مربی — Route: /coaches/:handle
 * Résumé, certificates, public programmes and «درخواست برنامه» (the coach answers with a price in the coach panel).
 */
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, BadgeCheck, Award, MapPin, Instagram, Dumbbell, Send } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { coachingService, errorText, type CoachDetail } from "../services/coachingService";
import { Sheet, inputCls, labelCls, cardCls, faNum } from "../components/coaching/Sheet";
import { CoachAvatar } from "./CoachesPage";

const GOALS: Record<string, string> = { fat_loss: "کاهش چربی", muscle_gain: "افزایش حجم عضلانی", strength: "افزایش قدرت", fitness: "آمادگی عمومی", performance: "عملکرد ورزشی", rehab: "توانبخشی", health: "سلامت" };
const LEVEL: Record<string, string> = { beginner: "مبتدی", intermediate: "متوسط", advanced: "پیشرفته" };

export function CoachProfilePage() {
  const { handle = "" } = useParams();
  const navigate = useNavigate();
  const [c, setC] = useState<CoachDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ kind: "training", goal: "", message: "" });
  const [sending, setSending] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  useEffect(() => {
    coachingService.coach(handle).then((d) => { setC(d); document.title = `FITOPIA | ${d.display_name}`; })
      .catch((e) => setError((e as { response?: { status?: number } })?.response?.status === 404 ? "مربی پیدا نشد." : errorText(e)));
  }, [handle]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.goal) { setFormErr("هدف خود را انتخاب کنید."); return; }
    if (f.message.trim().length < 10) { setFormErr("کمی دربارهٔ شرایط خودتان بنویسید (سن، سابقهٔ ورزش، آسیب‌ها، وقت آزاد…)."); return; }
    setSending(true); setFormErr(null);
    try { await coachingService.sendRequest({ coach_handle: handle, ...f, message: f.message.trim() }); setOpen(false); navigate("/my-coach?sent=1"); }
    catch (x) { setFormErr(errorText(x)); }
    finally { setSending(false); }
  };

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail" dir="rtl">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
          <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} /></button>
          {error ? <p className={`${cardCls} px-5 py-8 text-center text-sm text-white/70`}>{error}</p> : null}
          {!c && !error ? <div className="skeleton h-60 rounded-3xl" aria-busy="true" /> : null}
          {c ? (
            <>
              <section className="rounded-3xl border border-[var(--fx-brand)]/25 bg-gradient-to-b from-[var(--fx-brand)]/15 via-[var(--fx-surface)] to-[var(--fx-surface)] p-5 text-center">
                <div className="flex justify-center"><CoachAvatar c={c} size={92} /></div>
                <h1 className="fx-page-title mt-3 flex items-center justify-center gap-1.5 font-extrabold">{c.display_name}{c.is_verified ? <BadgeCheck size={20} className="text-[var(--fx-brand)]" aria-label="تأییدشده توسط فیتوپیا" /> : null}</h1>
                <p dir="ltr" className="text-xs text-white/50">@{c.handle}</p>
                {c.headline ? <p className="mt-2 text-sm text-white/80">{c.headline}</p> : null}
                <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-[10.5px]">
                  {c.is_verified ? <span className="rounded-full bg-[var(--fx-surface-raised)] px-2.5 py-1 text-[var(--fx-text-tertiary)]">تأییدشده توسط فیتوپیا</span> : null}
                  {c.experience_years ? <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-white/75">{faNum(c.experience_years)} سال سابقه</span> : null}
                  {c.city ? <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-2.5 py-1 text-white/75"><MapPin size={11} /> {c.city}</span> : null}
                  {c.accepts_online ? <span className="rounded-full bg-[var(--fx-success-soft)] px-2.5 py-1 text-[var(--fx-success)]">مربیگری آنلاین</span> : null}
                </div>
                {c.gyms.length ? <p className="mt-2 text-xs text-white/55">مربی {c.gyms.map((g) => g.name).join("، ")}</p> : null}
                <button type="button" onClick={() => setOpen(true)} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--fx-brand)] text-[15px] font-extrabold text-black shadow-[0_14px_30px_-10px_rgba(255,138,36,0.8)] active:scale-[0.98]">
                  <Send size={18} /> درخواست برنامه
                </button>
              </section>

              {c.specialties.length ? (
                <div className="flex flex-wrap gap-1.5">{c.specialties.map((s) => <span key={s} className="rounded-full bg-[var(--fx-brand)]/12 px-3 py-1 text-xs font-bold text-[var(--fx-brand-light)]">{s}</span>)}</div>
              ) : null}
              {c.bio ? <section className={`${cardCls} p-4`}><h2 className="mb-2 text-sm font-extrabold text-white">دربارهٔ مربی</h2><p className="whitespace-pre-line text-[13px] leading-7 text-white/75">{c.bio}</p></section> : null}
              {c.certifications.length ? (
                <section className={`${cardCls} space-y-2 p-4`}>
                  <h2 className="text-sm font-extrabold text-white">مدارک</h2>
                  {c.certifications.map((x, i) => (
                    <p key={i} className="flex items-start gap-2 text-[13px] text-white/80"><Award size={15} className="mt-0.5 shrink-0 text-[var(--fx-brand)]" />
                      <span>{x.title}{x.issuer ? <span className="text-white/50"> — {x.issuer}</span> : null}{x.year ? <span className="text-white/50"> ({faNum(x.year)})</span> : null}</span></p>
                  ))}
                </section>
              ) : null}
              {c.achievements ? <section className={`${cardCls} p-4`}><h2 className="mb-2 text-sm font-extrabold text-white">افتخارات</h2><p className="whitespace-pre-line text-[13px] leading-7 text-white/75">{c.achievements}</p></section> : null}
              {c.public_programs.length ? (
                <section className="space-y-2">
                  <h2 className="text-sm font-extrabold text-white">برنامه‌های عمومی مربی</h2>
                  {c.public_programs.map((p) => (
                    <div key={p.id} className={`${cardCls} flex items-center gap-3 p-3`}>
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--fx-brand)]/15 text-[var(--fx-brand)]"><Dumbbell size={20} /></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-white">{p.title}</span>
                        <span className="block text-[10.5px] text-white/55">{[p.level ? LEVEL[p.level] : "", `${faNum(p.days_per_week)} روز در هفته`, `${faNum(p.exercises_count)} حرکت`].filter(Boolean).join("، ")}</span></span>
                    </div>
                  ))}
                </section>
              ) : null}
              {c.instagram ? <a href={`https://instagram.com/${c.instagram}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-white/60"><Instagram size={14} /> <span dir="ltr">@{c.instagram}</span></a> : null}
            </>
          ) : null}
        </div>
      </main>
      <Sheet open={open} onClose={() => setOpen(false)} title="درخواست برنامه">
        <form onSubmit={send}>
          <span className={labelCls}>نوع برنامه</span>
          <div className="grid grid-cols-3 gap-1.5">
            {[["training", "تمرینی"], ["diet", "غذایی"], ["both", "هر دو"]].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setF((x) => ({ ...x, kind: v }))} aria-pressed={f.kind === v}
                className={`min-h-11 rounded-xl text-sm font-bold ${f.kind === v ? "bg-[var(--fx-brand)] text-black" : "border border-white/10 bg-white/[0.04] text-white/80"}`}>{l}</button>
            ))}
          </div>
          <label className={labelCls} htmlFor="goal">هدف</label>
          <select id="goal" className={inputCls} value={f.goal} onChange={(e) => setF((x) => ({ ...x, goal: e.target.value }))}>
            <option value="">انتخاب کنید</option>{Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <label className={labelCls} htmlFor="msg">شرایط شما</label>
          <textarea id="msg" rows={5} maxLength={1500} className={`${inputCls} py-3 leading-7`} value={f.message} onChange={(e) => setF((x) => ({ ...x, message: e.target.value }))}
            placeholder="سن، قد و وزن، سابقهٔ ورزش، آسیب‌دیدگی، چند روز در هفته وقت دارید، باشگاه یا خانه…" />
          {formErr ? <p role="alert" className="mt-2 text-xs text-[var(--fx-danger)]">{formErr}</p> : null}
          <p className="mt-3 text-[10.5px] leading-6 text-white/50">مربی درخواست را بررسی می‌کند و هزینه را اعلام می‌کند. بعد از پذیرش، به کارت مربی واریز و فیش را در «مربی من» ارسال کنید.</p>
          <button type="submit" disabled={sending} className="mt-4 min-h-12 w-full rounded-2xl bg-[var(--fx-brand)] font-extrabold text-black disabled:opacity-50">{sending ? "در حال ارسال…" : "ارسال درخواست"}</button>
        </form>
      </Sheet>
      <BottomNavigation />
    </div>
  );
}
