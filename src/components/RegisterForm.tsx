/**
 * Registration — two steps:
 *  1) phone → POST /accounts/otp/send/ {phone_number, purpose:"register"}
 *  2) 5-digit code + profile → POST /accounts/register/ → { tokens, user } (201)
 * Password is optional (≥ 8 chars). Without a password the user signs in with an SMS code.
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { FormInput } from "./FormInput";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { OtpVerifyPanel } from "./auth/OtpVerifyPanel";
import { Smartphone, User, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useOtpTimers } from "../hooks/useOtpTimers";
import { authApi, AuthApiError, describeAuthError, isOtpCodeError } from "../services/authApi";
import { OTP_LENGTH, normalizeIranMobile, toLatinDigits } from "../utils/phone";
import { consumeReturnTo } from "../utils/returnTo";

const MAX_OTP_ATTEMPTS = 5;

interface RegisterFormValues {
  fullName: string;
  username: string;
  gender: "male" | "female" | "";
  password: string;
  confirmPassword: string;
  terms: boolean;
}

export function RegisterForm() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [step, setStep] = useState<"phone" | "details">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState(""); // normalized 09xxxxxxxxx
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneTaken, setPhoneTaken] = useState(false);
  const [sending, setSending] = useState(false);

  const [otp, setOtp] = useState("");
  const [attempts, setAttempts] = useState(0);
  const timers = useOtpTimers();

  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    trigger,
    setError,
    formState: { errors, isValid },
  } = useForm<RegisterFormValues>({
    mode: "onTouched",
    defaultValues: { fullName: "", username: "", gender: "", password: "", confirmPassword: "", terms: false },
  });
  const passwordVal = watch("password");
  const gender = watch("gender");

  const sendCode = async (normalized: string) => {
    setSending(true);
    setPhoneError(null);
    setPhoneTaken(false);
    try {
      const r = await authApi.sendOtp(normalized, "register");
      timers.start(r);
      setPhone(normalized);
      setOtp("");
      setAttempts(0);
      setApiError(null);
      setStep("details");
    } catch (err) {
      if (err instanceof AuthApiError && err.status === 400 && err.fields.phone_number) {
        // Already registered (or invalid): show the server message and offer sign-in
        setPhoneTaken(true);
        setPhoneError(err.fields.phone_number);
      } else {
        setPhoneError(describeAuthError(err, "ارسال کد انجام نشد."));
      }
    } finally {
      setSending(false);
    }
  };

  const onPhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeIranMobile(phoneInput);
    if (!normalized) {
      setPhoneTaken(false);
      setPhoneError("یک شماره موبایل معتبر ایران وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
      return;
    }
    void sendCode(normalized);
  };

  const resend = async () => {
    setSending(true);
    setApiError(null);
    try {
      const r = await authApi.sendOtp(phone, "register");
      timers.start(r);
      setOtp("");
      setAttempts(0);
    } catch (err) {
      setApiError(describeAuthError(err, "ارسال مجدد کد انجام نشد."));
    } finally {
      setSending(false);
    }
  };

  const locked = attempts >= MAX_OTP_ATTEMPTS;
  const otpReady = otp.length === OTP_LENGTH && !locked && timers.expiresIn > 0;

  const onSubmit = async (data: RegisterFormValues) => {
    if (!otpReady || (data.gender !== "male" && data.gender !== "female")) return;
    setIsLoading(true);
    setApiError(null);

    try {
      const res = await authApi.register({
        phone_number: phone,
        otp_code: otp,
        gender: data.gender,
        ...(data.fullName.trim() ? { full_name: data.fullName.trim() } : {}),
        ...(data.username.trim() ? { username: data.username.trim() } : {}),
        ...(data.password ? { password: data.password } : {}),
      });

      const access = res.tokens?.access;
      const refresh = res.tokens?.refresh;
      if (access && refresh) {
        const user = res.user as { full_name?: string; username?: string } | undefined;
        login(access, refresh, res.user ?? null, user?.full_name || data.fullName.trim() || user?.username || "کاربر عزیز", true);
        navigate(consumeReturnTo() ?? "/home", { replace: true });
      } else {
        navigate("/login", { replace: true });
      }
    } catch (err) {
      if (isOtpCodeError(err)) {
        setAttempts((a) => a + 1);
      }
      if (err instanceof AuthApiError && err.status === 400) {
        // map field errors onto the form where the field exists in step 2
        const f = err.fields;
        if (f.username) setError("username", { message: f.username });
        if (f.password) setError("password", { message: f.password });
        if (f.full_name) setError("fullName", { message: f.full_name });
        if (f.gender) setError("gender", { message: f.gender });
      }
      setApiError(describeAuthError(err, "ثبت‌نام انجام نشد."));
    } finally {
      setIsLoading(false);
    }
  };

  const backToPhone = () => {
    timers.reset();
    setOtp("");
    setAttempts(0);
    setApiError(null);
    setStep("phone");
  };

  if (step === "phone") {
    return (
      <form onSubmit={onPhoneSubmit} className="w-full flex flex-col gap-4" noValidate id="register-phone-form">
        {phoneError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 p-3.5 flex flex-col gap-2 text-sm leading-relaxed" role="alert">
            <span className="flex gap-2.5">
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
              <span>{phoneError}</span>
            </span>
            {phoneTaken ? (
              <Link to="/login" className="self-start font-bold text-primary underline underline-offset-4">
                ورود به حساب کاربری
              </Link>
            ) : null}
          </div>
        )}

        <div className="field">
          <label htmlFor="phoneNumber" className="field-label">شماره موبایل</label>
          <div className="field-control">
            <Smartphone size={18} className="text-on-surface-variant/50 flex-shrink-0" aria-hidden />
            <input
              id="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="09123456789"
              value={phoneInput}
              onChange={(e) => setPhoneInput(toLatinDigits(e.target.value))}
              className="text-left"
              aria-invalid={!!phoneError}
            />
          </div>
          <p className="mt-1 text-[11px] text-white/60">کد تأیید ۵رقمی برای این شماره ارسال می‌شود.</p>
        </div>

        <SubmitButton label="register" loading={sending} disabled={!phoneInput.trim()}>
          ارسال کد تأیید
        </SubmitButton>
      </form>
    );
  }

  return (
    <form id="registerForm" onSubmit={handleSubmit(onSubmit)} className="w-full flex flex-col gap-4" noValidate>
      {apiError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 p-3.5 flex gap-2.5 text-sm leading-relaxed" role="alert">
          <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
          <span>{apiError}</span>
        </div>
      )}

      <OtpVerifyPanel
        phone={phone}
        code={otp}
        onCodeChange={setOtp}
        expiresIn={timers.expiresIn}
        resendIn={timers.resendIn}
        locked={locked}
        resending={sending}
        onResend={resend}
        onEditPhone={backToPhone}
        disabled={isLoading}
      />

      <div className="flex flex-col gap-1.5" id="gender-field">
        <span className="text-xs font-semibold text-on-surface-variant">
          جنسیت <span className="text-primary">*</span>
        </span>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="جنسیت">
          {([["male", "آقا"], ["female", "خانم"]] as const).map(([value, label]) => (
            <label
              key={value}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                gender === value
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.04] text-white/80 hover:border-white/20"
              }`}
            >
              <input
                type="radio"
                value={value}
                className="sr-only"
                {...register("gender", {
                  validate: (v) => v === "male" || v === "female" || "انتخاب جنسیت الزامی است",
                })}
              />
              {label}
            </label>
          ))}
        </div>
        {errors.gender?.message && (
          <p className="text-[11px] text-red-400" role="alert">{errors.gender.message}</p>
        )}
      </div>

      <FormInput
        id="fullName"
        label="نام کامل (اختیاری)"
        placeholder="نام خود را وارد کنید"
        register={register("fullName", {
          validate: (v) => !v.trim() || v.trim().length >= 3 || "نام حداقل باید ۳ کاراکتر باشد",
        })}
        error={errors.fullName?.message}
      />

      <FormInput
        id="username"
        label="نام کاربری (اختیاری)"
        dir="ltr"
        placeholder="example_username"
        icon={User}
        register={register("username", {
          validate: (v) =>
            !v.trim() ||
            (v.trim().length >= 3 && /^[a-zA-Z0-9_.-]+$/.test(v.trim())) ||
            "حداقل ۳ کاراکتر؛ فقط حروف انگلیسی، عدد، نقطه و خط تیره",
        })}
        error={errors.username?.message}
      />

      <PasswordInput
        id="password"
        label="رمز عبور (اختیاری)"
        placeholder="حداقل ۸ کاراکتر"
        register={register("password", {
          validate: (v) => !v || v.length >= 8 || "رمز عبور باید حداقل ۸ کاراکتر باشد",
          // re-check the confirmation only once the user has typed one (never show a mismatch prematurely)
          onChange: () => {
            if (getValues("confirmPassword")) void trigger("confirmPassword");
          },
        })}
        error={errors.password?.message}
      />
      <p className="-mt-2 text-[11px] text-white/60">
        بدون رمز هم می‌توانید ثبت‌نام کنید؛ در این صورت همیشه با کد پیامکی وارد می‌شوید.
      </p>

      {passwordVal ? (
        <PasswordInput
          id="confirmPassword"
          label="تکرار رمز عبور"
          placeholder="••••••••"
          register={register("confirmPassword", {
            validate: (v) => v === getValues("password") || "تکرار رمز عبور با رمز عبور اولیه مطابقت ندارد",
          })}
          error={errors.confirmPassword?.message}
        />
      ) : null}

      <div className="flex flex-col gap-1">
        <label className="custom-checkbox flex items-start gap-3 cursor-pointer">
          <input
            id="terms"
            type="checkbox"
            {...register("terms", { required: "پذیرش قوانین برای ثبت‌نام الزامی است" })}
            className="mt-1 h-5 w-5 accent-[var(--color-primary,#FF6A00)]"
          />
          <span className="text-sm text-on-surface-variant leading-snug font-medium">
            قوانین و شرایط FITOPIA را می‌پذیرم.
          </span>
        </label>
        {errors.terms && <span className="field-error" role="alert">{errors.terms.message}</span>}
      </div>

      <div className="pt-1">
        <SubmitButton label="register" loading={isLoading} disabled={!isValid || !otpReady}>
          ثبت‌نام
        </SubmitButton>
        {!otpReady && !isLoading ? (
          <p className="mt-2 flex items-center justify-center gap-1 text-[11px] text-white/60">
            {otp.length < OTP_LENGTH ? "کد ۵رقمی را وارد کنید." : "برای ادامه کد جدید دریافت کنید."}
          </p>
        ) : null}
      </div>
    </form>
  );
}
