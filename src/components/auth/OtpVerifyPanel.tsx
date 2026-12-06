/**
 * 5-digit SMS code entry with validity countdown, resend cooldown and lock notice.
 * Used by register, OTP login and password reset.
 */

import { Loader2, Pencil } from "lucide-react";
import { OTP_LENGTH, formatClock, sanitizeOtp, toPersianDigits } from "../../utils/phone";

interface OtpVerifyPanelProps {
  phone: string;
  code: string;
  onCodeChange: (code: string) => void;
  /** seconds left for the current code (0 = expired) */
  expiresIn: number;
  /** seconds until "resend" is allowed */
  resendIn: number;
  /** true after 5 wrong attempts: this code is dead, a new one is required */
  locked: boolean;
  resending: boolean;
  onResend: () => void;
  onEditPhone: () => void;
  /** optional neutral note (e.g. forgot-password never confirms the number exists) */
  note?: string;
  disabled?: boolean;
}

export function OtpVerifyPanel({
  phone,
  code,
  onCodeChange,
  expiresIn,
  resendIn,
  locked,
  resending,
  onResend,
  onEditPhone,
  note,
  disabled,
}: OtpVerifyPanelProps) {
  const expired = expiresIn <= 0;

  return (
    <div className="flex flex-col gap-3" id="otp-panel">
      <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5">
        <p className="text-xs text-white/70 leading-relaxed">
          {note ?? "کد ۵رقمی به این شماره ارسال شد:"}{" "}
          <span className="font-bold text-white" dir="ltr">{toPersianDigits(phone)}</span>
        </p>
        <button
          type="button"
          onClick={onEditPhone}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-white/5"
        >
          <Pencil size={12} aria-hidden /> ویرایش
        </button>
      </div>

      <div className="field">
        <label htmlFor="otp-code" className="field-label">کد تأیید</label>
        <div className="field-control">
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9۰-۹]*"
            maxLength={OTP_LENGTH + 2}
            dir="ltr"
            placeholder="•••••"
            value={code}
            onChange={(e) => onCodeChange(sanitizeOtp(e.target.value))}
            disabled={disabled || locked || expired}
            aria-describedby="otp-status"
            className="text-center text-2xl font-black tracking-[0.5em] ps-[0.5em]"
          />
        </div>
      </div>

      <div id="otp-status" className="flex items-center justify-between gap-2 text-xs" role="status" aria-live="polite">
        {locked ? (
          <span className="font-semibold text-[var(--fx-danger)]">تعداد تلاش‌های اشتباه به پایان رسید. کد جدید دریافت کنید.</span>
        ) : expired ? (
          <span className="font-semibold text-[var(--fx-warn)]">کد منقضی شد. کد جدید دریافت کنید.</span>
        ) : (
          <span className="text-white/55">
            اعتبار کد: <span className="font-bold tabular-nums text-white/80" dir="ltr">{formatClock(expiresIn)}</span>
          </span>
        )}
        <button
          type="button"
          onClick={onResend}
          disabled={resendIn > 0 || resending}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 font-bold text-primary disabled:text-white/60"
        >
          {resending ? <Loader2 size={13} className="animate-spin" aria-hidden /> : null}
          {resendIn > 0 ? (
            <>ارسال مجدد تا <span dir="ltr" className="tabular-nums">{formatClock(resendIn)}</span></>
          ) : (
            "ارسال مجدد کد"
          )}
        </button>
      </div>
    </div>
  );
}
