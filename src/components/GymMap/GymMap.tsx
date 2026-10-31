/**
 * Nearby gyms map — Neshan MapLibre + markers + collapsible nearby panel
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import maplibregl from "@neshan-maps-platform/maplibre-sdk";
import "@neshan-maps-platform/maplibre-sdk/style.css";
import {
  MapPin,
  RefreshCcw,
  Crosshair,
  AlertCircle,
  ChevronUp,
  List,
  Search,
  X,
  Star,
} from "lucide-react";
import { useUserLocation } from "../../hooks/useUserLocation";
import { useNearbyGyms } from "../../hooks/useNearbyGyms";
import type { Gym } from "../../types/gym";
import { NESHAN_API_KEY, NESHAN_MAP_STYLE } from "../../config";
import GymListView from "./GymListView";
import "./styles.css";

function gymPinHtml(gym: Gym, highlighted: boolean): string {
  const popular = gym.is_popular;
  const fill = highlighted ? "#FF8A4C" : "#FF6A00";
  return `
    <div class="gym-pin ${popular ? "is-popular" : ""} ${highlighted ? "is-active" : ""}">
      <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M18 0C8.6 0 1 7.6 1 17c0 12.2 17 27 17 27s17-14.8 17-27C35 7.6 27.4 0 18 0z" fill="${fill}"/>
        <path d="M18 0C8.6 0 1 7.6 1 17c0 12.2 17 27 17 27s17-14.8 17-27C35 7.6 27.4 0 18 0z" stroke="#fff" stroke-width="2" fill="none" opacity="0.35"/>
        <circle cx="18" cy="16" r="6.5" fill="#fff"/>
        <circle cx="18" cy="16" r="3.2" fill="${popular ? "#FF6A00" : "#121216"}"/>
      </svg>
      ${popular ? '<span class="gym-pin-badge">★</span>' : ""}
    </div>`;
}

/** Gym data comes from the API and is injected via setHTML — always escape it. */
function esc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Normalize Persian/Arabic variants and digits so search matches either spelling. */
function normalizeFa(v: string): string {
  return v
    .toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .trim();
}

function userDotHtml(): string {
  return `<div class="user-dot-wrap"><div class="user-dot-pulse"></div><div class="user-dot"></div></div>`;
}

function popupHtml(gym: Gym): string {
  const score =
    typeof gym.popularity_score === "number" && Number.isFinite(gym.popularity_score)
      ? gym.popularity_score.toFixed(1)
      : "";
  const img = gym.cover_image
    ? `<img src="${esc(gym.cover_image)}" alt="" class="fgp__img" loading="lazy" onerror="this.style.display='none'"/>`
    : `<div class="fgp__img fgp__img--ph"></div>`;
  return `
    <div class="fgp" dir="rtl">
      <div class="fgp__cover">
        ${img}
        <div class="fgp__cover-fade"></div>
        ${gym.is_popular ? '<span class="fgp__badge">محبوب</span>' : ""}
        ${score ? `<span class="fgp__score">★ ${score}</span>` : ""}
      </div>
      <div class="fgp__body">
        <h3 class="fgp__name">${esc(gym.name)}</h3>
        ${gym.address ? `<p class="fgp__row"><span>${esc(gym.address)}</span></p>` : ""}
        ${gym.working_hours ? `<p class="fgp__row"><span>${esc(gym.working_hours)}</span></p>` : ""}
        ${gym.phone ? `<p class="fgp__row"><span dir="ltr">${esc(gym.phone)}</span></p>` : ""}
        <div class="fgp__actions">
          <button type="button" class="fgp__cta" data-gym-id="${esc(gym.id)}">مشاهده باشگاه</button>
          ${gym.phone ? `<a href="tel:${esc(String(gym.phone).replace(/\s/g, ""))}" class="fgp__call">تماس</a>` : ""}
        </div>
      </div>
    </div>`;
}

