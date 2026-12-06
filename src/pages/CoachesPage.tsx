/**
 * مربیان — Route: /coaches
 * Search coaches by name, username (@handle), specialty or city; Fitopia-verified and featured coaches first.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, BadgeCheck, Search, Star, MapPin, RefreshCw } from "lucide-react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { coachingService, type CoachCard } from "../services/coachingService";
import { cardCls, faNum } from "../components/coaching/Sheet";

export function CoachAvatar({ c, size = 56 }: { c: { display_name: string; avatar: string | null }; size?: number }) {
  return c.avatar ? <img src={c.avatar} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="flex shrink-0 items-center justify-center rounded-full bg-[var(--fx-brand)]/15 font-extrabold text-[var(--fx-brand-light)]" style={{ width: size, height: size, fontSize: size / 2.6 }}>{c.display_name?.[0] || "م"}</span>;
}

function Row({ c, onOpen }: { c: CoachCard; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className={`${cardCls} flex w-full items-center gap-3 p-3 text-right transition active:scale-[0.99]`}>
      <CoachAvatar c={c} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[15px] font-extrabold text-white">{c.display_name}{c.is_verified ? <BadgeCheck size={16} className="text-[var(--fx-brand)]" aria-label="تأییدشده" /> : null}</span>
        <span className="block truncate text-xs text-white/60">{c.headline || c.specialties.join("، ") || "مربی"}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-white/50">
          <span dir="ltr">@{c.handle}</span>
          {c.city ? <span className="inline-flex items-center gap-0.5"><MapPin size={11} /> {c.city}</span> : null}
          {c.experience_years ? <span>{faNum(c.experience_years)} سال سابقه</span> : null}
          {c.accepts_online ? <span className="rounded-full bg-[var(--fx-success-soft)] px-2 py-0.5 text-[var(--fx-success)]">آنلاین</span> : null}
        </span>
      </span>
    </button>
  );
}

export function CoachesPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [list, setList] = useState<CoachCard[] | null>(null);
  const [featured, setFeatured] = useState<CoachCard[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => { document.title = "FITOPIA | مربیان"; coachingService.featured().then(setFeatured).catch(() => setFeatured([])); }, []);
  useEffect(() => {
    const t = setTimeout(() => { setError(false); coachingService.coaches(q.trim()).then(setList).catch(() => setError(true)); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail" dir="rtl">
      <Header />
      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
          <div className="flex items-center gap-3 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت"><ArrowRight size={20} /></button>
            <div><h1 className="fx-page-title font-extrabold">مربیان</h1><p className="text-[10.5px] text-white/60">برنامهٔ تمرینی و غذایی از مربی دلخواهتان بگیرید</p></div>
          </div>
          <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4">
            <Search size={18} className="text-white/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="نام، نام کاربری مربی، تخصص یا شهر" aria-label="جستجوی مربی"
              className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/35 focus:outline-none" />
          </label>

          {!q && featured.length ? (
            <section className="space-y-2.5">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-white"><Star size={15} className="text-[var(--fx-brand)]" fill="currentColor" /> مربیان برتر</h2>
              <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                {featured.map((c) => (
                  <button key={c.handle} type="button" onClick={() => navigate(`/coaches/${c.handle}`)}
                    className="w-40 shrink-0 snap-start rounded-2xl border border-[var(--fx-brand)]/25 bg-gradient-to-b from-[var(--fx-brand)]/15 to-transparent p-3 text-center">
                    <div className="flex justify-center"><CoachAvatar c={c} size={64} /></div>
                    <p className="mt-2 flex items-center justify-center gap-1 truncate text-sm font-extrabold text-white">{c.display_name}{c.is_verified ? <BadgeCheck size={14} className="text-[var(--fx-brand)]" /> : null}</p>
                    <p className="truncate text-[10.5px] text-white/55">{c.specialties[0] || c.headline || "مربی"}</p>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-2.5">
            {!q ? <h2 className="text-sm font-extrabold text-white">همهٔ مربیان</h2> : null}
            {error ? (
              <div role="alert" className="space-y-3 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-6 text-center">
                <p className="text-sm font-bold text-white">فهرست مربیان دریافت نشد.</p>
                <button type="button" onClick={() => setQ((x) => x + "")} className="btn btn-primary mx-auto inline-flex min-h-11 items-center gap-2 px-5 text-sm"><RefreshCw size={15} /> تلاش مجدد</button>
              </div>
            ) : null}
            {!list && !error ? <div className="skeleton h-24 rounded-2xl" aria-busy="true" /> : null}
            {list && list.length === 0 ? <p className={`${cardCls} px-5 py-8 text-center text-sm text-white/60`}>مربی‌ای با این مشخصات پیدا نشد.</p> : null}
            {(list ?? []).map((c) => <Row key={c.handle} c={c} onOpen={() => navigate(`/coaches/${c.handle}`)} />)}
          </section>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
