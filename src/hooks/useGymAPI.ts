import { useState, useEffect } from "react";
import { apiUrl } from "../config";

const GYM_API = () => apiUrl("/gym");

export interface Sport {
  id: number;
  name: string;
  category: number;
  /** optional icon artwork supplied by the backend (file path or absolute URL) */
  icon?: string | null;
  icon_url?: string | null;
  image?: string | null;
}

export interface Category {
  id: number;
  title: string;
  slug: string;
}

export interface Price {
  id: number;
  monthly_price: number;
  yearly_price: number;
  session_price?: number;
  quarterly_price?: number;
  gym: number;
  sport?: Sport;
}

export interface Facility {
  id: number;
  title: string;
}

export interface Review {
  id: number;
  name?: string;
  user_name?: string;
  text?: string;
  comment?: string;
  rating?: number;
  created_at?: string;
  date?: string;
  gym?: number;
}

export interface GymVideo {
  id: number;
  video_url: string;
  title?: string;
  gym?: number;
}

export interface Coach {
  id: number;
  name?: string;
  full_name?: string;
  specialty?: string;
  image?: string;
  bio?: string;
}

export interface Banner {
  id: number;
  image: string;
}

export interface Image {
  id: number;
  image: string;
  title?: string;
}

export interface Gym {
  id: number;
  name: string;
  description: string;
  address: string;
  phone: string;
  is_peak_now?: boolean | null;
  peak_windows?: Array<{ weekday?: number; start_time?: string; end_time?: string; label?: string }> | null;

  latitude: number;
  longitude: number;
  cover_image?: string;
  working_hours: string;
  rules: string;
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
  website?: string;
  google_map_url?: string;
  popularity_score: number;
  average_rating: number;
  is_popular: boolean;
  gender?: string | null;
  is_open?: boolean | null;
  sports: Sport[];
  prices: Price[];
  facilities: Facility[];
  images: (Image | string)[];
  videos: (GymVideo | string)[];
  banners: Banner[];
  coaches: Coach[];
  reviews: Review[];
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${GYM_API()}/categories/`);
        if (!response.ok) throw new Error("Failed to fetch categories");
        setCategories(await response.json());
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    void fetchCategories();
  }, []);

  return { categories, loading, error };
}

export function useSports() {
  const [sports, setSports] = useState<Sport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSports = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${GYM_API()}/sports/`);
        if (!response.ok) throw new Error("Failed to fetch sports");
        const body = await response.json();
        const list = Array.isArray(body) ? body : Array.isArray(body?.results) ? body.results : [];
        setSports(list);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    void fetchSports();
  }, []);

  return { sports, loading, error };
}

export function useGyms() {
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchGyms = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${GYM_API()}/`);
        if (!response.ok) throw new Error("Failed to fetch gyms");
        setGyms(await response.json());
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    void fetchGyms();
  }, []);

  return { gyms, loading, error };
}
