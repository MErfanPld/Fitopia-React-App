/**
 * In-memory draft carried from the OTP step to the profile-completion step.
 * The OTP is single-use and expires in ~2 minutes, so it is deliberately kept in memory only
 * (never in localStorage/sessionStorage); a hard refresh therefore restarts at /register.
 * Only the phone number is mirrored to sessionStorage so the form can be prefilled.
 */

export interface RegistrationDraft {
  phone: string;
  otp: string;
  /** epoch ms when the code stops being valid */
  otpExpiresAt: number;
  username?: string;
  password?: string;
}

const PHONE_KEY = "fitopia_register_phone";
let draft: RegistrationDraft | null = null;

export function setRegistrationDraft(d: RegistrationDraft): void {
  draft = d;
  try {
    sessionStorage.setItem(PHONE_KEY, d.phone);
  } catch {
    /* ignore */
  }
}
export function getRegistrationDraft(): RegistrationDraft | null {
  return draft;
}
export function clearRegistrationDraft(): void {
  draft = null;
  try {
    sessionStorage.removeItem(PHONE_KEY);
  } catch {
    /* ignore */
  }
}
export function isDraftExpired(d: RegistrationDraft, now = Date.now()): boolean {
  return now >= d.otpExpiresAt;
}
