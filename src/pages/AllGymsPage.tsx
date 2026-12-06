/**
 * All Gyms — marketplace discovery
 * Filters only: همه | محبوب‌ترین | نزدیک‌ترین
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  X,
  MapPinned,
  AlertCircle,
  RefreshCw,
  Building2,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { GymCard } from "../components/GymCard";
import { useUserLocation } from "../hooks/useUserLocation";
import api from "../services/api";

export interface Gym {
  id: number;
  name: string;
  description?: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  cover_image: string;
  working_hours: string;
  rules?: string;
  instagram?: string;
  telegram?: string;
  website?: string;
  whatsapp?: string;
  popularity_score: number;
  is_popular: boolean;
  sports: number[];
  facilities: number[];
  gender?: string;
  is_open?: boolean;
}

/** Single filter row — only these three */
type ListFilter = "all" | "popular" | "nearest";

const FILTERS: { id: ListFilter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "popular", label: "محبوب‌ترین" },
  { id: "nearest", label: "نزدیک‌ترین" },
];

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

function GymCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)]"
      aria-hidden
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <div className="skeleton absolute inset-0 rounded-none" />
      </div>
      <div className="space-y-1.5 p-2.5">
        <div className="skeleton h-3.5 w-[75%] rounded-lg ms-auto" />
        <div className="skeleton h-2.5 w-full rounded-lg" />
        <div className="skeleton h-2.5 w-[55%] rounded-lg ms-auto" />
      </div>
    </div>
  );
}

function GymsLoadingState() {
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-live="polite"
      aria-label="در حال بارگذاری باشگاه‌ها"
    >
      <div className="flex flex-col items-center justify-center gap-3 py-2">
        <div className="fitopia-loader-ring" />
        <p className="text-sm font-semibold text-white/85">در حال بارگذاری باشگاه‌ها</p>
      </div>
      <div className="skeleton-stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <GymCardSkeleton key={i} index={i} />
        ))}
      </div>
    </div>
  );
}

