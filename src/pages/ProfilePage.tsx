/**
 * User profile — view & edit
 * Route: /profile
 * API: GET/PUT /accounts/profile/ (FormData for avatar)
 */

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useProfile } from "../context/ProfileContext";
import { JalaliDateSelect } from "../components/JalaliDateSelect";
import DateObject from "react-date-object";
import {
  User,
  Camera,
  LogOut,
  CreditCard,
  History,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Calendar,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BottomNavigation } from "../components/BottomNavigation";
import { Header } from "../components/Header";
import { SubmitButton } from "../components/SubmitButton";
import api from "../services/api";

type ProfileForm = {
  username: string;
  full_name: string;
  gender: string;
  birth_date: string;
};

const GENDER_OPTIONS = [
  { value: "", label: "انتخاب کنید" },
  { value: "male", label: "مرد" },
  { value: "female", label: "زن" },
  { value: "other", label: "سایر" },
];

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function ProfilePage() {
  const navigate = useNavigate();
  const { token, setDisplayNameState, logout, displayName } = useAuth();
  const { refresh: refreshProfile } = useProfile();
  const { register, handleSubmit, reset, setValue, watch } = useForm<ProfileForm>({
    defaultValues: {
      username: "",
      full_name: "",
      gender: "",
      birth_date: "",
    },
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"success" | "error" | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [birthIso, setBirthIso] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  const fullNameWatch = watch("full_name");

  useEffect(() => {
    document.title = "FITOPIA | پروفایل";
  }, []);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setFetching(true);
      setServerMessage(null);
      try {
        if (!token) {
          setFetching(false);
          return;
        }

        const json = await api.get<{
          username?: string;
          full_name?: string;
          gender?: string;
          birth_date?: string;
          avatar?: string;
        }>("/accounts/profile/");

        if (!mounted) return;

        reset({
          username: json.username ?? "",
          full_name: json.full_name ?? "",
          gender: json.gender ?? "",
          birth_date: json.birth_date ?? "",
        });

        if (json.avatar) setAvatarPreview(json.avatar);

        if (json.birth_date) {
          // API value is Gregorian ISO; the picker shows Jalali → convert (never reinterpret the string as Jalali)
          setBirthIso(json.birth_date);
          setValue("birth_date", json.birth_date);
        }
      } catch (err: unknown) {
        // api.ts throws {status, message, data} (not Error instances)
        const msg = (err as { message?: string })?.message || "خطا در ارتباط با سرور";
        setServerMessage(msg);
        setMessageType("error");
      } finally {
        if (mounted) setFetching(false);
      }
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [token, reset, setValue]);

  /** Private avatar URLs are signed and expire (backend PRIVATE_MEDIA_URL_TTL, default 1h): re-fetch once for a fresh URL. */
  const avatarRetried = useRef(false);
  const refreshAvatarUrl = async () => {
    if (avatarRetried.current || avatarFile) return;
    avatarRetried.current = true;
    try {
      const json = await api.get<{ avatar?: string }>("/accounts/profile/");
      if (json.avatar) setAvatarPreview(json.avatar);
    } catch {
      /* keep the placeholder */
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    if (f && f.size > MAX_AVATAR_BYTES) {
      // Backend rejects avatars over 2 MB
      setServerMessage("حجم تصویر پروفایل باید حداکثر ۲ مگابایت باشد.");
      setMessageType("error");
      e.target.value = "";
      return;
    }
    setAvatarFile(f);
    if (f) {
      const url = URL.createObjectURL(f);
      setAvatarPreview(url);
    }
  };

  const onSubmit = async (data: ProfileForm) => {
    setLoading(true);
    setServerMessage(null);
    setMessageType(null);

    try {
      const form = new FormData();
      form.append("username", data.username);
      form.append("full_name", data.full_name);
      form.append("gender", data.gender);
      form.append("birth_date", data.birth_date);
      if (avatarFile) form.append("avatar", avatarFile);

      const response = await api.authFetch("/accounts/profile/", { method: "PUT", body: form });

      if (response.ok) {
        const updated = await response.json();
        setServerMessage("پروفایل با موفقیت بروزرسانی شد.");
        setMessageType("success");

        if (updated.full_name) setDisplayNameState(updated.full_name);
        void refreshProfile();
        if (updated.avatar) setAvatarPreview(updated.avatar);
        setAvatarFile(null);

        reset({
          username: updated.username ?? data.username,
          full_name: updated.full_name ?? data.full_name,
          gender: updated.gender ?? data.gender,
          birth_date: updated.birth_date ?? data.birth_date,
        });
      } else {
        const errJson = await response.json().catch(() => ({}));
        setServerMessage(
          (errJson as { detail?: string }).detail || "خطا در بروزرسانی پروفایل",
        );
        setMessageType("error");
      }
    } catch (err) {
      setServerMessage((err as { message?: string })?.message || "خطا در ارتباط با سرور هنگام بروزرسانی");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/welcome", { replace: true });
    } catch {
      navigate("/welcome", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = (fullNameWatch || displayName || "ک")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />

      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4 sm:gap-5">
          <section className="pt-1 space-y-1">
            <h1 className="fx-page-title font-extrabold tracking-tight">
              پروفایل
            </h1>
            <p className="text-xs text-white/60 sm:text-sm">اطلاعات حساب و تنظیمات شخصی</p>
          </section>

          {fetching ? (
            <div className="space-y-4" aria-busy="true" aria-label="در حال بارگذاری">
              <div className="flex justify-center">
                <div className="skeleton h-24 w-24 rounded-full" />
              </div>
              <div className="skeleton h-12 w-full rounded-xl" />
              <div className="skeleton h-12 w-full rounded-xl" />
            </div>
          ) : (
            <>
              <section className="flex flex-col items-center gap-3">
                <div className="relative">
                  <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-primary/35 bg-[var(--fx-surface-2)]">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="" onError={() => void refreshAvatarUrl()} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-[var(--fx-surface)]">
                        <span className="text-2xl font-black text-primary">{initials}</span>
                      </div>
                    )}
                  </div>
                  <label
                    htmlFor="avatar-input"
                    className="absolute bottom-0 left-0 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[var(--fx-surface-3)] text-primary"
                    aria-label="تغییر تصویر پروفایل"
                  >
                    <Camera size={16} aria-hidden />
                    <input id="avatar-input" type="file" accept="image/*" className="sr-only" onChange={onFileChange} />
                  </label>
                </div>
                <p className="text-sm font-bold text-white">
                  {fullNameWatch || displayName || "کاربر فیتوپیا"}
                </p>
              </section>

              {serverMessage ? (
                <div
                  role="alert"
                  className={`flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm ${
                    messageType === "success"
                      ? "border-[var(--fx-brand)]/35 bg-[var(--fx-brand)]/10 text-[var(--fx-brand-light)]"
                      : "border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] text-[var(--fx-danger)]"
                  }`}
                >
                  {messageType === "success" ? (
                    <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden />
                  ) : (
                    <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
                  )}
                  <p className="leading-relaxed">{serverMessage}</p>
                </div>
              ) : null}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-4 sm:p-5" noValidate>
                <div className="field">
                  <label htmlFor="username" className="field-label">نام کاربری</label>
                  <div className="field-control">
                    <User size={18} className="text-white/60 shrink-0" aria-hidden />
                    <input id="username" type="text" dir="ltr" placeholder="example_username" aria-describedby="username-hint" className="flex-1 bg-transparent outline-none text-white min-w-0 text-left" {...register("username")} />
                  </div>
                  <p id="username-hint" className="ui-meta">اختیاری؛ می‌توانید با آن هم وارد شوید.</p>
                </div>
                <div className="field">
                  <label htmlFor="full_name" className="field-label">نام کامل</label>
                  <div className="field-control">
                    <User size={18} className="text-white/60 shrink-0" aria-hidden />
                    <input id="full_name" type="text" className="flex-1 bg-transparent outline-none text-white min-w-0" {...register("full_name")} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="gender" className="field-label">جنسیت</label>
                  <div className="field-control">
                    <select id="gender" className="flex-1 bg-transparent outline-none text-white min-w-0 appearance-none" {...register("gender")}>
                      {GENDER_OPTIONS.map((o) => (
                        <option key={o.value || "empty"} value={o.value} className="bg-[var(--fx-surface-2)]">{o.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label id="birth_date-label" htmlFor="birth_date" className="field-label">تاریخ تولد (شمسی)</label>
                  <JalaliDateSelect id="birth_date" value={birthIso} onChange={(iso) => { setBirthIso(iso); setValue("birth_date", iso, { shouldDirty: true }); }} />
                  <input type="hidden" {...register("birth_date")} />
                </div>
                <SubmitButton loading={loading} label="save" className="mt-2">ذخیره تغییرات</SubmitButton>
              </form>

              <section className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => navigate("/subscriptions")} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">
                  <CreditCard size={16} className="text-primary" aria-hidden /> اشتراک‌ها
                </button>
                <button type="button" onClick={() => navigate("/subscriptions/history")} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">
                  <History size={16} className="text-primary" aria-hidden /> تاریخچه
                </button>
              </section>

              <section className="grid grid-cols-2 gap-2.5" aria-label="مربی و برنامه">
                <button type="button" onClick={() => navigate("/my-coach")} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 text-sm font-bold text-primary">
                  مربی من
                </button>
                <button type="button" onClick={() => navigate("/my-programs")} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 text-sm font-bold text-primary">
                  برنامه‌های من
                </button>
                <button type="button" onClick={() => navigate("/coaches")} className="col-span-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">
                  پیدا کردن مربی و درخواست برنامه
                </button>
              </section>

              <section className="grid grid-cols-2 gap-2.5" aria-label="پشتیبانی و اطلاعات">
                <button type="button" onClick={() => navigate("/support")} className="col-span-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/10 text-sm font-bold text-primary">
                  ارسال تیکت به پشتیبانی
                </button>
                <button type="button" onClick={() => navigate("/about")} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">درباره ما</button>
                <button type="button" onClick={() => navigate("/contact")} className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">تماس با ما</button>
                <button type="button" onClick={() => navigate("/terms")} className="col-span-2 inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">قوانین و مقررات فیتوپیا</button>
              </section>

              <button type="button" onClick={() => navigate("/onboarding")} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] text-sm font-semibold text-white/85">
                معرفی فیتوپیا
              </button>

              <button type="button" onClick={handleLogout} disabled={loggingOut} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] text-sm font-bold text-[var(--fx-danger)] disabled:opacity-60">
                {loggingOut ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <LogOut size={18} aria-hidden />}
                خروج از حساب
              </button>
            </>
          )}
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
}
