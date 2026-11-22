/**
 * Coaching in the Fitopia app: find coaches, request a programme, pay card-to-card with a receipt, chat,
 * see fees/payments and the exercises used in the coach's programmes. Backend: /api/coaches/, /api/my-coaching/, /api/my-coach-chats/.
 */
import apiClient from "./apiClient";

export interface CoachCard {
  handle: string; display_name: string; avatar: string | null; headline: string; city: string; experience_years: number | null;
  specialties: string[]; is_verified: boolean; is_featured: boolean; accepts_online: boolean; gyms: { id: number; name: string }[];
}
export interface CoachDetail extends CoachCard {
  bio: string; achievements: string; instagram: string; certifications: { title: string; issuer: string; year: string }[];
  public_programs: { id: number; title: string; description: string; level: string; goal: string; duration_weeks: number | null; days_per_week: number; exercises_count: number }[];
}
export interface CoachingRequest {
  id: number; kind: string; kind_label: string; goal: string; message: string; status: "pending" | "accepted" | "rejected" | "cancelled";
  status_label: string; price: number | null; coach_note: string; created_at: string; coach_name: string; coach_handle: string; coach_avatar: string | null;
}
export interface BankCardInfo { id: number; card_number: string; holder_name: string; bank_code: string; bank_name: string; sheba: string; is_default: boolean }
export interface Receipt {
  id: number; fee: number | null; fee_title: string | null; amount: number; paid_at: string; ref_number: string; image: string | null;
  status: "pending" | "approved" | "rejected"; coach_note: string; created_at: string;
}
export interface MyCoach {
  link_id: number; coach_name: string; coach_handle: string; coach_avatar: string | null; is_verified: boolean; gym_name: string;
  cards: BankCardInfo[]; fees: { id: number; title: string; amount: number; due_date: string | null; paid: number; created_at: string }[];
  payments: { id: number; amount: number; paid_at: string; method: string; fee_title: string | null }[]; receipts: Receipt[];
  due: number; paid: number; balance: number; unread: number;
}
export interface ChatMessage { id: number; sender_role: "coach" | "student"; text: string; read_at: string | null; created_at: string }
export interface ExerciseInfo {
  id: number; name: string; name_fa: string; name_en: string; images: string[]; steps: string[]; instructions: string; primary_muscle: string;
  target_muscles: string[]; secondary_muscles: string[]; equipment: string; level: string; video_url: string;
  sets_hint: string; reps_hint: string; rest_hint: number | null; instructions_lang: "en" | "fa";
}

/** First human-readable message from a DRF error body. */
export function errorText(e: unknown, fallback = "انجام نشد؛ دوباره تلاش کنید."): string {
  const data = (e as { response?: { data?: unknown } })?.response?.data;
  const pick = (v: unknown): string | null => {
    if (typeof v === "string") return v;
    if (Array.isArray(v)) return v.map(pick).find(Boolean) ?? null;
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      return pick(o.detail) ?? Object.values(o).map(pick).find(Boolean) ?? null;
    }
    return null;
  };
  return pick(data) || (e instanceof Error && !(e as { response?: unknown }).response ? "اتصال به اینترنت را بررسی کنید." : fallback);
}

export const coachingService = {
  coaches: (q = "") => apiClient.get<CoachCard[]>("/coaches/", { params: q ? { q } : undefined }).then((r) => r.data),
  featured: () => apiClient.get<CoachCard[]>("/coaches/featured/").then((r) => r.data),
  coach: (handle: string) => apiClient.get<CoachDetail>(`/coaches/${encodeURIComponent(handle)}/`).then((r) => r.data),
  requests: () => apiClient.get<CoachingRequest[]>("/my-coaching/requests/").then((r) => r.data),
  sendRequest: (body: { coach_handle: string; kind: string; goal: string; message: string }) =>
    apiClient.post<CoachingRequest>("/my-coaching/requests/", body).then((r) => r.data),
  cancelRequest: (id: number) => apiClient.post<CoachingRequest>(`/my-coaching/requests/${id}/cancel/`).then((r) => r.data),
  myCoaches: () => apiClient.get<MyCoach[]>("/my-coaching/coaches/").then((r) => r.data),
  sendReceipt: (fd: FormData) => apiClient.post<Receipt>("/my-coaching/receipts/", fd).then((r) => r.data),
  exercise: (id: number) => apiClient.get<ExerciseInfo>(`/my-coaching/exercises/${id}/`).then((r) => r.data),
  chats: () => apiClient.get<{ student_link: number; coach_name: string; gym_name: string; unread: number }[]>("/my-coach-chats/").then((r) => r.data),
  messages: (linkId: number) => apiClient.get<ChatMessage[]>(`/my-coach-chats/${linkId}/messages/`).then((r) => r.data),
  send: (linkId: number, text: string) => apiClient.post<ChatMessage>(`/my-coach-chats/${linkId}/messages/`, { text }).then((r) => r.data),
};
