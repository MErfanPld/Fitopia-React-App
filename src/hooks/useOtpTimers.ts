import { useCallback, useEffect, useState } from "react";
import type { OtpSendResult } from "../services/authApi";

/** Countdowns for an OTP session: code validity (`expires_in`) and resend cooldown (`resend_after`). */
export function useOtpTimers() {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const active = expiresAt !== null || resendAt !== null;
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const start = useCallback((r: OtpSendResult) => {
    const t = Date.now();
    setNow(t);
    setExpiresAt(t + r.expires_in * 1000);
    setResendAt(t + r.resend_after * 1000);
  }, []);

  const reset = useCallback(() => {
    setExpiresAt(null);
    setResendAt(null);
  }, []);

  const remaining = (at: number | null) => (at === null ? 0 : Math.max(0, Math.ceil((at - now) / 1000)));

  return {
    started: expiresAt !== null,
    expiresIn: remaining(expiresAt),
    resendIn: remaining(resendAt),
    start,
    reset,
  };
}