export function AllGymsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { location } = useUserLocation();
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("q") || "");
  const [filter, setFilter] = useState<ListFilter>("all");

  const debouncedSearch = useDebouncedValue(searchTerm, 280);

  useEffect(() => {
    document.title =
      searchParams.get("access") === "mine"
        ? "FITOPIA | باشگاه‌های قابل دسترس"
        : "FITOPIA | باشگاه‌ها";
  }, [searchParams]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch.trim()) next.set("q", debouncedSearch.trim());
    else next.delete("q");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const accessMine = searchParams.get("access") === "mine";
  const sportParam = Number(searchParams.get("sport"));
  const sportId = Number.isInteger(sportParam) && sportParam > 0 ? sportParam : null;

  const loadGyms = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      // Real API: ?access=mine → only subscription-accessible gyms
      const path = accessMine ? "/gym/?access=mine" : "/gym/";
      const data = await api.get<Gym[]>(path);
      setGyms(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "خطا در بارگذاری باشگاه‌ها";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [accessMine]);

  useEffect(() => {
    loadGyms();
  }, [loadGyms]);

  const filteredGyms = useMemo(() => {
    let list = gyms.map((g) => {
      const distance_km =
        typeof g.latitude === "number" &&
        typeof g.longitude === "number" &&
        location?.lat &&
        location?.lon
          ? haversineKm(location.lat, location.lon, g.latitude, g.longitude)
          : null;
      return { ...g, distance_km };
    });

    // sports come from the API either as ids or as {id, name} objects
    const sportsOf = (g: Gym) => (Array.isArray(g.sports) ? (g.sports as unknown as Array<number | { id: number; name?: string }>) : []);
    if (sportId) {
      list = list.filter((g) => sportsOf(g).some((s) => (typeof s === "number" ? s : s?.id) === sportId));
    }

    const q = debouncedSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((g) => {
        const sportNames = sportsOf(g).map((s) => (typeof s === "number" ? "" : s?.name || "")).join(" ");
        const hay = `${g.name} ${g.address || ""} ${g.description || ""} ${sportNames}`.toLowerCase();
        return hay.includes(q);
      });
    }

    if (filter === "popular") {
      list = list.filter((g) => g.is_popular);
      list.sort((a, b) => (b.popularity_score || 0) - (a.popularity_score || 0));
    } else if (filter === "nearest") {
      list.sort((a, b) => {
        const da = a.distance_km ?? Number.POSITIVE_INFINITY;
        const db = b.distance_km ?? Number.POSITIVE_INFINITY;
        return da - db;
      });
    } else {
      // همه — محبوب‌ترها کمی بالاتر
      list.sort((a, b) => (b.popularity_score || 0) - (a.popularity_score || 0));
    }

    return list;
  }, [gyms, debouncedSearch, filter, location.lat, location.lon, sportId]);

  const sportName = useMemo(() => {
    if (!sportId) return null;
    for (const g of gyms) {
      const hit = (Array.isArray(g.sports) ? (g.sports as unknown as Array<number | { id: number; name?: string }>) : []).find((s) => typeof s !== "number" && s?.id === sportId);
      if (hit && typeof hit !== "number" && hit.name) return hit.name;
    }
    return null;
  }, [gyms, sportId]);

  const hasActiveFilters = Boolean(searchTerm.trim()) || filter !== "all";

  const clearFilters = () => {
    setSearchTerm("");
    setFilter("all");
  };

  return (
    <div className="min-h-dvh bg-[var(--fx-canvas)] text-right home-with-rail">
      <Header />

      <main className="relative z-10 home-shell home-pad pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3.5 sm:gap-4 lg:max-w-4xl xl:max-w-5xl">
          <div className="space-y-1 pt-1">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 text-right">
                <h1 className="fx-page-title font-extrabold tracking-tight">
                  باشگاه‌ها
                </h1>
                <p className="mt-0.5 text-xs text-white/60 sm:text-sm">
                  باشگاه مناسب خودت را پیدا کن
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/gym-map")}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-white/80 hover:bg-white/[0.07] transition-colors"
                aria-label="نقشه باشگاه‌ها"
              >
                <MapPinned size={16} className="text-primary" aria-hidden />
                <span className="hidden sm:inline">نقشه</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search
              size={18}
              className="pointer-events-none absolute top-1/2 end-3.5 -translate-y-1/2 text-white/60"
              aria-hidden
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              enterKeyHint="search"
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur(); // close the on-screen keyboard
              }}
              placeholder="جستجوی نام باشگاه، منطقه یا رشته..."
              className="field w-full min-h-[48px] rounded-2xl border border-white/10 bg-[var(--fx-surface-2)] pe-11 ps-11 text-sm text-white placeholder:text-white/60 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
              aria-label="جستجوی باشگاه"
            />
            {searchTerm ? (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute top-1/2 start-3 -translate-y-1/2 inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl text-white/50 hover:text-white"
                aria-label="پاک کردن جستجو"
              >
                <X size={16} aria-hidden />
              </button>
            ) : null}
          </div>

          {sportId ? (
            <div role="status" className="flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-[13px] font-semibold text-primary">
              <span className="truncate">باشگاه‌های رشته‌ی {sportName ?? "انتخاب‌شده"}</span>
              <button type="button" className="min-h-11 px-2 underline underline-offset-4" onClick={() => { const n = new URLSearchParams(searchParams); n.delete("sport"); setSearchParams(n, { replace: true }); }}>
                همهٔ باشگاه‌ها
              </button>
            </div>
          ) : null}

          {/* Only 3 filters */}
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5" role="tablist" aria-label="فیلتر باشگاه‌ها">
            {FILTERS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={filter === opt.id}
                onClick={() => setFilter(opt.id)}
                className={`shrink-0 whitespace-nowrap rounded-full px-4 min-h-9 text-xs font-semibold border transition-colors ${
                  filter === opt.id
                    ? "bg-primary text-black border-primary"
                    : "bg-white/[0.04] border-white/10 text-white/75"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {!loading && !error && (
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <p className="text-white/50">
                {filteredGyms.length > 0
                  ? `${filteredGyms.length} باشگاه`
                  : "نتیجه‌ای نیست"}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-primary/90 font-medium hover:text-primary"
                >
                  پاک کردن فیلترها
                </button>
              )}
            </div>
          )}

          {error && !loading && (
            <div className="rounded-2xl border border-[rgba(255,138,128,0.35)] bg-[var(--fx-danger-soft)] px-5 py-10 text-center space-y-3">
              <AlertCircle className="mx-auto h-9 w-9 text-[var(--fx-danger)]" aria-hidden />
              <p className="text-sm font-semibold text-white">خطا در بارگذاری</p>
              <p className="text-xs text-white/50 max-w-xs mx-auto">{error}</p>
              <button
                type="button"
                onClick={loadGyms}
                className="btn btn-primary mx-auto mt-1 inline-flex min-h-11 items-center gap-2 px-5 text-sm"
              >
                <RefreshCw size={16} aria-hidden />
                تلاش مجدد
              </button>
            </div>
          )}

          {loading && <GymsLoadingState />}

          {!loading && !error && filteredGyms.length === 0 && (
            <div className="rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] px-5 py-12 text-center space-y-3">
              <Building2
                className="mx-auto h-10 w-10 text-white/60"
                strokeWidth={1.5}
                aria-hidden
              />
              <p className="text-base font-bold text-white">باشگاهی پیدا نشد</p>
              <p className="text-sm text-white/50 leading-relaxed max-w-xs mx-auto">
                عبارت جستجو یا فیلتر را تغییر دهید و دوباره امتحان کنید.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn btn-primary mx-auto mt-2 min-h-11 px-5 text-sm"
                >
                  پاک کردن فیلترها
                </button>
              )}
            </div>
          )}

          {!loading && !error && filteredGyms.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {filteredGyms.map((gym) => (
                <GymCard
                  key={gym.id}
                  gym={gym}
                  compact
                  onClick={() => navigate(`/gym/${gym.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <BottomNavigation />
    </div>
  );
}
