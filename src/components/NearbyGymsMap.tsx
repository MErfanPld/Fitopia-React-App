/**
 * Home mini-map — Neshan MapLibre tiles + user + nearby gym pins.
 */

import { useEffect, useMemo, useRef } from "react";
import { ChevronLeft, MapPin, AlertCircle, Navigation } from "lucide-react";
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
      el.innerHTML = `<div style="width:26px;height:26px;border-radius:999px;display:flex;align-items:center;justify-content:center;background:rgba(28,28,31,0.9);border:1.5px solid var(--fx-brand);box-shadow:0 4px 12px rgba(0,0,0,0.45)"><div style="width:8px;height:8px;border-radius:50%;background:var(--fx-brand)"></div></div>`;
      markersRef.current.push(
        new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat([g.longitude, g.latitude])
          .addTo(map),
      );
    }

    map.resize();
  }, [center, pins]);

  return (
    <section id="nearby-gyms-map" aria-label="نقشه باشگاه‌های نزدیک">
      <div className="relative w-full overflow-hidden rounded-[var(--fx-radius-card)] border border-[var(--fx-border-default)]/60 bg-[var(--fx-surface-raised)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 bg-[linear-gradient(150deg,var(--fx-surface-raised)_0%,var(--fx-canvas)_100%)]"
        >
          <div className="h-full w-full opacity-[0.16] [background-image:repeating-linear-gradient(112deg,transparent_0_44px,var(--fx-border-default)_44px_46px),repeating-linear-gradient(28deg,transparent_0_58px,var(--fx-border-default)_58px_60px),linear-gradient(var(--fx-border-default)_1px,transparent_1px),linear-gradient(90deg,var(--fx-border-default)_1px,transparent_1px)] [background-size:auto,auto,38px_38px,38px_38px]" />
        </div>

        <div className="absolute inset-0 z-0 min-h-[13rem] pointer-events-none">
          {NESHAN_API_KEY ? (
            <div ref={containerRef} className="h-full w-full neshan-map" />
          ) : (
            <div className="flex h-full min-h-[13rem] items-center justify-center gap-2 px-4 text-xs text-[var(--fx-text-tertiary)]">
              <AlertCircle size={14} aria-hidden />
              کلید نشان تنظیم نشده
            </div>
          )}
        </div>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(to_top,rgba(18,18,20,0.94)_0%,rgba(18,18,20,0.55)_38%,transparent_72%)]"
        />

        <div className="relative z-20 flex min-h-[13rem] flex-col justify-end p-3">
          <div className="flex items-end justify-between gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/gym-map")}
              className="btn btn-primary min-h-9 shrink-0 gap-1 rounded-[var(--fx-radius-pill)] px-3 text-[11px] font-bold"
            >
              <Navigation size={13} aria-hidden />
              مشاهده نقشه
            </button>

            <div className="min-w-0 text-right">
              <p className="flex items-center justify-end gap-1 text-[13px] font-extrabold text-[var(--fx-white)]">
                <MapPin size={13} className="text-[var(--fx-brand)]" aria-hidden />
                {loading ? "در حال یافتن موقعیت..." : "باشگاه بعدی تو، همین نزدیک‌ته"}
              </p>
              <p className="mt-1 text-[10.5px] text-[var(--fx-white)]/70">
                با یک لمس، مسیر و جزئیات باشگاه را ببین
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
