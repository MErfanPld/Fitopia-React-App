/**
 * Profile completion — Routes: /register/profile (after the OTP step) and /complete-profile (signed-in user
 * whose mandatory profile data is missing).
 *
 * Draft mode  : POST /accounts/register/ {phone, otp, full_name, gender[, username, password]} (the OTP is
 *               verified there) → sign in → PATCH /accounts/profile/ multipart {birth_date, avatar}.
 * Signed-in   : PATCH /accounts/profile/ only.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import type DateObject from "react-date-object";
import { AlertCircle, ArrowRight, Calendar, Camera, Loader2, Trash2, User } from "lucide-react";
import { AuthLayout } from "../components/AuthLayout";
import { ShaderBackground } from "../components/ShaderBackground";
import { useAuth } from "../context/AuthContext";
import { useProfile } from "../context/ProfileContext";
import { authApi, AuthApiError, describeAuthError } from "../services/authApi";
import { fieldErrors, profileService } from "../services/profileService";
import { isoToPicker, pickerToIso } from "../utils/birthDate";
import { isOnboardingDone } from "../utils/onboarding";
import { clearRegistrationDraft, getRegistrationDraft, isDraftExpired } from "../utils/registrationDraft";
import { consumeReturnTo } from "../utils/returnTo";
import { normalizeFullName, validateAvatarFile, validateBirthDateIso, validateFullName } from "../utils/profileValidation";

type Gender = "male" | "female" | "";

export function CompleteProfilePage() {
  const navigate = useNavigate();
  const { isAuthenticated, login, setDisplayNameState } = useAuth();
  const { profile, refresh: refreshProfile } = useProfile();
  const draft = useMemo(() => getRegistrationDraft(), []);
  const mode: "draft" | "signedin" | "none" = draft ? "draft" : isAuthenticated ? "signedin" : "none";

  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<Gender>("");
  const [birth, setBirth] = useState<DateObject | null>(null);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [registered, setRegistered] = useState(false); // account exists; only the optional extras may be retried
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.title = "FITOPIA | تکمیل پروفایل";
  }, []);

  useEffect(() => {
    if (!avatar) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  // signed-in users: prefill what the server already has (once)
  const prefilled = useRef(false);
  useEffect(() => {
    if (mode !== "signedin" || !profile || prefilled.current) return;
    prefilled.current = true;
    if (profile.full_name) setFullName(profile.full_name);
    if (profile.gender === "male" || profile.gender === "female") setGender(profile.gender);
    if (profile.birth_date) setBirth(isoToPicker(profile.birth_date));
  }, [mode, profile]);

  if (mode === "none") return <Navigate to="/register" replace />;
  if (mode === "draft" && isAuthenticated && !registered) return <Navigate to="/home" replace />;

  const finish = () => {
    clearRegistrationDraft();
    navigate(isOnboardingDone() ? (consumeReturnTo() ?? "/gym-map") : "/onboarding", { replace: true });
  };

  const onPickFile = (f: File | null) => {
    if (!f) return;
    const err = validateAvatarFile(f);
    setErrors((e) => ({ ...e, avatar: err ?? "" }));
    if (!err) setAvatar(f);
    if (fileRef.current) fileRef.current.value = "";
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    const n = validateFullName(fullName);
    if (n) next.full_name = n;
    if (gender !== "male" && gender !== "female") next.gender = "انتخاب جنسیت الزامی است.";
    const iso = pickerToIso(birth);
    const b = iso ? validateBirthDateIso(iso) : "تاریخ تولد الزامی است.";
    if (b) next.birth_date = b;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveExtras = async (): Promise<boolean> => {
    const iso = pickerToIso(birth);
    if (!avatar && mode !== "signedin") return true;
    setProgress(avatar ? 0 : null);
    try {
      const updated = await profileService.update(
        { full_name: normalizeFullName(fullName), gender: gender as "male" | "female", birth_date: iso || undefined, avatar },
        (p) => setProgress(p),
      );
      if (updated.full_name) {
        setDisplayNameState(updated.full_name);
      }
      await refreshProfile();
      return true;
    } catch (e) {
      const data = (e as { response?: { data?: unknown; status?: number } }).response?.data;
      const f = fieldErrors(data);
      setErrors((x) => ({ ...x, ...(f.avatar ? { avatar: f.avatar } : {}), ...(f.birth_date ? { birth_date: f.birth_date } : {}), ...(f.full_name ? { full_name: f.full_name } : {}) }));
      setApiError(
        registered || mode === "draft"
          ? "حساب شما ساخته شد، اما ذخیره‌ی تصویر انجام نشد. دوباره تلاش کنید یا بعداً از پروفایل تکمیل کنید."
          : f.avatar || f.birth_date || f.full_name || "ذخیره‌ی پروفایل انجام نشد.",
      );
      return false;
    } finally {
      setProgress(null);
    }
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    setApiError(null);
    if (!registered && !validate()) return;
    if (registered && !validate()) return;
    setBusy(true);
    try {
      if (mode === "draft" && !registered) {
        if (!draft || isDraftExpired(draft)) {
          setApiError("کد تأیید منقضی شده است. دوباره کد دریافت کنید.");
          return;
        }
        let res;
        try {
          res = await authApi.register({
            phone_number: draft.phone,
            otp_code: draft.otp,
            gender: gender as "male" | "female",
            full_name: normalizeFullName(fullName),
            birth_date: pickerToIso(birth),
            ...(draft.username ? { username: draft.username } : {}),
            ...(draft.password ? { password: draft.password } : {}),
          });
        } catch (e) {
          if (e instanceof AuthApiError && e.status === 400) {
            const f = e.fields;
            setErrors({ ...(f.full_name ? { full_name: f.full_name } : {}), ...(f.gender ? { gender: f.gender } : {}) });
            if (f.otp_code) {
              setApiError("کد تأیید نامعتبر یا منقضی است. دوباره کد دریافت کنید.");
              return;
            }
            if (f.username || f.password) {
              setApiError(`${f.username ?? f.password} — به مرحله‌ی قبل برگردید و اصلاح کنید.`);
              return;
            }
          }
          setApiError(describeAuthError(e, "ثبت‌نام انجام نشد."));
          return;
        }
        const access = res.tokens?.access;
        const refresh = res.tokens?.refresh;
        if (!access || !refresh) {
          clearRegistrationDraft();
          navigate("/login", { replace: true });
          return;
        }
        const u = res.user as { full_name?: string; username?: string } | undefined;
        login(access, refresh, res.user ?? null, u?.full_name || normalizeFullName(fullName), true);
        setRegistered(true);
        clearRegistrationDraft(); // OTP is single-use; never keep it after the account exists
        if (!avatar) {
          void refreshProfile();
          finish();
          return;
        }
      }
      if (await saveExtras()) finish();
    } finally {
      setBusy(false);
    }
  };

  const expired = mode === "draft" && !registered && draft ? isDraftExpired(draft) : false;

  return (
    <>
      <ShaderBackground />
      {mode === "draft" && !registered ? (
        <button type="button" onClick={() => navigate("/register")} aria-label="بازگشت به مرحلهٔ قبل"
          className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-20 inline-flex h-11 items-center gap-1.5 rounded-2xl border border-white/10 bg-black/40 px-3 text-sm font-semibold text-white backdrop-blur">
          <ArrowRight size={18} aria-hidden /> بازگشت
        </button>
      ) : null}
      <AuthLayout title="تکمیل پروفایل" subtitle="چند اطلاعات ساده تا شروع کنی.">
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-4" id="complete-profile-form">
          {apiError && (
            <div role="alert" className="flex gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-sm leading-relaxed text-red-300">
              <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
              <span>{apiError}</span>
            </div>
          )}
          {expired && (
            <button type="button" onClick={() => navigate("/register", { replace: true })} className="btn btn-primary min-h-12 text-sm">
              دریافت کد جدید
            </button>
          )}

          <div className="flex flex-col items-center gap-2">
            <div className="relative h-24 w-24 overflow-hidden rounded-full border border-white/15 bg-white/[0.05]">
              {preview ? <img src={preview} alt="پیش‌نمایش تصویر پروفایل" className="h-full w-full object-cover" /> : (
                <div className="flex h-full w-full items-center justify-center"><User size={34} className="text-white/30" aria-hidden /></div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="avatar-input" className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 text-xs font-semibold text-white/85">
                <Camera size={15} aria-hidden /> {avatar ? "تغییر تصویر" : "انتخاب تصویر (اختیاری)"}
              </label>
              <input ref={fileRef} id="avatar-input" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPickFile(e.target.files?.[0] ?? null)} />
              {avatar ? (
                <button type="button" onClick={() => setAvatar(null)} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 text-red-300" aria-label="حذف تصویر">
                  <Trash2 size={16} aria-hidden />
                </button>
              ) : null}
            </div>
            {progress != null ? (
              <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="پیشرفت آپلود تصویر">
                <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>
            ) : null}
            {errors.avatar ? <p className="text-[11px] text-red-400" role="alert">{errors.avatar}</p> : (
              <p className="text-[11px] text-white/60">JPG، PNG یا WebP — حداکثر ۲ مگابایت</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="full_name" className="field-label">نام و نام خانوادگی <span className="text-primary" aria-hidden>*</span></label>
            <div className={`field-control ${errors.full_name ? "!border-red-400/50" : ""}`}>
              <User size={18} className="shrink-0 text-on-surface-variant/50" aria-hidden />
              <input id="full_name" type="text" autoComplete="name" required aria-required="true" aria-invalid={!!errors.full_name} placeholder="مثلاً علی رضایی" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            {errors.full_name ? <span className="field-error" role="alert">{errors.full_name}</span> : null}
          </div>

          <div className="flex flex-col gap-1.5" id="gender-field">
            <span className="text-xs font-semibold text-on-surface-variant">جنسیت <span className="text-primary" aria-hidden>*</span></span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="جنسیت">
              {([["male", "آقا"], ["female", "خانم"]] as const).map(([v, label]) => (
                <label key={v} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors ${gender === v ? "border-primary bg-primary/15 text-primary" : "border-white/10 bg-white/[0.04] text-white/80 hover:border-white/20"}`}>
                  <input type="radio" name="gender" value={v} checked={gender === v} onChange={() => setGender(v)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
            {errors.gender ? <p className="text-[11px] text-red-400" role="alert">{errors.gender}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="birth_date" className="field-label">تاریخ تولد <span className="text-primary" aria-hidden>*</span></label>
            <div className={`field-control !py-0 ${errors.birth_date ? "!border-red-400/50" : ""}`}>
              <Calendar size={18} className="shrink-0 text-white/60" aria-hidden />
              <DatePicker
                id="birth_date"
                value={birth}
                onChange={(d: DateObject | DateObject[] | null) => setBirth((Array.isArray(d) ? d[0] : d) ?? null)}
                calendar={persian}
                locale={persian_fa}
                maxDate={new Date()}
                calendarPosition="bottom-right"
                inputClass="flex-1 w-full bg-transparent border-0 outline-none text-white text-sm py-3 min-w-0"
                containerClassName="w-full flex-1"
                placeholder="انتخاب تاریخ"
              />
            </div>
            {errors.birth_date ? <span className="field-error" role="alert">{errors.birth_date}</span> : null}
          </div>

          <button type="submit" disabled={busy || expired} className="btn btn-primary inline-flex min-h-12 items-center justify-center gap-2 text-sm font-bold disabled:opacity-50">
            {busy ? (<><Loader2 size={18} className="animate-spin" aria-hidden /> در حال ذخیره…</>) : registered ? "تلاش مجدد برای ذخیره" : "تکمیل ثبت‌نام"}
          </button>
          {registered ? (
            <button type="button" onClick={finish} className="min-h-11 text-xs font-semibold text-white/70 underline underline-offset-4">
              رد کردن و ادامه
            </button>
          ) : null}
        </form>
      </AuthLayout>
    </>
  );
}
