/**
 * Home mini-map — Neshan MapLibre tiles + user + nearby gym pins.
 */

import { useEffect, useMemo, useRef } from "react";
import { ChevronLeft, MapPin, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import maplibregl from "@neshan-maps-platform/maplibre-sdk";
import "@neshan-maps-platform/maplibre-sdk/style.css";
import { useUserLocation } from "../hooks/useUserLocation";
import { useNearbyGyms } from "../hooks/useNearbyGyms";
import { NESHAN_API_KEY, NESHAN_MAP_STYLE } from "../config";

export function NearbyGymsMap() {
  const navigate = useNavigate();
  const { location, loading: locLoading } = useUserLocation();
  const { gyms, loading: gymsLoading } = useNearbyGyms(location.lat, location.lon);
  const loading = locLoading || gymsLoading;
  const count = gyms?.length ?? 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const center = useMemo(
    (): [number, number] => [location.lon, location.lat],
    [location.lat, location.lon],
  );

  const pins = useMemo(
    () =>
      (gyms || [])
        .filter((g) => typeof g.latitude === "number" && typeof g.longitude === "number")
        .slice(0, 12),
    [gyms],
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !NESHAN_API_KEY) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: NESHAN_MAP_STYLE,
      center,
      zoom: 13,
      interactive: false,
      attributionControl: false,
      trackResize: true,
      apiKey: NESHAN_API_KEY,
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [NESHAN_API_KEY]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.easeTo({ center, duration: 400 });

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const userEl = document.createElement("div");
    userEl.innerHTML = `<div style="width:14px;height:14px;border-radius:50%;background:var(--fx-brand);border:2px solid var(--fx-white);box-shadow:0 0 0 4px var(--fx-accent-soft)"></div>`;
    markersRef.current.push(
      new maplibregl.Marker({ element: userEl, anchor: "center" }).setLngLat(center).addTo(map),
    );

    for (const g of pins) {
      const el = document.createElement("div");
      el.innerHTML = `<div style="width:10px;height:10px;border-radius:50%;background:var(--fx-brand-light);border:2px solid var(--fx-canvas);box-shadow:0 0 8px var(--fx-warn-soft)"></div>`;
      markersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([g.longitude, g.latitude])
          .addTo(map),
      );
    }

    map.resize();
  }, [center, pins]);

  return (
    <section className="space-y-3" id="nearby-gyms-map" aria-label="نقشه باشگاه‌های نزدیک">
      <button
        type="button"
        onClick={() => navigate("/gym-map")}
        className="relative w-full overflow-hidden rounded-[20px] border border-[var(--fx-border)] text-right min-h-[11.5rem] sm:min-h-[13rem] active:scale-[0.99] transition-transform"
      >
        <div className="absolute inset-0 z-0 pointer-events-none">
          {NESHAN_API_KEY ? (
            <div ref={containerRef} className="h-full w-full neshan-map" />
          ) : (
            <div className="flex h-full min-h-[11.5rem] items-center justify-center gap-2 bg-[var(--fx-surface-2)] text-[var(--fx-text-2)] text-xs px-4">
              <AlertCircle size={14} aria-hidden />
              کلید نشان تنظیم نشده
            </div>
          )}
        </div>

        <div className="absolute inset-0 z-10 bg-gradient-to-t from-[var(--fx-bg)] via-[var(--fx-bg)]/50 to-transparent pointer-events-none" />

        <div className="relative z-20 flex h-full min-h-[11.5rem] sm:min-h-[13rem] flex-col justify-end p-4">
          {loading ? (
            <p className="text-xs text-[var(--fx-text-2)]">در حال یافتن موقعیت...</p>
          ) : (
            <>
              <div className="inline-flex max-w-full items-center gap-1.5 self-end rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-sm">
                <MapPin size={12} className="text-[var(--fx-accent)]" aria-hidden />
                <span className="truncate">
                  {count > 0
                    ? `باشگاه بعدی تو، همین نزدیکی‌ست · ${count.toLocaleString("fa-IR")} مجموعه`
                    : "باشگاه بعدی تو، همین نزدیکی‌ست"}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-white flex items-center justify-end gap-1 drop-shadow">
                باز کردن نقشه کامل
                <ChevronLeft size={16} aria-hidden />
              </p>
            </>
          )}
        </div>
      </button>
    </section>
  );
}
