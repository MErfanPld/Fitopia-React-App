/** Phone / OTP input helpers (Persian & Arabic-Indic digits are accepted everywhere). */

const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";

export function toLatinDigits(v: string): string {
  return v
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));
}

/** Latin→Persian digits, character by character (keeps leading zeros, ":" etc.) */
export function toPersianDigits(v: string): string {
  return v.replace(/[0-9]/g, (d) => FA[Number(d)]);
}

/**
 * Normalize an Iranian mobile number (+98…, 0098…, 98…, 9…, Persian digits) to `09xxxxxxxxx`,
 * or null when it is not a valid Iranian mobile number.
 */
export function normalizeIranMobile(input: string): string | null {
  let s = toLatinDigits(input).replace(/[\s\-()]/g, "");
  if (s.startsWith("+98")) s = `0${s.slice(3)}`;
  else if (s.startsWith("0098")) s = `0${s.slice(4)}`;
  else if (/^98\d{10}$/.test(s)) s = `0${s.slice(2)}`;
  else if (/^9\d{9}$/.test(s)) s = `0${s}`;
  return /^09\d{9}$/.test(s) ? s : null;
}

export const OTP_LENGTH = 5;

/** Digits only (Persian accepted), max 5 */
export function sanitizeOtp(v: string): string {
  return toLatinDigits(v).replace(/\D/g, "").slice(0, OTP_LENGTH);
}

/** mm:ss with Persian digits */
export function formatClock(totalSeconds: number): string {
  const t = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(t / 60)).padStart(2, "0");
  const s = String(t % 60).padStart(2, "0");
  return toPersianDigits(`${m}:${s}`);
}
