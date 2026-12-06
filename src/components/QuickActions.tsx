/**
 * Compact discovery shortcuts — marketplace style, real routes only.
 */

import { Building2, MapPinned, CreditCard, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";

const actions = [
  { to: "/gym/all", label: "باشگاه‌ها", icon: Building2 },
  { to: "/gym-map", label: "نقشه", icon: MapPinned },
  { to: "/subscriptions", label: "اشتراک", icon: CreditCard },
  { to: "/gym-access/tokens", label: "اعتبار", icon: Wallet },
] as const;

export function QuickActions() {
  const navigate = useNavigate();

  return (
    <section aria-label="میانبرها" className="w-full">
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
        {actions.map(({ to, label, icon: Icon }) => (
          <button
            key={to}
            type="button"
            onClick={() => navigate(to)}
            className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] px-1.5 py-3 min-h-[4.25rem] active:scale-[0.97] transition-transform"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-[var(--fx-brand-light)]">
              <Icon size={18} strokeWidth={1.9} aria-hidden />
            </span>
            <span className="text-[10.5px] font-semibold text-white/80 text-center leading-tight">
              {label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
