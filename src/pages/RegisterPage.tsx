/**
 * Register page shell — registration logic lives in RegisterForm.
 */

import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthLayout } from "../components/AuthLayout";
import { RegisterForm } from "../components/RegisterForm";
import { ShaderBackground } from "../components/ShaderBackground";

export function RegisterPage() {
  return (
    <>
      <ShaderBackground />
      <Link
        to="/login"
        aria-label="بازگشت به صفحهٔ ورود"
        className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] z-20 inline-flex h-11 items-center gap-1.5 rounded-2xl border border-white/10 bg-black/40 px-3 text-sm font-semibold text-white backdrop-blur"
      >
        <ArrowRight size={18} aria-hidden /> بازگشت
      </Link>
      <AuthLayout
        title="ساخت حساب کاربری"
        subtitle="با شماره موبایل شروع کن؛ بعد از تأیید کد، پروفایلت را کامل می‌کنی."
      >
        <RegisterForm />

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          قبلاً حساب داری؟{" "}
          <Link
            to="/login"
            className="text-primary font-bold hover:opacity-90 transition-opacity"
          >
            ورود
          </Link>
        </p>
      </AuthLayout>
    </>
  );
}
