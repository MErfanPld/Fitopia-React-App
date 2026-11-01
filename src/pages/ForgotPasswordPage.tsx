/**
 * Forgot-password page shell — logic lives in ForgotPasswordForm.
 * Route: /forgot-password
 */

import { Link } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { ForgotPasswordForm } from "../components/ForgotPasswordForm";
import { ShaderBackground } from "../components/ShaderBackground";

export function ForgotPasswordPage() {
  return (
    <>
      <ShaderBackground />
      <AuthLayout
        title="فراموشی رمز عبور"
        subtitle="شماره موبایلت را وارد کن تا کد تأیید برایت ارسال شود."
      >
        <ForgotPasswordForm />

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          رمز را به یاد آوردی؟{" "}
          <Link to="/login" className="text-primary font-bold hover:opacity-90 transition-opacity">
            ورود
          </Link>
        </p>
      </AuthLayout>
    </>
  );
}
