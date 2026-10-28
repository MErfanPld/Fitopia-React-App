export interface Gym {
  id: number;
  name: string;
  description: string;
  address: string;
  phone: string;
  agreed_visit_price?: number | null;
  off_peak_percent?: number | null;
  is_peak_now?: boolean | null;
  settlement_price_now?: number | null;
  peak_windows?: Array<{ weekday?: number; start_time?: string; end_time?: string; label?: string }> | null;

  latitude: number;
  longitude: number;
  cover_image: string;
  working_hours: string;
  rules: string;
  instagram: string;
  telegram: string;
  website: string;
  whatsapp: string;
  popularity_score: number;
  is_popular: boolean;
  sports: number[];
  facilities: number[];
}

export interface UserLocation {
  lat: number | null;
  lon: number | null;
}
