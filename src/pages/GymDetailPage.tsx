/**
 * Gym detail — tour hero, sport/coach sheets, share sheet, Persian phone, no prices.
 * See artifacts/GymDetailPage.tsx for full source if this stub is present.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { API_BASE_URL, API_ORIGIN, mediaUrl } from "../config";
import apiService from "../services/api";
import { isEmbedded } from "../utils/embed";
import { SHEET_MSG, isSheetMessage, swipeIntent, type SheetSnapMsg } from "../utils/sheetBridge";
import {
  ArrowRight, Share2, MapPin, Clock, Star, Phone, Globe, Instagram,
  MessageCircle, Users, AlertCircle, ChevronLeft, ChevronRight, Check, Lock,
  Building2, RefreshCw, Navigation, Dumbbell, Send, Play, X, Copy, Link2, ChevronDown,
} from "lucide-react";
import type { Gym, Sport } from "../hooks/useGymAPI";
import { BottomNavigation } from "../components/BottomNavigation";
import { useAuth } from "../context/AuthContext";
import { useGymAccess, dayOfWeekFa, formatTimeFa, type SportScheduleResponse } from "../hooks/useGymAccess";
import { ACCESS_REASON_TEXT } from "../utils/accessReason";
import { googleMapsDirectionsUrl, neshanPointUrl, neshanRouteUrl, validCoord } from "../utils/neshanLinks";
import { useUserLocation } from "../hooks/useUserLocation";
import { RichText } from "../components/RichText";
import Toast from "../components/Toast";
import { inferGymGender, type GymGender } from "../components/GymCard";

function resolveMedia(src?: string | null): string | null {
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://")) return src;
  return mediaUrl(src) ?? `${API_ORIGIN}${src.startsWith("/") ? "" : "/"}${src}`;
}

function getYoutubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch { /* ignore */ }
  return null;
}

function getImageUrl(image: unknown): string | null {
  if (typeof image === "string") return resolveMedia(image);
  if (image && typeof image === "object" && "image" in image) {
    return resolveMedia((image as { image?: string }).image);
  }
  return null;
}

function toPersianDigits(input?: string | number | null): string {
  if (input == null) return "";
  const map: Record<string, string> = {
    "0": "۰", "1": "۱", "2": "۲", "3": "۳", "4": "۴",
    "5": "۵", "6": "۶", "7": "۷", "8": "۸", "9": "۹",
  };
  return String(input).replace(/[0-9]/g, (d) => map[d] ?? d);
}

const SPORT_GENDER_FA: Record<string, string> = { all: "مختلط (آقایان و بانوان)", male: "ویژه‌ی آقایان", female: "ویژه‌ی بانوان" };

function genderLabelFa(g: GymGender): string {
  if (g === "women") return "زنانه";
  if (g === "men") return "مردانه";
  return "مختلط";
}

type CoachView = { id: number; name: string; specialty?: string; image?: string | null; bio?: string };

