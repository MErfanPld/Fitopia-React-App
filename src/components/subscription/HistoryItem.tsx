import { CheckCircle2, Clock, XCircle, Coins } from "lucide-react";
import type { SubscriptionHistoryItem } from "../../types/subscription";
import { formatPersianDate, formatPersianNumber } from "../../utils/formatting";

interface HistoryItemProps {
  item: SubscriptionHistoryItem;
  isActive?: boolean;
}

const STATUS: Record<
  string,
  { label: string; className: string; Icon: typeof CheckCircle2 }
> = {
  active: {
    label: "فعال",
    className: "bg-[var(--fx-brand)]/15 text-[var(--fx-brand-light)] border-[var(--fx-brand)]/35",
    Icon: CheckCircle2,
  },
  reserved: {
    label: "رزروشده",
    className: "bg-[var(--fx-surface-raised)] text-[var(--fx-text-tertiary)] border-[var(--fx-border-default)]",
    Icon: Clock,
  },
  expired: {
    label: "منقضی",
    className: "bg-[var(--fx-warn-soft)] text-[var(--fx-warn)] border-[rgba(255,179,92,0.35)]",
    Icon: Clock,
  },
  cancelled: {
    label: "لغوشده",
    className: "bg-[var(--fx-danger-soft)] text-[var(--fx-danger)] border-[rgba(255,138,128,0.35)]",
    Icon: XCircle,
  },
};

export default function HistoryItem({ item, isActive = false }: HistoryItemProps) {
  const status = STATUS[item.status] || STATUS.expired;
  const Icon = status.Icon;
  const paid = item.paid_amount ?? 0;
  const discount = item.discount_applied ?? 0;

  return (
    <article
      className={`rounded-2xl border bg-[var(--fx-surface-2)] p-4 sm:p-5 transition-opacity ${
        item.status === "active"
          ? "border-primary/30"
          : "border-[var(--fx-border)] opacity-90"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-right flex-1">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <h3 className="text-sm font-extrabold text-white leading-snug">
              {item.plan_name || "اشتراک"}
            </h3>
            {isActive || item.is_active ? (
              <span className="text-[10.5px] font-bold text-primary">فعلی</span>
            ) : null}
          </div>
          <p className="mt-1 text-[10.5px] text-white/60" dir="ltr">
            {formatPersianDate(item.start_date)} — {formatPersianDate(item.end_date)}
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold ${status.className}`}
        >
          <Icon size={12} aria-hidden />
          {status.label}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl bg-black/25 px-2.5 py-2">
          <p className="text-[10.5px] text-white/60">پرداخت‌شده</p>
          <p className="text-xs font-bold text-white tabular-nums mt-0.5">
            {paid === 0 ? (
              "رایگان"
            ) : (
              <>
                {formatPersianNumber(paid)}
                <span className="text-[10.5px] font-medium text-white/60"> تومان</span>
              </>
            )}
          </p>
        </div>
        <div className="rounded-xl bg-black/25 px-2.5 py-2">
          <p className="text-[10.5px] text-white/60">اعتبار</p>
          <p className="text-xs font-bold text-white tabular-nums mt-0.5 inline-flex items-center gap-1">
            <Coins size={11} className="text-primary" aria-hidden />
            {formatPersianNumber(item.tokens_remaining ?? 0)}
            <span className="text-[10.5px] font-medium text-white/60">
              /{formatPersianNumber(item.tokens_total ?? 0)}
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-black/25 px-2.5 py-2">
          <p className="text-[10.5px] text-white/60">مصرف</p>
          <p className="text-xs font-bold text-white tabular-nums mt-0.5">
            {formatPersianNumber(item.tokens_used ?? 0)}
          </p>
        </div>
        <div className="rounded-xl bg-black/25 px-2.5 py-2">
          <p className="text-[10.5px] text-white/60">تخفیف</p>
          <p className="text-xs font-bold text-white tabular-nums mt-0.5">
            {discount > 0 ? formatPersianNumber(discount) : "—"}
          </p>
        </div>
      </div>
    </article>
  );
}
