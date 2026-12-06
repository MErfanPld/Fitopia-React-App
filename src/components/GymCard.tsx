import { MapPin, Clock, ArrowLeft } from "lucide-react";
import { mediaUrl } from "../config";

export type GymGender = "women" | "men" | "both" | "unknown";

export type GymCardData = {
  id: number;
  name: string;
  address?: string | null;
  cover_image?: string | null;
  popularity_score?: number | null;
  is_popular?: boolean;
  working_hours?: string | null;
  phone?: string | null;
  description?: string | null;
  gender?: GymGender | string | null;
  is_open?: boolean | null;
  is_open_now?: boolean | null;
  distance_km?: number | null;
};

interface GymCardProps {
  gym: GymCardData;
  onClick?: () => void;
  compact?: boolean;
}

export function inferGymGender(gym: GymCardData): GymGender {
  const raw = (gym.gender || "").toString().toLowerCase().trim();
  if (["women", "female", "زن", "زنانه", "بانوان"].includes(raw)) return "women";
  if (["men", "male", "مرد", "مردانه", "آقایان"].includes(raw)) return "men";
  if (["both", "mixed", "مختلط", "جفت", "همگانی"].includes(raw)) return "both";

  const hay = `${gym.name || ""} ${gym.description || ""}`;
  const women = /زنانه|بانوان|خواهران|ladies|women|female/i.test(hay);
  const men = /مردانه|آقایان|برادران|\bmen\b|male only/i.test(hay);
  if (women && !men) return "women";
  if (men && !women) return "men";
  return "both";
}

export function inferIsOpen(hours?: string | null, explicit?: boolean | null): boolean {
  if (typeof explicit === "boolean") return explicit;
  if (!hours || !hours.trim()) return true;
  const text = hours.trim();
  if (/24\s*ساعت|شبانه\s*روزی|۲۴\s*ساعت/i.test(text)) return true;
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  const nums = [...text.matchAll(/(\d{1,2})(?::(\d{2}))?/g)].map((m) => {
    const hour = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    return hour + min / 60;
  });
  if (nums.length < 2) return true;
  const open = nums[0];
  const close = nums[1];
  if (close <= open) return h >= open || h < close;
  return h >= open && h < close;
}

function genderText(g: GymGender): string {
  if (g === "women") return "بانوان";
  if (g === "men") return "آقایان";
  return "آقایان و بانوان";
}

export function GymCard({ gym, onClick, compact = true }: GymCardProps) {
  const cover = mediaUrl(gym.cover_image);
  const hours =
    gym.working_hours && gym.working_hours.trim().length > 0
      ? gym.working_hours.trim()
      : null;
  const address =
    gym.address && gym.address.trim().length > 0 ? gym.address.trim() : null;
  const gender = inferGymGender(gym);
  const genderLabel = genderText(gender);
  const isOpen =
    typeof gym.is_open_now === "boolean"
      ? gym.is_open_now
      : gym.is_open === false
        ? false
        : inferIsOpen(gym.working_hours, null);

  const distanceLabel =
    typeof gym.distance_km === "number"
      ? gym.distance_km < 1
        ? `${Math.round(gym.distance_km * 1000).toLocaleString("fa-IR")} متر فاصله`
        : `${gym.distance_km.toLocaleString("fa-IR", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })} کیلومتر فاصله`
      : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full overflow-hidden rounded-[var(--fx-radius-card)] border border-[var(--fx-border-default)]/60 bg-[var(--fx-surface)] text-right active:scale-[0.98] transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fx-accent)]"
    >
      <div
        className={`relative overflow-hidden bg-[var(--fx-surface-raised)] ${
          compact ? "aspect-[16/10]" : "aspect-[4/3]"
        }`}
      >
        {cover ? (
          <img
            src={cover}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--fx-surface-raised)] to-[var(--fx-canvas)]" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
      </div>

      <div className="space-y-1.5 px-3 pb-3 pt-2.5">
        <p className="fx-title line-clamp-1 font-extrabold tracking-tight">{gym.name}</p>

        {address ? (
          <p className="flex items-center justify-end gap-1 text-[10.5px] leading-snug text-[var(--fx-text-tertiary)]">
            <span className="line-clamp-1 min-w-0">{address}</span>
            <MapPin size={11} className="shrink-0 text-[var(--fx-text-tertiary)]" aria-hidden />
          </p>
        ) : null}

        {distanceLabel ? (
          <p className="flex items-center justify-end gap-1 text-[10.5px] font-semibold text-[var(--fx-text-tertiary)] tabular-nums">
            <span className="line-clamp-1">{distanceLabel}</span>
            <MapPin size={11} className="shrink-0 opacity-70" aria-hidden />
          </p>
        ) : null}

        <p className="flex items-center justify-end gap-1 text-[10.5px] text-[var(--fx-text-tertiary)]">
          <span className="line-clamp-1">
            {isOpen ? "باز است" : "بسته است"}
            {hours ? ` · ${hours}` : ""}
          </span>
          <Clock size={11} className="shrink-0 opacity-70" aria-hidden />
        </p>

        <div className="!mt-2.5 flex items-center justify-between gap-2">
          <span className="rounded-[var(--fx-radius-pill)] bg-[var(--fx-surface-raised)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fx-text-tertiary)]">
            {genderLabel}
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--fx-radius-pill)] bg-[var(--fx-surface-raised)] text-[var(--fx-text-tertiary)]">
            <ArrowLeft size={15} aria-hidden />
          </span>
        </div>
      </div>
    </button>
  );
}
