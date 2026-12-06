/**
 * Password reset:
 *  1) POST /accounts/password/forgot/ {phone_number}  — always 200, never reveals if the number exists
 *  2) POST /accounts/password/reset/ {phone_number, otp_code, new_password, confirm_password}
 * After success every old refresh token is revoked → local session is cleared and the user signs in again.
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { OtpVerifyPanel } from "./auth/OtpVerifyPanel";
import { AlertCircle, Smartphone } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useOtpTimers } from "../hooks/useOtpTimers";
import { authApi, AuthApiError, describeAuthError, isOtpCodeError } from "../services/authApi";
import { clearAuthStorage } from "../utils/jwt";
import { OTP_LENGTH, normalizeIranMobile, toLatinDigits } from "../utils/phone";

const MAX_OTP_ATTEMPTS = 5;

interface ResetValues {
  newPassword: string;
  confirmPassword: string;
}

export function ForgotPasswordForm() {
  const navigate = useNavigate();
  const { logout, isAuthenticated } = useAuth();

  const [step, setStep] = useState<"phone" | "reset">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timers = useOtpTimers();

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    setError: setFieldError,
    formState: { errors, isValid },
  } = useForm<ResetValues>({ mode: "onTouched", defaultValues: { newPassword: "", confirmPassword: "" } });

  const locked = attempts >= MAX_OTP_ATTEMPTS;
  const ready = otp.length === OTP_LENGTH && !locked && timers.expiresIn > 0;

  const send = async (normalized: string) => {
    setSending(true);
    setError(null);
    try {
      const r = await authApi.forgotPassword(normalized);
      timers.start(r);
      setPhone(normalized);
      setOtp("");
      setAttempts(0);
      setStep("reset");
    } catch (err) {
      // 429 etc. Unknown-number is NOT an error here (backend answers 200).
      setError(describeAuthError(err, "ارسال کد انجام نشد."));
    } finally {
      setSending(false);
    }
  };

  const onPhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeIranMobile(phoneInput);
    if (!normalized) {
      setError("یک شماره موبایل معتبر ایران وارد کنید (مثلاً ۰۹۱۲۳۴۵۶۷۸۹).");
      return;
    }
    void send(normalized);
  };

  const onSubmit = async (data: ResetValues) => {
    if (!ready) return;
    setSubmitting(true);
    setError(null);
    try {
      await authApi.resetPassword({
        phone_number: phone,
        otp_code: otp,
        new_password: data.newPassword,
        confirm_password: data.confirmPassword,
      });
      // All earlier refresh tokens are revoked server-side: drop any stored session.
      clearAuthStorage();
      if (isAuthenticated) await logout(); // also resets in-memory session state
      navigate("/login", {
        replace: true,
        state: { notice: "رمز عبور با موفقیت تغییر کرد. با رمز جدید وارد شوید." },
      });
    } catch (err) {
      if (isOtpCodeError(err)) setAttempts((a) => a + 1);
      if (err instanceof AuthApiError && err.status === 400) {
        if (err.fields.new_password) setFieldError("newPassword", { message: err.fields.new_password });
        if (err.fields.confirm_password) setFieldError("confirmPassword", { message: err.fields.confirm_password });
      }
      setError(describeAuthError(err, "تغییر رمز انجام نشد."));
    } finally {
      setSubmitting(false);
    }
  };

  const errorBox = error ? (
    <div className="rounded-xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] text-[var(--fx-danger)] p-3.5 flex gap-2.5 text-sm leading-relaxed" role="alert">
      <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
      <span>{error}</span>
    </div>
  ) : null;

  if (step === "phone") {
    return (
      <form onSubmit={onPhoneSubmit} className="flex flex-col gap-5" noValidate>
        {errorBox}
        <div className="field">
          <label htmlFor="forgot-phone" className="field-label">شماره موبایل</label>
          <div className="field-control">
            <Smartphone size={18} className="text-on-surface-variant/50 flex-shrink-0" aria-hidden />
            <input
              id="forgot-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="09123456789"
              value={phoneInput}
              onChange={(e) => setPhoneInput(toLatinDigits(e.target.value))}
              className="text-left"
            />
          </div>
        </div>
        <SubmitButton label="save" loading={sending} disabled={!phoneInput.trim()}>
          ارسال کد
        </SubmitButton>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      {errorBox}
      <OtpVerifyPanel
        phone={phone}
        code={otp}
        onCodeChange={setOtp}
        expiresIn={timers.expiresIn}
        resendIn={timers.resendIn}
        locked={locked}
        resending={sending}
        onResend={() => void send(phone)}
        onEditPhone={() => {
          timers.reset();
          setError(null);
          setStep("phone");
        }}
        note="اگر این شماره در فیتوپیا ثبت شده باشد، کد ۵رقمی ارسال می‌شود:"
        disabled={submitting}
      />

      <PasswordInput
        id="newPassword"
        label="رمز عبور جدید"
        placeholder="حداقل ۸ کاراکتر"
        register={register("newPassword", {
          required: "رمز عبور جدید الزامی است",
          minLength: { value: 8, message: "رمز عبور باید حداقل ۸ کاراکتر باشد" },
          // re-check the confirmation only once the user has typed one (never show "required" prematurely)
          onChange: () => {
            if (getValues("confirmPassword")) void trigger("confirmPassword");
          },
        })}
        error={errors.newPassword?.message}
      />
      <PasswordInput
        id="confirmPassword"
        label="تکرار رمز عبور جدید"
        register={register("confirmPassword", {
          required: "تکرار رمز عبور الزامی است",
          // getValues (not a render-time copy): deps-triggered re-validation must see the latest value
          validate: (v) => v === getValues("newPassword") || "تکرار رمز عبور با رمز جدید مطابقت ندارد",
        })}
        error={errors.confirmPassword?.message}
      />

      <SubmitButton label="save" loading={submitting} disabled={!isValid || !ready}>
        تغییر رمز عبور
      </SubmitButton>
    </form>
  );
}
