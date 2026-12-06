/**
 * Welcome — brand entry. Redirects authenticated users to /home.
 */

import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function WelcomePage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/home", { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  if (isLoading || isAuthenticated) {
    return (
      <div className="fixed inset-0 bg-[var(--fx-bg)] z-50 flex flex-col justify-center items-center select-none">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 bg-[var(--fx-brand)]/20 rounded-full blur-xl animate-pulse" />
          <div className="w-12 h-12 rounded-full border-t-2 border-r-2 border-[var(--fx-brand)] animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh bg-[var(--fx-bg)]">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_30%_20%,_rgba(255,138,36,0.16),_transparent_55%)]"
      />

      <div className="relative z-10 min-h-dvh flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-[20px] bg-[linear-gradient(145deg,var(--fx-brand-light),var(--fx-brand))] text-[var(--fx-text-on-brand)] text-2xl font-black shadow-[0_12px_32px_rgba(255,138,36,0.35)]">
            f
          </div>

          <p className="text-[var(--fx-brand)] font-black text-2xl tracking-tight font-vazir">
            FITOPIA
          </p>

          <h1 className="fx-hero mt-5 font-bold text-[var(--fx-text)] leading-snug">
            باشگاهت، هوشمندتر از همیشه
          </h1>

          <p className="mt-3 text-sm text-[var(--fx-text-2)] leading-relaxed max-w-sm mx-auto">
            اشتراک، دسترسی و پیگیری وضعیت عضویت — همه در یک اپلیکیشن.
          </p>

          <div className="mt-10 flex flex-col gap-3">
            <Link
              to="/login"
              className="btn btn-primary btn-block no-underline"
              id="welcome-login-cta"
            >
              ورود به حساب
            </Link>

            <Link
              to="/register"
              className="btn btn-secondary btn-block no-underline"
              id="welcome-register-cta"
            >
              ثبت‌نام
            </Link>
          </div>

          <p className="mt-8 text-xs text-[var(--fx-text-3)]">
            با ادامه، شرایط استفاده از فیتوپیا را می‌پذیرید.
          </p>
        </div>
      </div>
    </div>
  );
}
