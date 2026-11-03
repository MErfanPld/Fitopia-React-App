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
    userEl.innerHTML = `<div style="width:14px;height:14px;border-radius:50%;background:#FF6A00;border:2px solid #fff;box-shadow:0 0 0 4px rgba(255,106,0,0.35)"></div>`;
    markersRef.current.push(
      new maplibregl.Marker({ element: userEl, anchor: "center" }).setLngLat(center).addTo(map),
    );

    for (const g of pins) {
      const el = document.createElement("div");
      el.innerHTML = `<div style="width:10px;height:10px;border-radius:50%;background:#22d3ee;border:2px solid #0f172a;box-shadow:0 0 8px rgba(34,211,238,0.5)"></div>`;
      markersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([g.longitude, g.latitude])
          .addTo(map),
      );
    }

    map.resize();
  }, [center, pins]);

  return (
    <section className="space-y-3" id="nearby-gyms-map" aria-label="باشگاه‌های نزدیک">
      <h2 className="section-title">باشگاه‌های نزدیک شما</h2>

      <button
        type="button"
        onClick={() => navigate("/gym-map")}
        className="relative w-full overflow-hidden rounded-2xl border border-white/10 text-right min-h-[11rem] sm:min-h-[12.5rem] active:scale-[0.99] transition-transform"
      >
        <div className="absolute inset-0 z-0 pointer-events-none">
          {NESHAN_API_KEY ? (
            <div ref={containerRef} className="h-full w-full neshan-map" />
          ) : (
            <div className="flex h-full min-h-[11rem] items-center justify-center gap-2 bg-[var(--fx-surface-2)] text-white/50 text-xs px-4">
              <AlertCircle size={14} aria-hidden />
              کلید نشان تنظیم نشده
            </div>
          )}
        </div>

        <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#07070A] via-[#07070A]/40 to-transparent pointer-events-none" />

        <div className="relative z-20 flex h-full min-h-[11rem] sm:min-h-[12.5rem] flex-col justify-end p-4">
          {loading ? (
            <p className="text-xs text-white/70">در حال یافتن موقعیت...</p>
          ) : (
            <>
              <div className="flex items-center justify-end gap-1.5 text-primary">
                <span className="text-xs font-semibold drop-shadow">
                  {count > 0 ? `${count} باشگاه نزدیک` : "مشاهده روی نقشه"}
                </span>
                <MapPin size={14} aria-hidden />
              </div>
              <p className="mt-1 text-sm font-bold text-white flex items-center justify-end gap-1 drop-shadow">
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
