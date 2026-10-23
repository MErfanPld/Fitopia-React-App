/**
 * Gym detail — tour hero, sport/coach sheets, share sheet, Persian phone, no prices.
 * Sport sheet opens for ALL sports (locked or unlocked).
 * Wired to real APIs: sports-access, coaches, schedule, gender, reviews.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowRight, Share2, MapPin, Clock, Star, Phone, Globe, Instagram,
  MessageCircle, Users, AlertCircle, ChevronLeft, ChevronRight, Check, Lock,
  Building2, RefreshCw, Navigation, Dumbbell, Send, Play, X, Copy, Link2,
} from "lucide-react";
import type { Gym, Sport } from "../hooks/useGymAPI";
import { BottomNavigation } from "../components/BottomNavigation";
import { useAuth } from "../context/AuthContext";
import { useGymAccess, dayOfWeekFa, formatTimeFa } from "../hooks/useGymAccess";
import Toast from "../components/Toast";
import { inferGymGender, type GymGender } from "../components/GymCard";
import { apiUrl, mediaUrl } from "../config";

function resolveMedia(src?: string | null): string | null {
  return mediaUrl(src);
}

function getYoutubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch { /* ignore */ }
  return null;
}

function getImageUrl(image: unknown): string | null {
  if (typeof image === "string") return resolveMedia(image);
  if (image && typeof image === "object" && "image" in image) {
    return resolveMedia((image as { image?: string }).image);
  }
  return null;
}

function toPersianDigits(input?: string | number | null): string {
  if (input == null) return "";
  const map: Record<string, string> = {
    "0": "۰", "1": "۱", "2": "۲", "3": "۳", "4": "۴",
    "5": "۵", "6": "۶", "7": "۷", "8": "۸", "9": "۹",
  };
  return String(input).replace(/[0-9]/g, (d) => map[d] ?? d);
}

function genderLabelFa(g: GymGender): string {
  if (g === "women") return "زنانه";
  if (g === "men") return "مردانه";
  return "آقایان و بانوان";
}

type CoachView = { id: number; name: string; specialty?: string; image?: string | null; bio?: string };

function normalizeCoach(raw: Record<string, unknown>, idx: number): CoachView {
  return {
    id: Number(raw.id ?? idx),
    name: String(raw.full_name ?? raw.name ?? raw.coach_name ?? "مربی"),
    specialty: typeof raw.specialty === "string" ? raw.specialty : undefined,
    image: resolveMedia((raw.image as string) ?? null),
    bio: typeof raw.bio === "string" ? raw.bio : undefined,
  };
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-[0.95rem] font-bold text-white tracking-tight">
      <span className="inline-block h-4 w-1 rounded-full bg-primary shrink-0" aria-hidden />
      {children}
    </h2>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/[0.08] bg-[#121216] p-4 sm:p-5 ${className}`}>
      {children}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="min-h-dvh bg-[#07070A] home-with-rail" aria-busy="true">
      <div className="home-shell home-pad pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto max-w-3xl space-y-5 pb-28">
          <div className="skeleton aspect-[16/10] w-full rounded-2xl" />
          <div className="skeleton h-12 w-full rounded-2xl" />
          <div className="skeleton h-32 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

function BottomSheet({
  open, onClose, title, children, z = 60,
}: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; z?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev || "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 flex items-end justify-center sm:items-center" style={{ zIndex: z }} role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#121216] shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/[0.06] bg-[#121216]/95 px-4 py-3.5">
          <button type="button" onClick={onClose} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-white/70" aria-label="بستن">
            <X size={20} aria-hidden />
          </button>
          <h3 className="min-w-0 flex-1 truncate text-center text-base font-bold text-white">{title}</h3>
          <span className="w-10" aria-hidden />
        </div>
        <div className="p-4 pb-8">{children}</div>
      </div>
    </div>
  );
}
