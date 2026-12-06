import React from "react";
import { Shield, Zap } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

/**
 * Focused auth shell — raised card on design-system canvas.
 */
export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="relative min-h-dvh w-full flex items-center justify-center px-4 py-8 selection:bg-[rgba(255,138,36,0.25)] bg-[var(--fx-bg)]">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.12),_transparent_60%)]"
      />
      <main className="w-full max-w-md relative z-10">
        <div className="rounded-[20px] border border-[var(--fx-border)] bg-[var(--fx-surface-2)] p-6 sm:p-8 flex flex-col shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
          <div className="mb-6 flex flex-col items-center text-center select-none">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,var(--fx-brand-light),var(--fx-brand))] text-[var(--fx-text-on-brand)] text-lg font-black shadow-[0_8px_20px_rgba(255,138,36,0.35)]">
              f
            </span>
            <span className="mt-3 text-xl tracking-tight text-[var(--fx-brand)] font-black font-vazir">
              FITOPIA
            </span>
            <div className="h-1 w-9 bg-[var(--fx-brand)] mt-2 rounded-full" />
            {title && (
              <h1 className="fx-page-title mt-5 font-bold text-[var(--fx-text)]">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="mt-2 text-sm text-[var(--fx-text-2)] leading-relaxed max-w-xs">
                {subtitle}
              </p>
            )}
          </div>

          <div className="w-full">{children}</div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3 text-[var(--fx-text-3)]">
          <div className="flex items-center gap-2">
            <Shield size={15} className="text-[var(--fx-brand-light)]" aria-hidden />
            <span className="text-xs font-semibold">امنیت تضمین‌شده</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap size={15} className="text-[var(--fx-brand)]" aria-hidden />
            <span className="text-xs font-semibold">دسترسی آنی</span>
          </div>
        </div>
      </main>
    </div>
  );
}