function normalizeCoach(raw: Record<string, unknown>, idx: number): CoachView {
  return {
    id: Number(raw.id ?? idx),
    name: String(raw.full_name ?? raw.name ?? raw.coach_name ?? "مربی"),
    specialty: typeof raw.specialty === "string" ? raw.specialty : undefined,
    image: resolveMedia((raw.image as string) ?? null),
    bio: typeof raw.bio === "string" ? raw.bio : undefined,
  };
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-[15px] font-bold text-white tracking-tight">
      <span className="inline-block h-4 w-1 rounded-full bg-primary shrink-0" aria-hidden />
      {children}
    </h2>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4 sm:p-5 ${className}`}>
      {children}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] home-with-rail" aria-busy="true">
      <div className="home-shell home-pad pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto max-w-3xl space-y-5 pb-28">
          <div className="skeleton aspect-[16/10] w-full rounded-2xl" />
          <div className="skeleton h-12 w-full rounded-2xl" />
          <div className="skeleton h-32 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function BottomSheet({
  open, onClose, title, children, z = 60,
}: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; z?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev || "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 flex items-end justify-center sm:items-center" style={{ zIndex: z }} role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[var(--fx-surface-2)] shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--fx-border)] bg-[var(--fx-surface-2)]/95 px-4 py-3.5">
          <button type="button" onClick={onClose} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-white/70" aria-label="بستن">
            <X size={20} aria-hidden />
          </button>
          <h3 className="min-w-0 flex-1 truncate text-center text-base font-bold text-white">{title}</h3>
          <span className="w-10" aria-hidden />
        </div>
        <div className="p-4 pb-8">{children}</div>
      </div>
    </div>
  );
}

export function GymDetailPage() {
  const { gymId } = useParams<{ gymId: string }>();
  const navigate = useNavigate();
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [newComment, setNewComment] = useState("");
  const [commentRating, setCommentRating] = useState(5);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [comments, setComments] = useState<{ id: number; user_name: string; text: string; rating?: number }[]>([]);
  const { isAuthenticated } = useAuth();
  const { sports: accessSports, info: accessInfo, subscriptionInfo, loading: accessLoading, hasSportAccess, fetchCoaches, fetchSchedule } = useGymAccess(Number(gymId));
  const { location: userLoc, isFallback: locIsFallback } = useUserLocation();
  const [sportSchedule, setSportSchedule] = useState<SportScheduleResponse | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [coachesLocked, setCoachesLocked] = useState(false);
  const [sportOpen, setSportOpen] = useState(false);
  const [selectedSport, setSelectedSport] = useState<{ id: number; name: string } | null>(null);
  const [sportCoaches, setSportCoaches] = useState<CoachView[] | null>(null);
  const [sportLoading, setSportLoading] = useState(false);
  const [sportError, setSportError] = useState<string | null>(null);
  const [coachOpen, setCoachOpen] = useState(false);
  const [selectedCoach, setSelectedCoach] = useState<CoachView | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" | "warning" } | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Inside the map's bottom sheet: report swipes to the parent so the whole sheet follows the gesture
  useEffect(() => {
    if (!isEmbedded()) return;
    let snap: SheetSnapMsg = "half";
    let startY: number | null = null;
    let sent = false;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !isSheetMessage(e.data) || !e.data.snap) return;
      snap = e.data.snap;
    };
    const send = (request: "expand" | "shrink") => {
      window.parent.postMessage({ type: SHEET_MSG, request }, window.location.origin);
      snap = request === "expand" ? "full" : "half";
    };
    const onStart = (e: TouchEvent) => { startY = e.touches[0]?.clientY ?? null; sent = false; };
    const onMove = (e: TouchEvent) => {
      if (startY == null || sent) return;
      const dy = startY - (e.touches[0]?.clientY ?? startY);
      const intent = swipeIntent(dy, snap, window.scrollY || document.documentElement.scrollTop);
      if (intent) { sent = true; send(intent); }
    };
    const onEnd = () => { startY = null; };
    const onWheel = (e: WheelEvent) => {
      const intent = swipeIntent(e.deltaY, snap, window.scrollY || document.documentElement.scrollTop, 10);
      if (intent) send(intent);
    };
    window.addEventListener("message", onMsg);
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);

  const loadGym = async () => {
    if (!gymId) return;
    try {
      setLoading(true);
      setError(null);
      // public endpoint (no Authorization header on purpose: a stale token must not break it)
      let response: Response;
      try {
        response = await fetch(`${API_BASE_URL}/gym/${gymId}/`);
      } catch {
        throw new Error("ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.");
      }
      if (response.status === 404) throw new Error("باشگاه یافت نشد");
      if (!response.ok) throw new Error("خطا در دریافت اطلاعات باشگاه. کمی بعد دوباره تلاش کنید.");
      const data = await response.json();
      setGym(data);
      if (data.reviews && Array.isArray(data.reviews)) {
        setComments(data.reviews.map((r: Record<string, unknown>) => ({
          id: Number(r.id),
          user_name: String(r.name ?? r.user_name ?? "کاربر"),
          text: String(r.comment ?? r.text ?? ""),
          rating: typeof r.rating === "number" ? r.rating : undefined,
        })));
      } else setComments([]);
      setSlideIndex(0);
      document.title = data?.name ? `FITOPIA | ${data.name}` : "FITOPIA | جزئیات باشگاه";
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطایی رخ داد");
      setGym(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadGym(); }, [gymId]);

  const slides = useMemo(() => {
    const list: string[] = [];
    const cover = resolveMedia(gym?.cover_image ?? null);
    if (cover) list.push(cover);
    if (gym?.images?.length) {
      for (const img of gym.images) {
        const u = getImageUrl(img);
        if (u && !list.includes(u)) list.push(u);
      }
    }
    return list;
  }, [gym?.cover_image, gym?.images]);

  const rating =
    typeof gym?.popularity_score === "number" && gym.popularity_score > 0
      ? gym.popularity_score.toFixed(1)
      : typeof gym?.average_rating === "number" && gym.average_rating > 0
        ? gym.average_rating.toFixed(1)
        : null;

  const sportsList: Sport[] = useMemo(() => {
    if (accessSports && accessSports.length > 0) return accessSports;
    if (gym?.sports?.length) return gym.sports;
    return [];
  }, [accessSports, gym?.sports]);

  const coachesList: CoachView[] = useMemo(() => {
    if (!gym?.coaches?.length) return [];
    return gym.coaches.map((c, i) => normalizeCoach(c as unknown as Record<string, unknown>, i));
  }, [gym?.coaches]);

  const gymGender = useMemo(
    () => inferGymGender({ id: gym?.id ?? 0, name: gym?.name, description: gym?.description }),
    [gym?.id, gym?.name, gym?.description],
  );

  const hasSocial = Boolean(gym?.instagram || gym?.telegram || gym?.whatsapp || gym?.website);

  const nextSlide = () => { if (slides.length > 1) setSlideIndex((p) => (p + 1) % slides.length); };
  const prevSlide = () => { if (slides.length > 1) setSlideIndex((p) => (p - 1 + slides.length) % slides.length); };

  const openSport = async (sport: Sport) => {
    // Always open the sheet: schedule + sport-level gender are public; access (or the reason for lack of it) is shown inside.
    setSelectedSport({ id: sport.id, name: sport.name });
    setSportOpen(true);
    setSportLoading(true);
    setSportError(null);
    setCoachesLocked(false);
    setScheduleError(null);
    setSportSchedule(null);
    setSportCoaches(null);
    // coaches are only served to users whose subscription covers this gym (API returns 403 otherwise);
    // don't request what we know will be refused
    const canSeeCoaches = isAuthenticated && hasSportAccess(sport.id);
    const [coachesRes, scheduleRes] = await Promise.allSettled([
      canSeeCoaches ? fetchCoaches(sport.id) : Promise.resolve(null),
      fetchSchedule(sport.id),
    ]);
    if (coachesRes.status === "fulfilled" && coachesRes.value === null) {
      setSportCoaches([]);
      setCoachesLocked(true);
    } else if (coachesRes.status === "fulfilled") {
      setSportCoaches((coachesRes.value || []).map((c, i) => normalizeCoach(c as unknown as Record<string, unknown>, i)));
    } else {
      // the API returns 403 for sports the user's subscription does not cover — that is not an error
      const st = (coachesRes.reason as { response?: { status?: number } })?.response?.status;
      if (st === 403 || st === 401) {
        setSportCoaches([]);
        setCoachesLocked(true);
      } else {
        setSportError("خطا در دریافت مربیان");
      }
    }
    if (scheduleRes.status === "fulfilled") setSportSchedule(scheduleRes.value);
    else setScheduleError("خطا در دریافت برنامه‌ی کلاس‌ها");
    setSportLoading(false);
  };

  // server-computed reason (sports-access.access_reason) is the source of truth
  const accessReason = (isAuthenticated ? (accessInfo.access_reason ?? "no_subscription") : "login_required") as keyof typeof ACCESS_REASON_TEXT | "ok";
  const selectedSportInfo = selectedSport ? accessSports?.find((x) => x.id === selectedSport.id) : undefined;

  const dest = validCoord(gym?.latitude, gym?.longitude);
  const origin = !locIsFallback ? validCoord(userLoc.lat, userLoc.lon) : null;
  const openExternal = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
  /** «مسیریابی»: Neshan route (nshn.ir opens the Neshan app when installed, else the Neshan web app) */
  const openNavigation = () => {
    if (!dest) { setToast({ message: "مختصات این باشگاه ثبت نشده است.", type: "warning" }); return; }
    setNavOpen(true); // ask: Neshan or Google Maps
  };
  const goNavigate = (app: "neshan" | "google") => {
    if (!dest) return;
    setNavOpen(false);
    // Neshan routing needs a real origin; without one it opens the destination point (route from there)
    openExternal(app === "neshan" ? (origin ? neshanRouteUrl(dest, origin) : neshanPointUrl(dest)) : googleMapsDirectionsUrl(dest, origin));
  };
  /** «مشاهده روی نقشه»: this gym on the app's own map page */
  const openMap = () => {
    if (!gym) return;
    navigate(`/gym-map?gym=${gym.id}`);
  };


  /** Backend: POST /gym/{id}/reviews/ {rating 1–5, comment} (auth required) → the created review */
  const handleAddComment = async () => {
    if (!newComment.trim() || !gymId || commentSubmitting) return;
    setCommentSubmitting(true);
    try {
      const created = await apiService.post<Record<string, unknown>>(`/gym/${gymId}/reviews/`, {
        rating: commentRating,
        comment: newComment.trim(),
      });
      setComments((prev) => [{
        id: Number(created?.id ?? Date.now()),
        user_name: String(created?.name ?? created?.user_name ?? "شما"),
        text: String(created?.comment ?? newComment.trim()),
        rating: typeof created?.rating === "number" ? (created.rating as number) : commentRating,
      }, ...prev]);
      setNewComment("");
      setCommentRating(5);
      setToast({ message: "نظر شما ثبت شد", type: "success" });
    } catch (err) {
      const e = err as { status?: number; message?: string; data?: Record<string, unknown> };
      const field = (v: unknown) => (Array.isArray(v) ? String(v[0]) : typeof v === "string" ? v : null);
      // 401 already triggered the session-expired flow in api.ts
      const message =
        e?.status === 400
          ? field(e.data?.comment) || field(e.data?.rating) || "اطلاعات نظر معتبر نیست."
          : e?.status === 409
            ? "شما قبلاً برای این باشگاه نظر ثبت کرده‌اید."
            : e?.status === 429
              ? "سقف ثبت نظر امروز پر شده است. فردا دوباره تلاش کنید."
              : e?.status === 401
            ? "نشست شما منقضی شده است. دوباره وارد شوید."
            : e?.status === 0
              ? e.message || "ارتباط با سرور برقرار نشد."
              : "ثبت نظر انجام نشد؛ دوباره تلاش کنید.";
      setToast({ message, type: "error" });
    } finally {
      setCommentSubmitting(false);
    }
  };

  if (loading) return <DetailSkeleton />;
  if (error || !gym) {
    return (
      <div className="min-h-dvh bg-[var(--fx-canvas)] home-with-rail flex flex-col">
        <div className="home-shell home-pad flex-1 flex flex-col items-center justify-center gap-4 text-center">
          <AlertCircle className="h-10 w-10 text-[var(--fx-danger)]" aria-hidden />
          <p className="text-sm font-semibold text-white">{error || "اطلاعات باشگاه یافت نشد"}</p>
          <button type="button" onClick={loadGym} className="btn btn-primary min-h-11 px-5 text-sm inline-flex items-center gap-2">
            <RefreshCw size={16} aria-hidden /> تلاش مجدد
          </button>
        </div>
        {!isEmbedded() ? <BottomNavigation /> : null}
      </div>
    );
  }

  const embedded = isEmbedded();

  const phoneDisplay = gym.phone ? toPersianDigits(gym.phone) : null;
  const phoneHref = gym.phone ? `tel:${String(gym.phone).replace(/\s/g, "")}` : null;
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";

  // inline details of the opened sport (schedule · gender · access/credits · coaches)
  const sportPanel = (
        <div className="space-y-4">
          {selectedSport && accessReason === "ok" ? (
            <div role="status" className="space-y-1.5 rounded-xl border border-primary/30 bg-primary/[0.08] p-3.5 text-right">
              <p className="flex items-center gap-1.5 text-sm font-bold text-white"><Check size={14} className="text-primary" aria-hidden />این رشته در اشتراک فعلی شما فعال است.</p>
              <p className="text-xs text-white/75">هزینه هر جلسه: {toPersianDigits(selectedSportInfo?.credits_per_session ?? 1)} اعتبار</p>
              {accessInfo.credits ? <p className="text-xs text-white/75">اعتبار باقی‌مانده: {toPersianDigits(accessInfo.credits.remaining)} از {toPersianDigits(accessInfo.credits.total)}</p> : null}
              {subscriptionInfo?.end_date ? <p className="text-xs text-white/60">انقضا: {new Date(subscriptionInfo.end_date).toLocaleDateString("fa-IR")}</p> : null}
            </div>
          ) : null}
          {selectedSport && accessReason !== "ok" ? (
            <div role="alert" className="space-y-3 rounded-xl border border-[rgba(255,179,92,0.35)] bg-[var(--fx-brand-light)]/[0.07] p-3.5 text-right">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-bold text-white"><Lock size={14} className="text-[var(--fx-warn)]" aria-hidden />{ACCESS_REASON_TEXT[accessReason].title}</p>
                <p className="text-xs leading-relaxed text-white/65">{ACCESS_REASON_TEXT[accessReason].body}</p>
                <p className="text-xs text-white/60">هزینه هر جلسه: {toPersianDigits(selectedSportInfo?.credits_per_session ?? 1)} اعتبار</p>
              </div>
              {accessReason !== "login_required" && accessInfo.gym_plans.length > 0 ? (
                <ul className="space-y-1.5" aria-label="اشتراک‌های این باشگاه">
                  {accessInfo.gym_plans.map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => navigate(`/subscriptions/${p.id}`, { state: { from: `/gym/${gymId}` } })} className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-right">
                        <span className="flex items-center justify-between gap-2 text-sm font-bold text-white"><span className="truncate">{p.name}</span><span className="shrink-0 tabular-nums text-primary">{p.price === 0 ? "رایگان" : `${toPersianDigits(p.price.toLocaleString("en-US"))} تومان`}</span></span>
                        <span className="mt-0.5 block text-[10.5px] text-white/60">{toPersianDigits(p.token_count)} اعتبار · {toPersianDigits(p.duration_days)} روز · {toPersianDigits(p.gyms_count)} باشگاه</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {accessReason !== "login_required" && accessInfo.gym_plans.length === 0 ? <p className="text-xs text-white/60">فعلاً اشتراکی که این باشگاه را شامل شود وجود ندارد.</p> : null}
              <button type="button" className="btn btn-primary min-h-11 w-full text-sm font-bold"
                onClick={() => navigate(accessReason === "login_required" ? "/login" : `/subscriptions?gym=${gymId}`, { state: { from: `/gym/${gymId}` } })}>
                {accessReason === "login_required" ? "ورود به حساب" : "مشاهده اشتراک‌های این باشگاه"}
              </button>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2 justify-end">
            {sportSchedule && SPORT_GENDER_FA[sportSchedule.gender_restriction ?? ""] ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 text-[10.5px] font-semibold text-white/80">
                <Users size={12} aria-hidden /> {SPORT_GENDER_FA[sportSchedule.gender_restriction ?? ""]}
              </span>
            ) : null}
          </div>
          <div>
            <p className="mb-2 text-xs font-bold text-white/80">برنامه‌ی کلاس‌ها</p>
            {sportLoading ? <p className="py-3 text-center text-sm text-white/60">در حال بارگذاری…</p>
            : scheduleError ? <p className="py-3 text-center text-sm text-[var(--fx-danger)]">{scheduleError}</p>
            : !sportSchedule || sportSchedule.schedules.length === 0 ? <p className="py-3 text-center text-sm text-white/60">برنامه‌ای برای این رشته ثبت نشده است</p>
            : (
              <ul className="space-y-1.5">
                {sportSchedule.schedules.map((it, k) => (
                  <li key={`${it.day_of_week}-${it.start_time}-${k}`} className="flex items-center justify-between rounded-xl border border-[var(--fx-border)] bg-white/[0.03] px-3 py-2.5 text-sm">
                    <span className="font-semibold text-white">{it.day_name || dayOfWeekFa(it.day_of_week)}</span>
                    <span className="tabular-nums text-white/75" dir="ltr">{toPersianDigits(formatTimeFa(it.start_time))} – {toPersianDigits(formatTimeFa(it.end_time))}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {gym.working_hours && (
            <div className="rounded-xl border border-[var(--fx-border)] bg-white/[0.03] p-3.5 text-right">
              <p className="text-[10.5px] text-white/60 mb-1">ساعت فعالیت</p>
              <p className="text-sm font-semibold text-white">{gym.working_hours}</p>
            </div>
          )}
          <div>
            <p className="mb-2 text-xs font-bold text-white/80">مربیان این رشته</p>
            {sportLoading ? <p className="py-6 text-center text-sm text-white/60">در حال بارگذاری…</p>
            : sportError ? <p className="py-6 text-center text-sm text-[var(--fx-danger)]">{sportError}</p>
            : !sportCoaches || sportCoaches.length === 0 ? <p className="py-6 text-center text-sm text-white/60">{coachesLocked ? "فهرست مربیان این رشته بعد از تهیهٔ اشتراک نمایش داده می‌شود." : "مربی‌ای ثبت نشده است"}</p>
            : (
              <ul className="space-y-2">
                {sportCoaches.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => { setSelectedCoach(c); setCoachOpen(true); }}
                      className="flex w-full items-center gap-3 rounded-xl border border-[var(--fx-border)] bg-white/[0.03] p-3 text-right hover:bg-white/[0.06]">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.05]">
                        {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover" /> : (
                          <div className="flex h-full w-full items-center justify-center"><Users size={18} className="text-white/60" aria-hidden /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white truncate">{c.name}</p>
                        {c.specialty && <p className="text-[10.5px] text-white/50 truncate">{c.specialty}</p>}
                      </div>
                      <ChevronLeft size={16} className="text-white/60 shrink-0" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
  );

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <header className={`sticky top-0 z-40 border-b border-[var(--fx-border)] bg-[var(--fx-canvas)]/88 backdrop-blur-md ${embedded ? "hidden" : ""}`}>
        <div className="home-shell home-pad flex items-center justify-between gap-3 py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))]">
          {embedded ? (
            <span className="min-h-11 min-w-11" aria-hidden />
          ) : (
            <button type="button" onClick={() => navigate(-1)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="بازگشت">
              <ArrowRight size={20} aria-hidden />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-center text-sm font-bold text-white/90">{gym.name}</h1>
          <button type="button" onClick={() => setShareOpen(true)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white" aria-label="اشتراک‌گذاری">
            <Share2 size={18} aria-hidden />
          </button>
        </div>
      </header>

      <main className={`relative z-10 home-shell home-pad ${embedded ? "pb-6" : "pb-[calc(6.75rem+env(safe-area-inset-bottom))]"} md:pb-12`}>
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 sm:gap-6 lg:max-w-4xl">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)]">
            <div
              className="relative aspect-[16/10] sm:aspect-[2/1] bg-white/[0.03]"
              onTouchStart={(e) => { touchStartX.current = e.changedTouches[0]?.clientX ?? null; }}
              onTouchEnd={(e) => {
                if (touchStartX.current == null || slides.length < 2) return;
                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(dx) < 40) return;
                if (dx > 0) prevSlide(); else nextSlide();
              }}
            >
              {slides.length > 0 ? (
                <button type="button" onClick={() => setViewerOpen(true)} className="no-tap-min absolute inset-0 h-full w-full" aria-label="نمایش بزرگ تصویر">
                  <img src={slides[slideIndex]} alt="" className="h-full w-full object-cover" />
                </button>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#1a1410] to-[var(--fx-surface)] flex items-center justify-center">
                  <Building2 className="h-12 w-12 text-white/20" aria-hidden />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--fx-canvas)] via-[var(--fx-canvas)]/35 to-transparent" />
              <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2">
                {gym.is_popular ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10.5px] font-bold text-black">
                    <Star size={11} className="fill-current" aria-hidden /> محبوب
                  </span>
                ) : <span />}
                <div className="flex items-center gap-1.5">
                  {slides.length > 1 && (
                    <span className="rounded-full bg-black/55 px-2 py-1 text-[10.5px] font-semibold text-white/85">
                      {toPersianDigits(slideIndex + 1)} / {toPersianDigits(slides.length)}
                    </span>
                  )}
                  {rating && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fx-warn)]">
                      <Star size={12} className="fill-[var(--fx-brand-light)] text-[var(--fx-warn)]" aria-hidden />
                      {toPersianDigits(rating)}
                    </span>
                  )}
                </div>
              </div>
              {slides.length > 1 && (
                <>
                  <button type="button" onClick={prevSlide} className="absolute start-2 top-1/2 -translate-y-1/2 inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-black/45 text-white" aria-label="قبلی">
                    <ChevronRight size={18} aria-hidden />
                  </button>
                  <button type="button" onClick={nextSlide} className="absolute end-2 top-1/2 -translate-y-1/2 inline-flex min-h-10 min-w-10 items-center justify-center rounded-full bg-black/45 text-white" aria-label="بعدی">
                    <ChevronLeft size={18} aria-hidden />
                  </button>
                </>
              )}
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 space-y-1.5">
                <h2 className="text-[clamp(1.15rem,4vw,1.5rem)] font-extrabold text-white leading-tight">{gym.name}</h2>
                {gym.address && (
                  <p className="flex items-start justify-end gap-1.5 text-[13px] text-white/65">
                    <span className="line-clamp-2 min-w-0">{gym.address}</span>
                    <MapPin size={14} className="shrink-0 mt-0.5 text-primary" aria-hidden />
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className={`grid gap-2.5 ${embedded ? "grid-cols-1" : "grid-cols-2"}`}>
            <button type="button" onClick={openNavigation} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-black">
              <Navigation size={16} aria-hidden /> مسیریابی
            </button>
            <button type="button" onClick={openMap} hidden={embedded} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-primary/35 bg-primary/10 text-sm font-semibold text-primary hover:bg-primary/15">
              <MapPin size={16} aria-hidden /> مشاهده روی نقشه
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-semibold ${
              gymGender === "women" ? "border-[var(--fx-accent-line)] bg-[var(--fx-accent-soft)] text-[var(--fx-brand-light)]"
              : gymGender === "men" ? "border-[var(--fx-border-default)] bg-[var(--fx-surface-raised)] text-[var(--fx-text-tertiary)]"
              : "border-white/10 bg-white/[0.04] text-white/75"
            }`}>
              <Users size={13} aria-hidden /> {genderLabelFa(gymGender)}
            </span>
            {gym.working_hours && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10.5px] text-white/70">
                <Clock size={13} className="text-primary/90" aria-hidden /> {gym.working_hours}
              </span>
            )}
            {phoneDisplay && phoneHref && (
              <a href={phoneHref} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10.5px] text-white/70" dir="rtl">
                <Phone size={13} className="text-primary/90" aria-hidden />
                <span className="tabular-nums tracking-wide">{phoneDisplay}</span>
              </a>
            )}
          </div>

          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <SectionTitle><span className="inline-flex items-center gap-1.5"><Dumbbell size={15} className="text-primary" aria-hidden /> رشته‌ها</span></SectionTitle>
              {accessLoading && <span className="text-[10.5px] text-white/60">بررسی دسترسی…</span>}
            </div>
            {sportsList.length === 0 ? (
              <p className="text-sm text-white/60">رشته‌ای ثبت نشده است.</p>
            ) : (
              <ul className="space-y-2">
                {sportsList.map((sport) => {
                  const allowed = hasSportAccess(sport.id);
                  const isOpen = sportOpen && selectedSport?.id === sport.id;
                  return (
                    <li key={sport.id} className={`overflow-hidden rounded-2xl border transition-colors ${isOpen ? "border-primary/40 bg-primary/[0.05]" : "border-[var(--fx-border)] bg-white/[0.03]"}`}>
                      <button type="button" aria-expanded={isOpen} aria-controls={`sport-panel-${sport.id}`}
                        onClick={() => (isOpen ? setSportOpen(false) : void openSport(sport))}
                        className="flex min-h-14 w-full items-center gap-3 px-3.5 text-right">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${allowed ? "bg-primary/15 text-primary" : "bg-white/[0.06] text-white/60"}`}>
                          {allowed ? <Check size={16} aria-hidden /> : <Lock size={15} aria-hidden />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-white">{sport.name}</span>
                          <span className="block text-[10.5px] text-white/55">{allowed ? "در اشتراک شما فعال است" : "برنامه، مربی و شرایط دسترسی"}</span>
                        </span>
                        <ChevronDown size={18} className={`shrink-0 text-white/60 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden />
                      </button>
                      {isOpen ? <div id={`sport-panel-${sport.id}`} className="border-t border-white/[0.07] p-3.5">{sportPanel}</div> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {gym.facilities && gym.facilities.length > 0 && (
            <Card>
              <div className="mb-3"><SectionTitle>امکانات</SectionTitle></div>
              <div className="flex flex-wrap gap-2">
                {gym.facilities.map((f) => (
                  <span key={f.id} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10.5px] font-medium text-white/75">{f.title}</span>
                ))}
              </div>
            </Card>
          )}

          {coachesList.length > 0 && (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <SectionTitle><span className="inline-flex items-center gap-1.5"><Users size={15} className="text-primary" aria-hidden /> مربیان</span></SectionTitle>
                <span className="text-[10.5px] text-white/60">{toPersianDigits(coachesList.length)} نفر</span>
              </div>
              <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
                {coachesList.map((coach) => (
                  <button key={coach.id} type="button" onClick={() => { setSelectedCoach(coach); setCoachOpen(true); }}
                    className="shrink-0 w-[7.5rem] rounded-xl border border-[var(--fx-border)] bg-white/[0.03] p-3 text-center hover:border-primary/35">
                    <div className="mx-auto mb-2 h-14 w-14 overflow-hidden rounded-full border border-white/10 bg-white/[0.05]">
                      {coach.image ? <img src={coach.image} alt="" className="h-full w-full object-cover" loading="lazy" /> : (
                        <div className="flex h-full w-full items-center justify-center"><Users size={20} className="text-white/25" aria-hidden /></div>
                      )}
                    </div>
                    <p className="text-xs font-bold text-white line-clamp-1">{coach.name}</p>
                    {coach.specialty && <p className="mt-0.5 text-[10.5px] text-white/60 line-clamp-1">{coach.specialty}</p>}
                  </button>
                ))}
              </div>
            </Card>
          )}

          
          {gym.description && (
            <Card>
              <div className="mb-2"><SectionTitle>درباره</SectionTitle></div>
              <RichText text={gym.description} />
            </Card>
          )}

          {gym.rules && (
            <Card>
              <div className="mb-2"><SectionTitle>قوانین و مقررات</SectionTitle></div>
              <p className="text-sm text-white/65 leading-relaxed whitespace-pre-wrap">{gym.rules}</p>
            </Card>
          )}

          {Array.isArray(gym.videos) && gym.videos.length > 0 && (
            <Card>
              <div className="mb-3"><SectionTitle>ویدیوها</SectionTitle></div>
              <div className="flex flex-col gap-3">
                {gym.videos.map((vid: unknown, idx: number) => {
                  const v = vid as Record<string, unknown> | string;
                  const raw = typeof v === "string" ? v : String((v as any).video_url || (v as any).url || "");
                  const src = resolveMedia(raw) || raw;
                  const yt = src ? getYoutubeEmbed(src) : null;
                  const title = typeof v === "object" && v && typeof (v as any).title === "string" ? (v as any).title : undefined;
                  return (
                    <div key={idx} className="overflow-hidden rounded-xl border border-white/10 bg-black/40">
                      {title && <p className="px-3 pt-2 text-xs font-bold text-white/80 flex items-center gap-1.5"><Play size={12} className="text-primary" aria-hidden />{title}</p>}
                      {yt ? (
                        <div className="relative aspect-video w-full">
                          <iframe title={title || "ویدیو"} src={yt} className="absolute inset-0 h-full w-full" allowFullScreen />
                        </div>
                      ) : src ? (
                        <video controls playsInline className="w-full max-h-64 bg-black" preload="metadata" src={src} />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          <Card>
            <div className="mb-3"><SectionTitle>نظرات</SectionTitle></div>
            <div className="mb-3 space-y-2">
              <div className="flex items-center justify-end gap-1">
                {[1,2,3,4,5].map((n) => (
                  <button key={n} type="button" onClick={() => setCommentRating(n)} className="p-1" aria-label={`${n} ستاره`}>
                    <Star size={18} className={commentRating >= n ? "fill-[var(--fx-brand-light)] text-[var(--fx-warn)]" : "text-white/25"} aria-hidden />
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") void handleAddComment(); }}
                  placeholder="نظر خود را بنویسید…"
                  className="field min-h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white placeholder:text-white/60" />
                <button type="button" onClick={() => void handleAddComment()} disabled={!newComment.trim() || commentSubmitting}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-primary text-black disabled:opacity-40" aria-label="ارسال">
                  <Send size={16} aria-hidden />
                </button>
              </div>
            </div>
            {comments.length === 0 ? (
              <p className="text-sm text-white/60 py-2">هنوز نظری ثبت نشده است.</p>
            ) : (
              <ul className="space-y-3">
                {comments.map((c) => (
                  <li key={c.id} className="rounded-xl border border-[var(--fx-border)] bg-white/[0.03] p-3 text-right">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-white/90">{c.user_name}</span>
                      {typeof c.rating === "number" && (
                        <span className="inline-flex items-center gap-0.5 text-[10.5px] text-[var(--fx-warn)]">
                          <Star size={10} className="fill-[var(--fx-brand-light)] text-[var(--fx-warn)]" aria-hidden />
                          {toPersianDigits(c.rating)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-white/65 leading-relaxed">{c.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {hasSocial && (
            <Card className="!p-3.5">
              <div className="mb-2.5"><SectionTitle>شبکه‌های اجتماعی</SectionTitle></div>
              <div className="flex flex-wrap justify-end gap-2">
                {gym.instagram && (
                  <a href={gym.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-[10.5px] font-semibold text-white/75">
                    <Instagram size={14} className="text-primary" aria-hidden /> اینستاگرام
                  </a>
                )}
                {gym.telegram && (
                  <a href={gym.telegram} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-[10.5px] font-semibold text-white/75">
                    <Send size={14} className="text-primary" aria-hidden /> تلگرام
                  </a>
                )}
                {gym.whatsapp && (
                  <a href={`https://wa.me/${String(gym.whatsapp).replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-[10.5px] font-semibold text-white/75">
                    <MessageCircle size={14} className="text-primary" aria-hidden /> واتساپ
                  </a>
                )}
                {gym.website && (
                  <a href={gym.website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 text-[10.5px] font-semibold text-white/75">
                    <Globe size={14} className="text-primary" aria-hidden /> وب‌سایت
                  </a>
                )}
              </div>
            </Card>
          )}
        </div>
      </main>


      <BottomSheet open={coachOpen} onClose={() => setCoachOpen(false)} title="پروفایل مربی" z={70}>
        {selectedCoach && (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-primary/40 bg-white/[0.05]">
              {selectedCoach.image ? <img src={selectedCoach.image} alt="" className="h-full w-full object-cover" /> : (
                <div className="flex h-full w-full items-center justify-center"><Users size={36} className="text-white/25" aria-hidden /></div>
              )}
            </div>
            <p className="text-lg font-extrabold text-white">{selectedCoach.name}</p>
            {selectedCoach.specialty && <p className="text-sm text-primary/90 font-semibold">{selectedCoach.specialty}</p>}
            {selectedCoach.bio ? (
              <p className="mt-2 text-sm text-white/65 leading-relaxed text-right w-full whitespace-pre-wrap">{selectedCoach.bio}</p>
            ) : (
              <p className="text-xs text-white/60">بیوگرافی ثبت نشده است.</p>
            )}
          </div>
        )}
      </BottomSheet>

      <BottomSheet open={shareOpen} onClose={() => setShareOpen(false)} title="اشتراک‌گذاری">
        <p className="text-center text-xs text-white/60 mb-4">می‌خواهید در کدام برنامه منتشر کنید؟</p>
        <div className="grid grid-cols-4 gap-3">
          {[
            { id: "tg", label: "تلگرام", href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(gym.name)}`, icon: <Send size={22} aria-hidden />, color: "bg-[#229ED9]/15 text-[#5AC8FA]" },
            { id: "wa", label: "واتساپ", href: `https://wa.me/?text=${encodeURIComponent(gym.name + " " + shareUrl)}`, icon: <MessageCircle size={22} aria-hidden />, color: "bg-[var(--fx-brand)]/15 text-[var(--fx-brand-light)]" },
            { id: "x", label: "ایکس", href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(gym.name)}`, icon: <Share2 size={22} aria-hidden />, color: "bg-white/10 text-white" },
          ].map((it) => (
            <a key={it.id} href={it.href} target="_blank" rel="noopener noreferrer" onClick={() => setShareOpen(false)}
              className="flex flex-col items-center gap-1.5">
              <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${it.color}`}>{it.icon}</span>
              <span className="text-[10.5px] font-medium text-white/80">{it.label}</span>
            </a>
          ))}
          <button type="button" onClick={async () => {
            try {
              await navigator.clipboard.writeText(shareUrl);
              setToast({ message: "لینک کپی شد", type: "success" });
              setShareOpen(false);
            } catch {
              setToast({ message: "کپی لینک ممکن نشد", type: "error" });
            }
          }} className="flex flex-col items-center gap-1.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Copy size={22} aria-hidden /></span>
            <span className="text-[10.5px] font-medium text-white/80">کپی لینک</span>
          </button>
          {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
            <button type="button" onClick={async () => {
              try { await navigator.share({ title: gym.name, url: shareUrl }); setShareOpen(false); } catch { /* cancel */ }
            }} className="flex flex-col items-center gap-1.5">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white"><Link2 size={22} aria-hidden /></span>
              <span className="text-[10.5px] font-medium text-white/80">سایر</span>
            </button>
          )}
        </div>
      </BottomSheet>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <BottomSheet open={navOpen} onClose={() => setNavOpen(false)} title="مسیریابی با کدام برنامه؟">
        <div className="grid grid-cols-1 gap-2.5">
          <button type="button" onClick={() => goNavigate("neshan")} className="btn btn-primary min-h-12 text-sm font-bold">نشان</button>
          <button type="button" onClick={() => goNavigate("google")} className="min-h-12 rounded-xl border border-white/15 bg-white/[0.06] text-sm font-semibold text-white">Google Maps</button>
        </div>
      </BottomSheet>

      {viewerOpen && slides.length > 0 ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label="تصاویر باشگاه"
          onTouchStart={(e) => { touchStartX.current = e.changedTouches[0]?.clientX ?? null; }}
          onTouchEnd={(e) => {
            if (touchStartX.current == null) return;
            const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) < 40) return;
            if (dx > 0) prevSlide(); else nextSlide();
          }}>
          <img src={slides[slideIndex]} alt="" className="max-h-full max-w-full object-contain" />
          <button type="button" onClick={() => setViewerOpen(false)} className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white" aria-label="بستن"><X size={20} aria-hidden /></button>
          {slides.length > 1 ? (
            <>
              <button type="button" onClick={prevSlide} className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white" aria-label="تصویر قبلی"><ChevronRight size={20} aria-hidden /></button>
              <button type="button" onClick={nextSlide} className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white" aria-label="تصویر بعدی"><ChevronLeft size={20} aria-hidden /></button>
              <span className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">{toPersianDigits(slideIndex + 1)} / {toPersianDigits(slides.length)}</span>
            </>
          ) : null}
        </div>
      ) : null}

      {!embedded ? <BottomNavigation /> : null}
    </div>
  );
}
