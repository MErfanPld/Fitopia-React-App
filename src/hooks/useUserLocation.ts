// src/hooks/useUserLocation.ts
import { useState, useEffect, useCallback } from "react";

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

/** Fallback only if GPS fails — Tehran, NOT Europe */
const DEFAULT_LOCATION: Location = {
  lat: 35.6892,
  lon: 51.389,
};

export function useUserLocation(): UseUserLocationResult {
  const [location, setLocation] = useState<Location>(DEFAULT_LOCATION);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(false);

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.");
      setLoading(false);
      setIsFallback(true);
      setLocation(DEFAULT_LOCATION);
      return;
    }

    setLoading(true);
    setError(null);
    setIsFallback(false);

    const timeoutId = window.setTimeout(() => {
      setError("دریافت موقعیت طول کشید. نمایش تهران به‌صورت تقریبی.");
      setIsFallback(true);
      setLoading(false);
      setLocation(DEFAULT_LOCATION);
    }, 12000);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timeoutId);
        setLocation({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
        setIsFallback(false);
        setLoading(false);
        setError(null);
      },
      (err) => {
        window.clearTimeout(timeoutId);
        let errorMessage = "خطا در دریافت موقعیت. نمایش تهران به‌صورت تقریبی.";

        switch (err.code) {
          case err.PERMISSION_DENIED:
            errorMessage =
              "دسترسی موقعیت رد شد. در تنظیمات مرورگر اجازه بدهید یا از دکمه موقعیت من استفاده کنید.";
            break;
          case err.POSITION_UNAVAILABLE:
            errorMessage = "موقعیت در دسترس نیست. نمایش تهران به‌صورت تقریبی.";
            break;
          case err.TIMEOUT:
            errorMessage = "زمان دریافت موقعیت تمام شد. نمایش تهران به‌صورت تقریبی.";
            break;
        }

        setError(errorMessage);
        setIsFallback(true);
        setLocation(DEFAULT_LOCATION);
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        // Do NOT reuse cached VPN/IP location from a previous session
        maximumAge: 0,
      },
    );
  }, []);

  useEffect(() => {
    getLocation();
  }, [getLocation]);

  return { location, loading, error, retry: getLocation, isFallback };
}
