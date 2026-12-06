/**
 * Nearby gyms map — Neshan MapLibre + markers + draggable bottom sheet (list ⇄ gym detail iframe)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
  ArrowRight,
  ExternalLink,
  Loader2,
  SlidersHorizontal,
  Plus,
  Minus,
} from "lucide-react";
import { useUserLocation } from "../../hooks/useUserLocation";
import { useSports } from "../../hooks/useGymAPI";
import { useScopedGyms } from "../../hooks/useScopedGyms";
import { parseGymScope } from "../../utils/gymScope";
import { SHEET_MSG, isSheetMessage } from "../../utils/sheetBridge";
import type { Gym } from "../../types/gym";
import { NESHAN_API_KEY, NESHAN_MAP_STYLE } from "../../config";
import GymListView from "./GymListView";
import MapSheet, { snapHeight, type SheetSnap } from "./MapSheet";
import "./styles.css";

function gymPinHtml(gym: Gym, highlighted: boolean): string {
  const popular = gym.is_popular;
  const fill = highlighted ? "#FFB35C" : "#FF8A24";
  return `
    <div class="gym-pin ${popular ? "is-popular" : ""} ${highlighted ? "is-active" : ""}">
      <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M18 0C8.6 0 1 7.6 1 17c0 12.2 17 27 17 27s17-14.8 17-27C35 7.6 27.4 0 18 0z" fill="${fill}"/>
        <path d="M18 0C8.6 0 1 7.6 1 17c0 12.2 17 27 17 27s17-14.8 17-27C35 7.6 27.4 0 18 0z" stroke="#fff" stroke-width="2" fill="none" opacity="0.35"/>
        <circle cx="18" cy="16" r="6.5" fill="#fff"/>
        <circle cx="18" cy="16" r="3.2" fill="${popular ? "#FF8A24" : "#2A2A2F"}"/>
      </svg>
      ${popular ? '<span class="gym-pin-badge">★</span>' : ""}
    </div>`;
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

export default function GymMap({ onSheetOpenChange }: { onSheetOpenChange?: (open: boolean) => void }) {
  const navigate = useNavigate();
  const {
    location,
    loading: locLoading,
    error: locError,
    retry: retryLocation,
    isFallback,
  } = useUserLocation();

  // ?plan=<id> or ?access=mine → server-filtered gyms (GET /gym/?plan= | ?access=mine) instead of "nearby"
  const [searchParams, setSearchParams] = useSearchParams();
  const { scope, invalid: invalidScope } = useMemo(() => parseGymScope(searchParams), [searchParams]);
  // default: ALL gyms (not only those within the "nearby" radius), so no registered gym is missing from the map
  const scoped = useScopedGyms(scope, !invalidScope);
  const active = invalidScope ? { gyms: [] as Gym[], loading: false, error: "شناسه‌ی اشتراک نامعتبر است.", refetch: () => {} } : scoped;
  const { gyms, loading: gymsLoading, error: gymsError, refetch } = active;
  const focusGymId = Number(searchParams.get("gym")) || null; // /gym-map?gym=<id> → open that gym

  // Sheet: "list" of nearby gyms, or "detail" (gym detail page in an iframe). Hidden by default.
  const [snap, setSnap] = useState<SheetSnap>("collapsed");
  const [mode, setMode] = useState<"list" | "detail">("list");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sheetPx, setSheetPx] = useState(0);
  const [shellH, setShellH] = useState(0);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [locHint, setLocHint] = useState<string | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState("");
  const [onlyPopular, setOnlyPopular] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sportFilter, setSportFilter] = useState<number | null>(null);
  const [genderFilter, setGenderFilter] = useState<"all" | "women" | "men">("all");
  const [onlyOpen, setOnlyOpen] = useState(false);
  // filters are edited as a draft and applied with «تأیید»
  type Draft = { popular: boolean; open: boolean; gender: "all" | "women" | "men"; sport: number | null; mine: boolean };
  const [draft, setDraft] = useState<Draft>({ popular: false, open: false, gender: "all", sport: null, mine: false });
  const openFilters = () => {
    setDraft({ popular: onlyPopular, open: onlyOpen, gender: genderFilter, sport: sportFilter, mine: scope?.kind === "mine" });
    setFiltersOpen(true);
  };
  const applyFilters = () => {
    setOnlyPopular(draft.popular);
    setOnlyOpen(draft.open);
    setGenderFilter(draft.gender);
    setSportFilter(draft.sport);
    if (draft.mine !== (scope?.kind === "mine")) setSearchParams(draft.mine ? { access: "mine" } : {}, { replace: true });
    setFiltersOpen(false);
  };
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const gymMarkersRef = useRef<Map<number, maplibregl.Marker>>(new Map());
  const accuracySourceId = "user-accuracy";

  // Client-side filters over fields the gym API returns: text, popular, sport, gender, open-now
  type GymX = Gym & { gender?: string | null; is_open?: boolean | null; is_open_now?: boolean | null };
  const sportIdsOf = (g: Gym): number[] =>
    (Array.isArray(g.sports) ? (g.sports as unknown as Array<number | { id: number }>) : []).map((x) => (typeof x === "number" ? x : x?.id));
  const { sports: allSports } = useSports();
  const sportOptions = useMemo(() => {
    const present = new Set<number>();
    gyms.forEach((g) => sportIdsOf(g).forEach((id) => present.add(id)));
    return (Array.isArray(allSports) ? allSports : []).filter((x) => present.has(x.id));
  }, [gyms, allSports]);

  const visibleGyms = useMemo(() => {
    const q = normalizeFa(query);
    return (gyms as GymX[]).filter((g) => {
      if (onlyPopular && !g.is_popular) return false;
      if (sportFilter != null && !sportIdsOf(g).includes(sportFilter)) return false;
      if (genderFilter !== "all") {
        const gg = (g.gender || "both").toLowerCase();
        // «بانوان» = باشگاه‌هایی که بانوان می‌توانند بروند (زنانه یا مختلط)؛ همین‌طور برای آقایان
        if (genderFilter === "women" && gg === "men") return false;
        if (genderFilter === "men" && gg === "women") return false;
      }
      if (onlyOpen) {
        const open = typeof g.is_open_now === "boolean" ? g.is_open_now : g.is_open !== false;
        if (!open) return false;
      }
      if (!q) return true;
      return normalizeFa(`${g.name ?? ""} ${g.address ?? ""}`).includes(q);
    });
  }, [gyms, query, onlyPopular, sportFilter, genderFilter, onlyOpen]);
  const hasFilters = query.trim() !== "" || onlyPopular || sportFilter != null || genderFilter !== "all" || onlyOpen || !!scope;
  const clearFilters = () => {
    setQuery("");
    setOnlyPopular(false);
    setSportFilter(null);
    setGenderFilter("all");
    setOnlyOpen(false);
    if (scope) setSearchParams({}, { replace: true });
    setFiltersOpen(false);
  };

  const center = useMemo(
    (): [number, number] => [location.lon, location.lat],
    [location.lat, location.lon],
  );

  const handleRetry = () => {
    retryLocation();
    refetch();
  };

  /** "موقعیت من": (re)request geolocation permission, then fly to the user */
  const handleLocate = async () => {
    setLocHint(null);
    try {
      const status = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
      if (status?.state === "denied") {
        setLocHint("دسترسی موقعیت در مرورگر مسدود است. از تنظیمات سایت (آیکن قفل کنار آدرس) آن را مجاز کنید.");
      }
    } catch {
      /* Permissions API unavailable — the request below still prompts where supported */
    }
    retryLocation(); // triggers navigator.geolocation.getCurrentPosition → browser permission prompt
    mapRef.current?.flyTo({ center, zoom: 14, essential: true });
  };

  const gymById = useCallback((id: number | null) => gyms.find((g) => g.id === id) ?? null, [gyms]);
  const selectedGym = gymById(selectedId);

  /** Select a gym: highlight it, center it above the sheet, and show its detail page in the sheet */
  const openDetail = useCallback(
    (gym: Gym) => {
      setFrameLoaded(false);
      setSelectedId(gym.id);
      setMode("detail");
      setSnap((p) => (p === "collapsed" ? "half" : p));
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
          padding: { bottom: Math.round(snapHeight("half", shellH)), top: 0, left: 0, right: 0 },
          essential: true,
        });
      }
    },
    [shellH],
  );
  const openDetailRef = useRef(openDetail);
  openDetailRef.current = openDetail;

  const backToList = () => {
    setMode("list");
    setSelectedId(null);
    mapRef.current?.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 300 });
  };

  const onSheetSnap = (next: SheetSnap) => {
    setSnap(next);
    if (next === "collapsed" && mode === "detail") backToList();
  };

  const openList = () => {
    setMode("list");
    setSnap("half");
  };

  useEffect(() => {
    if (mode !== "detail") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") backToList();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Track the map shell height (sheet sizes are fractions of it)
  useEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const update = () => setShellH(el.clientHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    if (!NESHAN_API_KEY) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: NESHAN_MAP_STYLE,
      center,
      zoom: 11,
      minZoom: 4,
      maxZoom: 20,
      trackResize: true,
      apiKey: NESHAN_API_KEY,
      attributionControl: { compact: true },
    });

    // zoom buttons are our own (in the single control column) so they never overlap the other controls

    map.on("error", () => {
      // Tile hiccups after load are non-fatal; only surface failures before the first render
      if (!map.loaded()) setMapError("بارگذاری نقشه با خطا مواجه شد.");
    });

    // Neshan's style references an "arrow" icon (one-way street markers) that is not in its sprite.
    // Provide a small arrow so the layer renders instead of logging "Image could not be loaded".
    map.on("styleimagemissing", (e: { id: string }) => {
      if (map.hasImage(e.id)) return;
      if (e.id !== "arrow") return;
      const size = 16;
      const data = new Uint8Array(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          // right-pointing chevron, 2px thick, grey
          const dy = Math.abs(y - size / 2);
          const onChevron = x >= 4 + dy && x <= 6 + dy && dy <= 6;
          if (!onChevron) continue;
          const i = (y * size + x) * 4;
          data[i] = 150; data[i + 1] = 150; data[i + 2] = 160; data[i + 3] = 220;
        }
      }
      map.addImage(e.id, { width: size, height: size, data });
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
            "circle-color": "#FF8A24",
            "circle-opacity": 0.08,
            "circle-stroke-width": 1,
            "circle-stroke-color": "#FF8A24",
            "circle-stroke-opacity": 0.35,
          },
        });
      }
    });

    mapRef.current = map;

    return () => {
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
  }, [snap]);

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
          openDetailRef.current(gym);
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

  // a search/filter that finds gyms must SHOW them: open the list sheet and move the map to the first match
  useEffect(() => {
    if (!query.trim() || visibleGyms.length === 0) return;
    const t = window.setTimeout(() => {
      setMode("list");
      setSnap((p) => (p === "collapsed" ? "half" : p));
      const g = visibleGyms[0];
      if (g && typeof g.latitude === "number" && typeof g.longitude === "number") {
        mapRef.current?.flyTo({ center: [g.longitude, g.latitude], zoom: 14, essential: true });
      }
    }, 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, visibleGyms.length]);

  // first load: zoom out to show every gym; /gym-map?gym=<id> opens that gym instead
  const fitted = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || fitted.current || gyms.length === 0) return;
    fitted.current = true;
    const target = focusGymId ? gyms.find((g) => g.id === focusGymId) : null;
    if (target) {
      openDetailRef.current(target);
      return;
    }
    const pts = gyms.filter((g) => Number.isFinite(g.latitude) && Number.isFinite(g.longitude) && !(g.latitude === 0 && g.longitude === 0));
    if (pts.length === 0) return;
    const lats = pts.map((g) => g.latitude), lngs = pts.map((g) => g.longitude);
    map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 70, maxZoom: 13, duration: 600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, gyms]);

  // bottom sheet ⇄ gym-detail iframe: swipes inside the details resize the whole sheet (see utils/sheetBridge)
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const postSnapToFrame = useCallback(() => {
    const w = frameRef.current?.contentWindow;
    if (w && (snap === "half" || snap === "full")) w.postMessage({ type: SHEET_MSG, snap }, window.location.origin);
  }, [snap]);
  useEffect(() => { postSnapToFrame(); }, [postSnapToFrame]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if (!isSheetMessage(e.data) || !e.data.request) return;
      setSnap(e.data.request === "expand" ? "full" : "half");
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // tell the page when the sheet is open so it can hide the floating bottom nav (no overlap)
  useEffect(() => {
    onSheetOpenChange?.(snap !== "collapsed");
    return () => onSheetOpenChange?.(false);
  }, [snap, onSheetOpenChange]);

  const missingKey = !NESHAN_API_KEY;

  return (
    <div ref={shellRef} className="gym-map-shell">
      {locLoading ? (
        <div className="gym-map-loading">
          <div className="fitopia-loader-ring" aria-label="در حال دریافت موقعیت" />
          <p className="text-sm font-bold text-white">در حال دریافت موقعیت…</p>
        </div>
      ) : null}

      <div className="gym-map-canvas">
        {missingKey ? (
          <div className="gym-map-loading">
            <AlertCircle className="text-[var(--fx-warn)]" size={28} aria-hidden />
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
            <AlertCircle className="text-[var(--fx-warn)]" size={28} aria-hidden />
            <p className="text-sm font-bold text-white text-center px-4">{mapError}</p>
            <button type="button" className="gym-map-btn" onClick={() => window.location.reload()}>
              <RefreshCcw size={15} aria-hidden /> تلاش مجدد
            </button>
          </div>
        ) : null}

        <div className="gym-map-top" hidden={mode === "detail"}>
          <div className="gym-map-status">
            <div className="flex items-center gap-2">
              <div className="gym-map-search !m-0 flex-1">
                <Search size={16} className="gym-map-search__icon" aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="جستجوی نام یا آدرس باشگاه"
                  aria-label="جستجوی باشگاه‌ها"
                  className="gym-map-search__input"
                  enterKeyHint="search"
                  autoComplete="off"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur(); // close the on-screen keyboard
                  }}
                />
                {query ? (
                  <button type="button" className="gym-map-search__clear" onClick={() => setQuery("")} aria-label="پاک کردن جستجو">
                    <X size={14} aria-hidden />
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                className={`gym-map-btn !min-h-11 !min-w-11 !px-0 justify-center ${filtersOpen || hasFilters || scope ? "is-on" : ""}`}
                onClick={() => (filtersOpen ? setFiltersOpen(false) : openFilters())}
                aria-expanded={filtersOpen}
                aria-controls="gym-map-filter-panel"
                aria-label="فیلترها"
              >
                <SlidersHorizontal size={16} aria-hidden />
              </button>
            </div>

            {filtersOpen ? (
              <div id="gym-map-filter-panel" className="mt-1.5 space-y-2 rounded-xl border border-white/10 bg-[var(--fx-canvas)]/95 p-2" role="group" aria-label="فیلترها">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold text-white/80">فیلتر باشگاه‌ها</span>
                  <button type="button" className="no-tap-min inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80" onClick={() => setFiltersOpen(false)} aria-label="بستن فیلترها">
                    <X size={14} aria-hidden />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={`gym-map-chip ${draft.popular ? "is-on" : ""}`} aria-pressed={draft.popular} onClick={() => setDraft((d) => ({ ...d, popular: !d.popular }))}><Star size={12} aria-hidden /> محبوب‌ها</button>
                  <button type="button" className={`gym-map-chip ${draft.open ? "is-on" : ""}`} aria-pressed={draft.open} onClick={() => setDraft((d) => ({ ...d, open: !d.open }))}>الان باز</button>
                  <button type="button" className={`gym-map-chip ${draft.mine ? "is-on" : ""}`} aria-pressed={draft.mine} onClick={() => setDraft((d) => ({ ...d, mine: !d.mine }))}>اشتراک من</button>
                  {([["women", "بانوان"], ["men", "آقایان"]] as const).map(([v, label]) => (
                    <button key={v} type="button" className={`gym-map-chip ${draft.gender === v ? "is-on" : ""}`} aria-pressed={draft.gender === v} onClick={() => setDraft((d) => ({ ...d, gender: d.gender === v ? "all" : v }))}>{label}</button>
                  ))}
                </div>
                {sportOptions.length > 0 ? (
                  <div>
                    <p className="mb-1 text-[10.5px] text-white/55">رشته (یکی را انتخاب کنید)</p>
                    <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5" role="radiogroup" aria-label="رشته">
                      {sportOptions.map((sp) => (
                        <button key={sp.id} type="button" role="radio" aria-checked={draft.sport === sp.id} className={`gym-map-chip shrink-0 ${draft.sport === sp.id ? "is-on" : ""}`} onClick={() => setDraft((d) => ({ ...d, sport: d.sport === sp.id ? null : sp.id }))}>{sp.name}</button>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="flex gap-1.5">
                  <button type="button" className="no-tap-min h-9 flex-1 rounded-lg bg-[var(--fx-brand)] text-xs font-bold text-black" onClick={applyFilters}>تأیید</button>
                  {hasFilters ? <button type="button" className="no-tap-min h-9 rounded-lg border border-white/15 px-3 text-xs font-semibold text-white/80" onClick={clearFilters}>حذف فیلترها</button> : null}
                </div>
              </div>
            ) : null}

            {locError || gymsError ? (
              <p className="mt-1 flex items-start gap-1 text-[10.5px] text-[var(--fx-warn)]" role="status">
                <AlertCircle size={12} className="shrink-0 mt-0.5" aria-hidden />
                <span className="flex-1">{gymsError || locError}</span>
                <button type="button" className="gym-map-link" onClick={handleRetry}>تلاش مجدد</button>
              </p>
            ) : null}
          </div>
        </div>

        <div
          className={`gym-map-fabs ${snap === "full" ? "is-hidden" : ""}`}
          style={{
            bottom:
              sheetPx > 0
                ? `calc(${sheetPx}px + 0.75rem)`
                : "calc(9.25rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          {locHint ? (
            <p className="gym-map-hint" role="status">{locHint}</p>
          ) : null}
          <div className="gym-map-ctrls" role="group" aria-label="کنترل‌های نقشه">
            <button type="button" onClick={handleLocate} className="gym-map-ctrl gym-map-ctrl--primary no-tap-min" disabled={missingKey} aria-label="موقعیت من" title="موقعیت من">
              <Crosshair size={15} aria-hidden />
            </button>
            <button type="button" onClick={() => mapRef.current?.zoomIn()} className="gym-map-ctrl no-tap-min" aria-label="بزرگ‌نمایی"><Plus size={15} aria-hidden /></button>
            <button type="button" onClick={() => mapRef.current?.zoomOut()} className="gym-map-ctrl no-tap-min" aria-label="کوچک‌نمایی"><Minus size={15} aria-hidden /></button>
            <button type="button" onClick={handleRetry} className="gym-map-ctrl no-tap-min" aria-label="بروزرسانی"><RefreshCcw size={14} aria-hidden /></button>
          </div>
        </div>
      </div>

      {snap === "collapsed" ? (
        <button
          type="button"
          className="nearby-chip"
          onClick={openList}
          aria-label="باز کردن فهرست باشگاه‌ها"
        >
          <span className="nearby-chip__grip" />
          <List size={15} aria-hidden />
          <span className="nearby-chip__label">
            باشگاه‌ها
            {!gymsLoading && gyms.length > 0
              ? ` · ${visibleGyms.length.toLocaleString("fa-IR")}`
              : ""}
          </span>
          <ChevronUp size={16} aria-hidden />
        </button>
      ) : null}

      <MapSheet
        snap={snap}
        onSnap={onSheetSnap}
        containerHeight={shellH}
        onHeightChange={setSheetPx}
        label={mode === "detail" ? "جزئیات باشگاه" : "باشگاه‌ها"}
        header={
          mode === "detail" ? (
            <>
              <button type="button" className="nearby-panel__chev" onClick={backToList} aria-label="بازگشت به لیست باشگاه‌ها">
                <ArrowRight size={18} aria-hidden />
              </button>
              <div className="min-w-0 flex-1 text-right">
                <h2 className="truncate text-sm font-extrabold text-white">{selectedGym?.name || "جزئیات باشگاه"}</h2>
                <p className="text-[10.5px] text-white/60">جزئیات باشگاه</p>
              </div>
              {selectedId !== null ? (
                <button
                  type="button"
                  className="nearby-panel__chev"
                  onClick={() => navigate(`/gym/${selectedId}`)}
                  aria-label="باز کردن صفحه کامل باشگاه"
                >
                  <ExternalLink size={16} aria-hidden />
                </button>
              ) : null}
            </>
          ) : (
            <>
              <div className="min-w-0 flex-1 text-right">
                <h2 className="text-sm font-extrabold text-white">باشگاه‌ها</h2>
                <p className="text-[10.5px] text-white/60">
                  {gymsLoading ? "در حال بارگذاری…" : `${visibleGyms.length.toLocaleString("fa-IR")} مورد`}
                </p>
              </div>
              <button type="button" className="nearby-panel__close" onClick={() => onSheetSnap("collapsed")} aria-label="بستن">
                بستن
              </button>
            </>
          )
        }
      >
        {mode === "detail" && selectedId !== null ? (
          <div className="map-sheet__frame-wrap">
            {!frameLoaded ? (
              <div className="map-sheet__frame-loading" aria-busy="true">
                <Loader2 size={22} className="animate-spin text-primary" aria-hidden />
                <span className="text-xs text-white/60">در حال بارگذاری جزئیات…</span>
              </div>
            ) : null}
            <iframe
              key={selectedId}
              title={selectedGym ? `جزئیات ${selectedGym.name}` : "جزئیات باشگاه"}
              ref={frameRef}
              src={`/gym/${selectedId}?embed=1`}
              className="map-sheet__frame"
              onLoad={() => { setFrameLoaded(true); postSnapToFrame(); }}
            />
          </div>
        ) : (
          <div className="map-sheet__list">
            <GymListView
              gyms={visibleGyms}
              loading={gymsLoading}
              filtered={hasFilters && gyms.length > 0}
              onClearFilters={clearFilters}
              error={gymsError}
              onRetry={handleRetry}
              onSelectGym={openDetail}
              selectedId={selectedId}
            />
          </div>
        )}
      </MapSheet>
    </div>
  );
}
