import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { FormInput } from "./FormInput";
import { PasswordInput } from "./PasswordInput";
import { SubmitButton } from "./SubmitButton";
import { Smartphone, User, Sparkles, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiUrl } from "../config";

interface RegisterFormValues {
  fullName: string;
  username: string;
  phoneNumber: string;
  gender: "male" | "female" | "";
  password?: string;
  confirmPassword?: string;
  terms: boolean;
}

export function RegisterForm() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(8);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid },
    reset,
  } = useForm<RegisterFormValues>({
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      username: "",
      phoneNumber: "",
      gender: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  const passwordVal = watch("password");

  useEffect(() => {
    if (successMsg) {
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            navigate("/login");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [successMsg, navigate]);

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    setApiError(null);
    setSuccessMsg(null);

    try {
      const response = await fetch(apiUrl("/accounts/register/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone_number: data.phoneNumber,
          username: data.username,
          full_name: data.fullName,
          password: data.password,
            gender: data.gender,
        }),
      });

      const responseData = await response.json().catch(() => null);

      if (response.ok) {
        setSuccessMsg(
          `تبریک ${data.fullName}! حساب کاربری شما با نام کاربری ${data.username} ثبت شد.`,
        );

        const token =
          responseData?.token || responseData?.access || responseData?.auth_token;
        const refresh =
          responseData?.refresh ||
          responseData?.refresh_token ||
          responseData?.refreshToken ||
          "fallback_refresh_token";

        if (token) {
          login(token, refresh, responseData, data.fullName);
          setTimeout(() => navigate("/home"), 2000);
        } else {
          localStorage.setItem("fitopia_user_name", data.fullName);
          setTimeout(() => navigate("/login"), 2000);
        }
        reset();
      } else {
        if (responseData && typeof responseData === "object") {
          const fieldTranslations: Record<string, string> = {
            phone_number: "شماره موبایل",
            username: "نام کاربری",
            full_name: "نام کامل",
            password: "رمز عبور",
              gender: "جنسیت",
            non_field_errors: "خطا",
            detail: "جزئیات",
          };
          const errorsList = Object.keys(responseData).map((key) => {
            const val = responseData[key];
            const displayField = fieldTranslations[key] || key;
            if (Array.isArray(val)) return `${displayField}: ${val.join(" ")}`;
            if (typeof val === "string") return `${displayField}: ${val}`;
            return `${displayField}: خطا`;
          });
          setApiError(errorsList.join(" | ") || "خطا در ثبت‌نام");
        } else {
          setApiError(`خطای سرور ${response.status}`);
        }
      }
    } catch {
      setApiError("بروز اختلال در اتصال به سرور ثبت‌نام.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full" id="register-form-container">
      {successMsg ? (
        <div className="state-box elevation-1" id="success-alert" role="status">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-container/20 text-primary-container">
            <Sparkles size={22} aria-hidden />
          </div>
          <h3 className="state-title">ثبت‌نام با موفقیت انجام شد!</h3>
          <p className="state-desc">{successMsg}</p>
          <p id="countdown-text" className="text-xs text-on-surface-variant/70">
            انتقال خودکار به صفحه ورود در {countdown} ثانیه دیگر...
          </p>
          <Link to="/login" className="btn btn-primary btn-block no-underline mt-1">
            ورود به حساب کاربری
          </Link>
        </div>
      ) : (
        <form
          id="registerForm"
          onSubmit={handleSubmit(onSubmit)}
          className="w-full flex flex-col gap-4"
          noValidate
        >
          {apiError && (
            <div
              className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 p-3.5 flex gap-2.5 text-sm leading-relaxed"
              role="alert"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden />
              <span>{apiError}</span>
            </div>
          )}

          <FormInput
            id="fullName"
            label="نام کامل"
            placeholder="نام خود را وارد کنید"
            register={register("fullName", {
              required: "نام کامل الزامی است",
              minLength: { value: 3, message: "نام حداقل باید ۳ کاراکتر باشد" },
            })}
            error={errors.fullName?.message}
          />

          <FormInput
            id="username"
            label="نام کاربری"
            dir="ltr"
            placeholder="example_username"
            icon={User}
            register={register("username", {
              required: "نام کاربری الزامی است",
              minLength: { value: 3, message: "نام کاربری حداقل باید ۳ کاراکتر باشد" },
              pattern: {
                value: /^[a-zA-Z0-9_.-]+$/,
                message: "فقط حروف انگلیسی، اعداد، نقطه و خط تیره مجاز است",
              },
            })}
            error={errors.username?.message}
          />

          <FormInput
            id="phoneNumber"
            label="شماره موبایل"
            type="tel"
            dir="ltr"
            placeholder="09123456789"
            icon={Smartphone}
            register={register("phoneNumber", {
              required: "شماره موبایل الزامی است",
              pattern: {
                value: /^09\d{9}$/,
                message: "یک شماره موبایل معتبر ۱۱ رقمی وارد کنید",
              },
            })}
            error={errors.phoneNumber?.message}
          />

          
          <div className="flex flex-col gap-1.5" id="gender-field">
            <span className="text-xs font-semibold text-on-surface-variant">
              جنسیت <span className="text-primary">*</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <label
                className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                  watch("gender") === "male"
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-white/10 bg-white/[0.04] text-white/80 hover:border-white/20"
                }`}
              >
                <input
                  type="radio"
                  value="male"
                  className="sr-only"
                  {...register("gender", {
                    required: "انتخاب جنسیت الزامی است",
                    validate: (v) =>
                      v === "male" || v === "female" || "انتخاب جنسیت الزامی است",
                  })}
                />
                آقا
              </label>
              <label
                className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                  watch("gender") === "female"
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-white/10 bg-white/[0.04] text-white/80 hover:border-white/20"
                }`}
              >
                <input
                  type="radio"
                  value="female"
                  className="sr-only"
                  {...register("gender", {
                    required: "انتخاب جنسیت الزامی است",
                    validate: (v) =>
                      v === "male" || v === "female" || "انتخاب جنسیت الزامی است",
                  })}
                />
                خانم
              </label>
            </div>
            {errors.gender?.message && (
              <p className="text-[11px] text-red-400" role="alert">
                {errors.gender.message}
              </p>
            )}
          </div>

          <PasswordInput
            id="password"
            label="رمز عبور"
            placeholder="••••••••"
            register={register("password", {
              required: "رمز عبور الزامی است",
              minLength: { value: 6, message: "رمز عبور باید حداقل ۶ کاراکتر باشد" },
            })}
            error={errors.password?.message}
          />

          <PasswordInput
            id="confirmPassword"
            label="تکرار رمز عبور"
            placeholder="••••••••"
            register={register("confirmPassword", {
              required: "تکرار رمز عبور الزامی است",
              validate: (value) =>
                value === passwordVal || "تکرار رمز عبور با رمز عبور اولیه مطابقت ندارد",
            })}
            error={errors.confirmPassword?.message}
          />

          <div className="flex flex-col gap-1">
            <label className="custom-checkbox flex items-start gap-3 cursor-pointer">
              <input
                id="terms"
                type="checkbox"
                {...register("terms", {
                  required: "پذیرش قوانین برای ثبت‌نام الزامی است",
                })}
                className="mt-1 h-5 w-5 accent-[var(--color-primary,#FF6A00)]"
              />
              <span className="text-sm text-on-surface-variant leading-snug font-medium">
                قوانین و شرایط FITOPIA را می‌پذیرم.
              </span>
            </label>
            {errors.terms && (
              <span className="field-error" role="alert">
                {errors.terms.message}
              </span>
            )}
          </div>

          <div className="pt-1">
            <SubmitButton label="register" loading={isLoading} disabled={!isValid}>
              ثبت‌نام
            </SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
