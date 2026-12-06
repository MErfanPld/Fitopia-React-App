// src/components/TokenCard.tsx
/**
 * @file TokenCard.tsx
 * @description Renders the user's available credit balance for active booking,
 * styled within a floating virtual card with 3D mouse parallax tilt simulation.
 */

import { useState, useEffect, useRef } from "react";
import { Award, Loader2, AlertCircle } from "lucide-react";
import { useTokens } from "../hooks/useTokens";

export function TokenCard() {
  const { activeCount, loading, error, refetch, purchaseToken } = useTokens();
  const [isPurchasing, setIsPurchasing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (cardRef.current) {
        const x = (window.innerWidth / 2 - e.clientX) / 60;
        const y = (window.innerHeight / 2 - e.clientY) / 60;
        cardRef.current.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${y}deg)`;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  const handleRecharge = async () => {
    setIsPurchasing(true);
    try {
      const newToken = await purchaseToken();
      if (newToken) {
        alert("🎉 پرداخت با موفقیت انجام شد! یک اعتبار جدید به موجودی شما افزوده شد.");
      } else {
        alert("❌ خطا در پرداخت. لطفاً مجدداً تلاش کنید.");
      }
    } catch (err) {
      alert("❌ خطا در پرداخت. لطفاً مجدداً تلاش کنید.");
    } finally {
      setIsPurchasing(false);
    }
  };

  if (loading) {
    return (
      <section className="mt-8 fade-in-up select-none" style={{ animationDelay: "0.2s" }}>
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
          <div className="flex justify-between items-center">
            <div className="text-right">
              <p className="font-label-sm text-on-surface-variant/60">اعتبار باقی‌مانده</p>
              <div className="flex items-center gap-2 mt-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-on-surface-variant/80">در حال بارگذاری...</span>
              </div>
            </div>
            <div className="bg-primary/10 p-4 rounded-xl">
              <Award className="w-10 h-10 text-primary/50" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mt-8 fade-in-up select-none" style={{ animationDelay: "0.2s" }}>
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden border border-[rgba(255,138,128,0.35)]">
          <div className="flex justify-between items-center">
            <div className="text-right">
              <p className="font-label-sm text-[var(--fx-danger)]">خطا در دریافت اعتبار</p>
              <div className="flex items-center gap-2 mt-2">
                <AlertCircle className="w-5 h-5 text-[var(--fx-danger)]" />
                <span className="text-on-surface-variant/80 text-sm">{error}</span>
              </div>
              <button
                onClick={refetch}
                className="mt-3 text-primary text-sm hover:underline"
              >
                تلاش مجدد
              </button>
            </div>
            <div className="bg-[var(--fx-danger-soft)] p-4 rounded-xl">
              <Award className="w-10 h-10 text-[var(--fx-danger)]" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mt-8 fade-in-up select-none" style={{ animationDelay: "0.2s" }} id="token-card-section">
      <div
        ref={cardRef}
        className="amber-glow-border float-anim transition-transform duration-100 ease-out"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-primary/20 blur-3xl rounded-full" />

          <div className="flex justify-between items-center relative z-10">
            <div className="text-right">
              <p className="font-label-sm text-on-surface-variant/60">اعتبار باقی‌مانده</p>
              <h3 className="font-display-lg text-display-lg text-primary mt-2">{activeCount}</h3>
              <p className="font-body-md text-on-surface-variant/80 mt-1">
                {activeCount === 0 ? "هیچ اعتبار فعالی ندارید" : "برای رزرو باشگاه‌ها"}
              </p>
            </div>

            <div className="bg-primary/10 p-4 rounded-xl flex items-center justify-center text-primary">
              <Award className="w-10 h-10 animate-pulse" />
            </div>
          </div>

          <button
            onClick={handleRecharge}
            disabled={isPurchasing}
            className="w-full mt-6 py-3 bg-gradient-to-r from-[var(--fx-brand)] to-[var(--fx-brand-light)] text-on-primary font-bold rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-transform cursor-pointer hover:brightness-110 relative z-10 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPurchasing ? (
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                در حال پرداخت...
              </div>
            ) : (
              "افزودن شارژ"
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
