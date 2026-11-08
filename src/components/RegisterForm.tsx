/**
 * Registration — step 1 of 3 (phone → code → profile page):
 *  1) phone → POST /accounts/otp/send/ {phone_number, purpose:"register"}
 *  2) 5-digit code (+ optional username/password, terms) → kept in memory, then /register/profile
 *  3) /register/profile collects name · gender · birth date · photo and calls POST /accounts/register/
 *     (the backend verifies the OTP and creates the account in that single call — there is no separate
 *     "verify only" endpoint, so the code is checked there).
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { setRegistrationDraft } from "../utils/registrationDraft";
import { FormInput } from "./FormInput";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { OtpVerifyPanel } from "./auth/OtpVerifyPanel";
import { Smartphone, User, AlertCircle } from "lucide-react";
import { useOtpTimers } from "../hooks/useOtpTimers";
import { authApi, AuthApiError, describeAuthError } from "../services/authApi";
import { OTP_LENGTH, normalizeIranMobile, toLatinDigits } from "../utils/phone";

const MAX_OTP_ATTEMPTS = 5;

interface RegisterFormValues {
  username: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
}

export function RegisterForm() {
  const navigate = useNavigate();

  const [step, setStep] = useState<"phone" | "details">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState(""); // normalized 09xxxxxxxxx
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneTaken, setPhoneTaken] = useState(false);
  const [sending, setSending] = useState(false);

  const [otp, setOtp] = useState("");
  const [attempts, setAttempts] = useState(0);
  const timers = useOtpTimers();

  const [isLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    trigger,
    formState: { errors, isValid },
  } = useForm<RegisterFormValues>({
    mode: "onTouched",
    defaultValues: { username: "", password: "", confirmPassword: "", terms: false },
  });
  const passwordVal = watch("password");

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

  const onSubmit = (data: RegisterFormValues) => {
    if (!otpReady) return;
    setRegistrationDraft({
      phone,
      otp,
      otpExpiresAt: Date.now() + timers.expiresIn * 1000,
      ...(data.username.trim() ? { username: data.username.trim() } : {}),
      ...(data.password ? { password: data.password } : {}),
    });
    navigate("/register/profile");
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
        بدون رمز هم می‌توانید ادامه دهید؛ در این صورت همیشه با کد پیامکی وارد می‌شوید.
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
          ادامه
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
