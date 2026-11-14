// src/hooks/useUserLocation.ts
/**
 * User position, requested ONCE per session and shared by every page/component.
 * Previously each page (home, list, map, gym detail, map iframe…) asked the browser again; on desktop
 * Chrome every request hits Google's network-location service, so a failing service (403) was logged
 * over and over. Now: one in-flight request, result cached for 10 minutes (sessionStorage), and only an
 * explicit retry() («موقعیت من») asks again.
 */
import { useCallback, useEffect, useState } from "react";

interface Location {
  lat: number;
  lon: number;
}

interface UseUserLocationResult {
  location: Location;
  loading: boolean;
  error: string | null;
  retry: () => void;
  isFallback: boolean;
}

/** Fallback only if GPS fails — Tehran */
const DEFAULT_LOCATION: Location = { lat: 35.6892, lon: 51.389 };
const CACHE_KEY = "fitopia_user_location";
const CACHE_MS = 10 * 60 * 1000;

interface State {
  location: Location;
  loading: boolean;
  error: string | null;
  isFallback: boolean;
}

let state: State | null = null;
let inflight = false;
const listeners = new Set<(s: State) => void>();

function publish(s: State) {
  state = s;
  listeners.forEach((l) => l(s));
}

function readCache(): State | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as { lat: number; lon: number; at: number };
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon) || Date.now() - c.at > CACHE_MS) return null;
    return { location: { lat: c.lat, lon: c.lon }, loading: false, error: null, isFallback: false };
  } catch {
    return null;
  }
}

function writeCache(loc: Location) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ...loc, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

function fallback(error: string) {
  publish({ location: DEFAULT_LOCATION, loading: false, error, isFallback: true });
}

function request(force: boolean) {
  if (inflight) return;
  if (!force) {
    const cached = state && !state.loading ? state : readCache();
    if (cached) {
      publish(cached);
      return;
    }
  }
  if (!navigator.geolocation) {
    fallback("مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.");
    return;
  }
  inflight = true;
  publish({ location: state?.location ?? DEFAULT_LOCATION, loading: true, error: null, isFallback: false });
  navigator.geolocation.getCurrentPosition(
    (position) => {
      inflight = false;
      const loc = { lat: position.coords.latitude, lon: position.coords.longitude };
      writeCache(loc);
      publish({ location: loc, loading: false, error: null, isFallback: false });
    },
    (err) => {
      inflight = false;
      let msg = "خطا در دریافت موقعیت. نمایش تهران به‌صورت تقریبی.";
      if (err.code === err.PERMISSION_DENIED) {
        msg = "دسترسی موقعیت رد شد. در تنظیمات مرورگر اجازه بدهید یا از دکمه موقعیت من استفاده کنید.";
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        msg = "موقعیت در دسترس نیست. نمایش تهران به‌صورت تقریبی.";
      } else if (err.code === err.TIMEOUT) {
        msg = "زمان دریافت موقعیت تمام شد. نمایش تهران به‌صورت تقریبی.";
      }
      fallback(msg);
    },
    // a position up to 2 minutes old is fine; avoids a new network lookup on every page
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 120000 },
  );
}

export function useUserLocation(): UseUserLocationResult {
  const [s, setS] = useState<State>(
    () => state ?? readCache() ?? { location: DEFAULT_LOCATION, loading: true, error: null, isFallback: false },
  );

  useEffect(() => {
    listeners.add(setS);
    request(false);
    return () => {
      listeners.delete(setS);
    };
  }, []);

  const retry = useCallback(() => request(true), []);
  return { ...s, retry };
}
