/**
 * Sign-in: password (POST /accounts/login/) or SMS code
 * (POST /accounts/otp/send/ {purpose:"login"} → POST /accounts/login/otp/).
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FormInput } from "./FormInput";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { OtpVerifyPanel } from "./auth/OtpVerifyPanel";
import { User, AlertCircle, Check, Smartphone, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiUrl } from "../config";
import { useOtpTimers } from "../hooks/useOtpTimers";
import { authApi, describeAuthError, isOtpCodeError, type AuthSession } from "../services/authApi";
import { OTP_LENGTH, normalizeIranMobile, toLatinDigits } from "../utils/phone";
import { consumeReturnTo } from "../utils/returnTo";

const MAX_OTP_ATTEMPTS = 5;

interface PasswordFormValues {
  username: string;
  password: string;
}

type LoginMode = "password" | "otp";

function RememberMe({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2.5 cursor-pointer select-none group">
      <input type="checkbox" className="sr-only" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={`relative flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border transition-colors ${
          value ? "border-primary bg-primary text-black" : "border-white/20 bg-white/[0.04] text-transparent group-hover:border-white/35"
        }`}
        aria-hidden
      >
        <Check size={12} strokeWidth={3} />
      </span>
      <span className="text-sm text-white/70 group-hover:text-white/90 transition-colors">مرا به خاطر بسپار</span>
    </label>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] text-[var(--fx-danger)] p-3.5 flex gap-2.5 text-sm leading-relaxed" role="alert">
      <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [mode, setMode] = useState<LoginMode>("password");
  const [rememberMe, setRememberMe] = useState(true);
  const notice = (location.state as { notice?: string } | null)?.notice ?? null;

  const finish = (session: AuthSession, fallbackName: string) => {
    const access = session.tokens?.access;
    const refresh = session.tokens?.refresh;
    if (!access || !refresh) return false;
    const user = session.user as { full_name?: string; username?: string } | undefined;
    login(access, refresh, session.user, user?.full_name || user?.username || fallbackName, rememberMe);
    navigate(consumeReturnTo() ?? "/home", { replace: true });
    return true;
  };

  return (
    <div className="w-full">
      {notice ? (
        <div className="mb-4 flex gap-2.5 rounded-xl border border-[var(--fx-brand)]/35 bg-[var(--fx-brand)]/10 p-3.5 text-sm text-[var(--fx-brand-light)]" role="status">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-white/[0.05] p-1" role="tablist" aria-label="روش ورود">
        {([["password", "با رمز عبور"], ["otp", "با کد پیامکی"]] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => setMode(id)}
            className={`min-h-10 rounded-lg text-sm font-bold transition-colors ${
              mode === id ? "bg-primary text-black" : "text-white/65 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "password" ? (
        <PasswordLogin rememberMe={rememberMe} onRemember={setRememberMe} onSession={finish} onUseOtp={() => setMode("otp")} />
      ) : (
        <OtpLogin rememberMe={rememberMe} onRemember={setRememberMe} onSession={finish} />
      )}
    </div>
  );
}

function PasswordLogin({
  rememberMe,
  onRemember,
  onSession,
  onUseOtp,
}: {
  rememberMe: boolean;
  onRemember: (v: boolean) => void;
  onSession: (s: AuthSession, fallbackName: string) => boolean;
  onUseOtp: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showOtpHint, setShowOtpHint] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<PasswordFormValues>({
    mode: "onTouched",
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = async (data: PasswordFormValues) => {
    setIsLoading(true);
    setApiError(null);
    setShowOtpHint(false);

    try {
      const response = await fetch(apiUrl("/accounts/login/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: toLatinDigits(data.username.trim()),
          password: data.password,
          remember_me: rememberMe,
        }),
      });
      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 429) {
          setApiError("تعداد تلاش‌های ورود بیش از حد مجاز است. چند دقیقه بعد دوباره تلاش کنید.");
        } else {
          setApiError(responseData?.detail || responseData?.error || "نام کاربری یا رمز عبور اشتباه است.");
          // Accounts registered without a password can only sign in with an SMS code
          setShowOtpHint(true);
        }
        return;
      }

      const user = responseData?.user;
      if (!onSession(responseData, user?.full_name || user?.username || data.username)) {
        setApiError("اطلاعات ورود از سرور دریافت نشد");
      }
    } catch (err) {
      console.error(err);
      setApiError("خطا در ارتباط با سرور");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      {apiError && <ErrorBox message={apiError} />}
      {showOtpHint ? (
        <p className="-mt-2 rounded-xl bg-white/[0.05] p-3 text-xs leading-relaxed text-white/70">
          اگر بدون رمز عبور ثبت‌نام کرده‌اید، رمزی ندارید؛{" "}
          <button type="button" onClick={onUseOtp} className="font-bold text-primary underline underline-offset-4">
            با کد پیامکی وارد شوید
          </button>
          .
        </p>
      ) : null}

      <FormInput
        id="username"
        label="نام کاربری یا شماره موبایل"
        placeholder="نام کاربری یا ۰۹۱۲۳۴۵۶۷۸۹"
        icon={User}
        register={register("username", {
          required: "الزامی است",
          minLength: { value: 3, message: "حداقل ۳ کاراکتر" },
        })}
        error={errors.username?.message}
      />

      <PasswordInput
        id="password"
        label="رمز عبور"
        forgotPasswordHref="/forgot-password"
        register={register("password", { required: "رمز الزامی است" })}
        error={errors.password?.message}
      />

      <RememberMe value={rememberMe} onChange={onRemember} />

      <div className="pt-1">
        <SubmitButton label="login" loading={isLoading} disabled={!isValid}>
          ورود
        </SubmitButton>
      </div>
    </form>
  );
}

function OtpLogin({
  rememberMe,
  onRemember,
  onSession,
}: {
  rememberMe: boolean;
  onRemember: (v: boolean) => void;
  onSession: (s: AuthSession, fallbackName: string) => boolean;
}) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timers = useOtpTimers();

  const locked = attempts >= MAX_OTP_ATTEMPTS;
  const ready = otp.length === OTP_LENGTH && !locked && timers.expiresIn > 0;

  const send = async (normalized: string) => {
    setSending(true);
    setError(null);
    try {
      const r = await authApi.sendOtp(normalized, "login");
      timers.start(r);
      setPhone(normalized);
      setOtp("");
      setAttempts(0);
      setStep("code");
    } catch (err) {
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

  const onVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setVerifying(true);
    setError(null);
    try {
      const session = await authApi.loginOtp({ phone_number: phone, otp_code: otp, remember_me: rememberMe });
      const user = session.user as { full_name?: string; username?: string } | undefined;
      if (!onSession(session, user?.full_name || user?.username || "کاربر عزیز")) {
        setError("اطلاعات ورود از سرور دریافت نشد");
      }
    } catch (err) {
      if (isOtpCodeError(err)) setAttempts((a) => a + 1);
      setError(describeAuthError(err, "ورود انجام نشد."));
    } finally {
      setVerifying(false);
    }
  };

  if (step === "phone") {
    return (
      <form onSubmit={onPhoneSubmit} className="flex flex-col gap-5" noValidate>
        {error && <ErrorBox message={error} />}
        <div className="field">
          <label htmlFor="otp-phone" className="field-label">شماره موبایل</label>
          <div className="field-control">
            <Smartphone size={18} className="text-on-surface-variant/50 flex-shrink-0" aria-hidden />
            <input
              id="otp-phone"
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
        <SubmitButton label="login" loading={sending} disabled={!phoneInput.trim()}>
          ارسال کد
        </SubmitButton>
      </form>
    );
  }

  return (
    <form onSubmit={onVerify} className="flex flex-col gap-5" noValidate>
      {error && <ErrorBox message={error} />}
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
        disabled={verifying}
      />
      <RememberMe value={rememberMe} onChange={onRemember} />
      <SubmitButton label="login" loading={verifying} disabled={!ready}>
        ورود
      </SubmitButton>
      <p className="text-center text-xs text-white/60">
        حساب ندارید؟{" "}
        <Link to="/register" className="font-bold text-primary">ثبت‌نام</Link>
      </p>
    </form>
  );
}
