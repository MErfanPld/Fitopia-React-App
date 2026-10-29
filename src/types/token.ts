// src/types/token.ts
export interface Token {
  id: number;
  token_code: string;
  user?: string;
  /** null when universal (سراسری) ticket */
  gym: number | null;
  gym_name?: string | null;
  gym_address?: string | null;
  status: "active" | "used" | "expired" | "cancelled" | string;
  is_valid?: boolean;
  issued_at: string;
  valid_until: string;
  used_at?: string | null;
  qr_code?: string | null;
  /** true when ticket is valid for all plan gyms (no gym_id) */
  is_universal?: boolean;
  /** Server countdown (prefer over client clock when present) */
  seconds_remaining?: number | null;
}

export interface TokenRequestError {
  message: string;
  /** Seconds until user can request again (4h cooldown after gym confirm) */
  retry_after_seconds?: number | null;
}