export default function GymMap() {
  const navigate = useNavigate();
  const {
    location,
    loading: locLoading,
    error: locError,
    retry: retryLocation,
    isFallback,
  } = useUserLocation();

  const { gyms, loading: gymsLoading, error: gymsError, refetch } = useNearbyGyms(
    location.lat,
    location.lon,
  );

  // Hidden by default — user opens when needed
  const [panel, setPanel] = useState<"collapsed" | "half" | "full">("collapsed");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const gymMarkersRef = useRef<Map<number, maplibregl.Marker>>(new Map());
  const accuracySourceId = "user-accuracy";

  // Only filters the API data actually supports: name/address text + is_popular
  const visibleGyms = useMemo(() => {
    const q = normalizeFa(query);
    return gyms.filter((g) => {
      if (onlyPopular && !g.is_popular) return false;
      if (!q) return true;
      return normalizeFa(`${g.name ?? ""} ${g.address ?? ""}`).includes(q);
    });
  }, [gyms, query, onlyPopular]);
  const hasFilters = query.trim() !== "" || onlyPopular;
  const clearFilters = () => {
    setQuery("");
    setOnlyPopular(false);
  };

  const center = useMemo(
    (): [number, number] => [location.lon, location.lat],
    [location.lat, location.lon],
  );

  const handleRetry = () => {
    retryLocation();
    refetch();
  };

  const handleLocate = () => {
    retryLocation();
    const map = mapRef.current;
    if (map) {
      map.flyTo({ center, zoom: 14, essential: true });
    }
  };

  const onSelectGym = useCallback(
    (gym: Gym) => {
      setSelectedId(gym.id);
      if (panel === "collapsed") setPanel("half");
      const map = mapRef.current;
      if (
        map &&
        Number.isFinite(gym.latitude) &&
        Number.isFinite(gym.longitude) &&
        !(gym.latitude === 0 && gym.longitude === 0)
      ) {
        map.flyTo({
          center: [gym.longitude, gym.latitude],
          zoom: Math.max(map.getZoom(), 15),
          essential: true,
        });
        const marker = gymMarkersRef.current.get(gym.id);
        if (marker && !marker.getPopup()?.isOpen()) marker.togglePopup();
      }
    },
    [panel],
  );

  const openPanel = () => setPanel("half");
  const closePanel = () => setPanel("collapsed");
  const expandPanel = () => setPanel((p) => (p === "half" ? "full" : "half"));

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    if (!NESHAN_API_KEY) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: NESHAN_MAP_STYLE,
      center,
      zoom: 14,
      minZoom: 4,
      maxZoom: 20,
      trackResize: true,
      apiKey: NESHAN_API_KEY,
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "bottom-left",
    );

    map.on("error", () => {
      // Tile hiccups after load are non-fatal; only surface failures before the first render
      if (!map.loaded()) setMapError("بارگذاری نقشه با خطا مواجه شد.");
    });

    map.on("load", () => {
      setMapReady(true);
      setMapError(null);
      if (!map.getSource(accuracySourceId)) {
        map.addSource(accuracySourceId, {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: { type: "Point", coordinates: center },
            properties: {},
          },
        });
        map.addLayer({
          id: "user-accuracy-circle",
          type: "circle",
          source: accuracySourceId,
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10, 20,
              14, 60,
              16, 100,
            ],
            "circle-color": "#FF6A00",
            "circle-opacity": 0.08,
            "circle-stroke-width": 1,
            "circle-stroke-color": "#FF6A00",
            "circle-stroke-opacity": 0.35,
          },
        });
      }
    });

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      const btn = t?.closest?.("[data-gym-id]") as HTMLElement | null;
      if (!btn) return;
      const id = btn.getAttribute("data-gym-id");
      if (id) navigate(`/gym/${id}`);
    };
    containerRef.current.addEventListener("click", onClick);

    mapRef.current = map;

    return () => {
      containerRef.current?.removeEventListener("click", onClick);
      userMarkerRef.current?.remove();
      gymMarkersRef.current.forEach((m) => m.remove());
      gymMarkersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [NESHAN_API_KEY]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = window.setTimeout(() => map.resize(), 280);
    return () => window.clearTimeout(t);
  }, [panel]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userMarkerRef.current) {
      const el = document.createElement("div");
      el.className = "user-location-marker";
      el.innerHTML = userDotHtml();
      userMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat(center)
        .setPopup(
          new maplibregl.Popup({ offset: 12, closeButton: false }).setHTML(
            `<div dir="rtl" style="text-align:center;font-size:13px;font-family:Vazirmatn,sans-serif">
              <strong>${isFallback ? "موقعیت تقریبی (تهران)" : "موقعیت شما"}</strong>
              <div dir="ltr" style="opacity:.7;font-size:11px;margin-top:4px">
                ${location.lat.toFixed(5)}, ${location.lon.toFixed(5)}
              </div>
            </div>`,
          ),
        )
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat(center);
    }

    const src = map.getSource(accuracySourceId) as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: "Feature",
        geometry: { type: "Point", coordinates: center },
        properties: {},
      });
    }

    map.easeTo({ center, duration: 600 });
  }, [center, isFallback, location.lat, location.lon]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nextIds = new Set<number>();

    for (const gym of visibleGyms) {
      if (
        !Number.isFinite(gym.latitude) ||
        !Number.isFinite(gym.longitude) ||
        (gym.latitude === 0 && gym.longitude === 0)
      ) {
        continue;
      }
      nextIds.add(gym.id);
      const highlighted = selectedId === gym.id;
      let marker = gymMarkersRef.current.get(gym.id);

      if (!marker) {
        const el = document.createElement("div");
        el.className = "gym-pin-marker";
        el.innerHTML = gymPinHtml(gym, highlighted);
        el.style.cursor = "pointer";
        el.setAttribute("role", "button");
        el.setAttribute("tabindex", "0");
        el.setAttribute("aria-label", `باشگاه ${gym.name}`);
        const activate = (ev: Event) => {
          ev.stopPropagation();
          // Keep the sheet as the user left it so the popup stays visible on small screens
          setSelectedId(gym.id);
          const m = mapRef.current;
          const mk = gymMarkersRef.current.get(gym.id);
          if (m) m.flyTo({ center: [gym.longitude, gym.latitude], zoom: Math.max(m.getZoom(), 15), essential: true });
          if (mk && !mk.getPopup()?.isOpen()) mk.togglePopup();
        };
        el.addEventListener("click", activate);
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            activate(ev);
          }
        });

        marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat([gym.longitude, gym.latitude])
          .setPopup(
            new maplibregl.Popup({
              offset: 28,
              maxWidth: "300px",
              className: "fitopia-gym-popup",
              closeButton: true,
            }).setHTML(popupHtml(gym)),
          )
          .addTo(map);

        gymMarkersRef.current.set(gym.id, marker);
      } else {
        marker.setLngLat([gym.longitude, gym.latitude]);
        const el = marker.getElement();
        if (el) el.innerHTML = gymPinHtml(gym, highlighted);
      }
    }

    for (const [id, marker] of [...gymMarkersRef.current.entries()]) {
      if (!nextIds.has(id)) {
        marker.remove();
        gymMarkersRef.current.delete(id);
      }
    }
  }, [visibleGyms, selectedId]);

  const missingKey = !NESHAN_API_KEY;

  return (
    <div className={`gym-map-shell panel-${panel}`}>
      {locLoading ? (
        <div className="gym-map-loading">
          <div className="fitopia-loader-ring" aria-label="در حال دریافت موقعیت" />
          <p className="text-sm font-bold text-white">در حال دریافت موقعیت…</p>
        </div>
      ) : null}

      <div className="gym-map-canvas">
        {missingKey ? (
          <div className="gym-map-loading">
            <AlertCircle className="text-amber-400" size={28} aria-hidden />
            <p className="text-sm font-bold text-white text-center px-4">
              کلید API نشان تنظیم نشده است
            </p>
            <p className="text-xs text-white/60 text-center px-6 max-w-sm">
              مقدار <code className="text-primary">VITE_NESHAN_API_KEY</code> را در
              فایل <code>.env</code> بگذارید.
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="gym-map neshan-map" />
        )}

        {!missingKey && !mapReady && !mapError && !locLoading ? (
          <div className="gym-map-loading" aria-busy="true">
            <div className="fitopia-loader-ring" aria-label="در حال بارگذاری نقشه" />
            <p className="text-sm font-bold text-white">در حال بارگذاری نقشه…</p>
          </div>
        ) : null}

        {mapError ? (
          <div className="gym-map-loading" role="alert">
            <AlertCircle className="text-amber-400" size={28} aria-hidden />
            <p className="text-sm font-bold text-white text-center px-4">{mapError}</p>
            <button type="button" className="gym-map-btn" onClick={() => window.location.reload()}>
              <RefreshCcw size={15} aria-hidden /> تلاش مجدد
            </button>
          </div>
        ) : null}

        <div className="gym-map-top">
          <div className="gym-map-status">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-extrabold text-white">نقشه باشگاه‌ها</h1>
                <p className="hidden sm:block mt-0.5 text-[11px] text-white/50">
                  باشگاه‌های نزدیک را روی نقشه ببینید و جزئیاتشان را باز کنید.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-primary">
                <MapPin size={12} aria-hidden />
                {isFallback ? "تقریبی (تهران)" : "موقعیت شما"}
              </span>
            </div>

            <div className="gym-map-search">
              <Search size={16} className="gym-map-search__icon" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجوی نام یا آدرس باشگاه"
                aria-label="جستجوی باشگاه‌های نزدیک"
                className="gym-map-search__input"
                enterKeyHint="search"
                autoComplete="off"
              />
              {query ? (
                <button type="button" className="gym-map-search__clear" onClick={() => setQuery("")} aria-label="پاک کردن جستجو">
                  <X size={14} aria-hidden />
                </button>
              ) : null}
            </div>

            <div className="gym-map-filters" role="group" aria-label="فیلترها">
              <button
                type="button"
                className={`gym-map-chip ${onlyPopular ? "is-on" : ""}`}
                aria-pressed={onlyPopular}
                onClick={() => setOnlyPopular((v) => !v)}
              >
                <Star size={12} aria-hidden /> محبوب‌ها
              </button>
              {hasFilters ? (
                <button type="button" className="gym-map-chip gym-map-chip--clear" onClick={clearFilters}>
                  <X size={12} aria-hidden /> پاک کردن فیلترها
                </button>
              ) : null}
              <span className="gym-map-count" aria-live="polite">
                {gymsLoading
                  ? "جستجوی باشگاه‌های نزدیک…"
                  : hasFilters
                    ? `${visibleGyms.length.toLocaleString("fa-IR")} از ${gyms.length.toLocaleString("fa-IR")} باشگاه`
                    : `${gyms.length.toLocaleString("fa-IR")} باشگاه نزدیک`}
              </span>
            </div>

            {locError || gymsError ? (
              <p className="mt-1.5 flex items-start gap-1 text-[11px] text-amber-200/90" role="status">
                <AlertCircle size={12} className="shrink-0 mt-0.5" aria-hidden />
                <span className="flex-1">{locError || gymsError}</span>
                <button type="button" className="gym-map-link" onClick={handleRetry}>تلاش مجدد</button>
              </p>
            ) : null}
          </div>
        </div>

        <div className="gym-map-fabs">
          <button
            type="button"
            onClick={handleLocate}
            className="gym-map-fab gym-map-fab--primary"
            aria-label="موقعیت من"
            disabled={missingKey}
          >
            <Crosshair size={18} aria-hidden />
          </button>
          <button
            type="button"
            onClick={handleRetry}
            className="gym-map-fab"
            aria-label="بروزرسانی"
          >
            <RefreshCcw size={17} aria-hidden />
          </button>
          {panel === "collapsed" ? (
            <button
              type="button"
              onClick={openPanel}
              className="gym-map-fab gym-map-fab--list"
              aria-label="باشگاه‌های نزدیک"
            >
              <List size={17} aria-hidden />
            </button>
          ) : null}
        </div>
      </div>

      {/* Collapsed = only a thin open chip; expanded = sheet */}
      {panel === "collapsed" ? (
        <button
          type="button"
          className="nearby-chip"
          onClick={openPanel}
          aria-label="باز کردن باشگاه‌های نزدیک"
        >
          <span className="nearby-chip__grip" />
          <span className="nearby-chip__label">
            باشگاه‌های نزدیک
            {!gymsLoading && gyms.length > 0
              ? ` · ${visibleGyms.length.toLocaleString("fa-IR")}`
              : ""}
          </span>
          <ChevronUp size={16} aria-hidden />
        </button>
      ) : (
        <section
          className={`nearby-panel nearby-panel--${panel}`}
          aria-label="باشگاه‌های نزدیک"
        >
          <div className="nearby-panel__handle-row">
            <button
              type="button"
              className="nearby-panel__handle"
              onClick={closePanel}
              aria-label="بستن پنل"
            >
              <span className="nearby-panel__grip" />
            </button>
            <div className="nearby-panel__head">
              <button
                type="button"
                onClick={expandPanel}
                className="nearby-panel__chev"
                aria-label={panel === "full" ? "کوچک کردن" : "بزرگ کردن"}
              >
                <ChevronUp
                  size={18}
                  className={panel === "full" ? "rotate-180" : ""}
                  aria-hidden
                />
              </button>
              <div className="min-w-0 flex-1 text-right">
                <h2 className="text-sm font-extrabold text-white">باشگاه‌های نزدیک</h2>
                <p className="text-[11px] text-white/40">
                  {gymsLoading
                    ? "در حال بارگذاری…"
                    : `${visibleGyms.length.toLocaleString("fa-IR")} مورد`}
                </p>
              </div>
              <button
                type="button"
                className="nearby-panel__close"
                onClick={closePanel}
                aria-label="بستن"
              >
                بستن
              </button>
            </div>
          </div>

          <div className="nearby-panel__body">
            <GymListView
              gyms={visibleGyms}
              loading={gymsLoading}
              filtered={hasFilters && gyms.length > 0}
              onClearFilters={clearFilters}
              error={gymsError}
              onRetry={handleRetry}
              onSelectGym={onSelectGym}
              selectedId={selectedId}
            />
          </div>
        </section>
      )}
    </div>
  );
}
