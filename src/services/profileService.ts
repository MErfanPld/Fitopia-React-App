import apiClient from "./apiClient";

export interface ProfilePayload {
  full_name: string;
  gender: "male" | "female";
  birth_date?: string; // Gregorian ISO
  avatar?: File | null;
}

export interface ProfileData {
  username?: string;
  full_name?: string;
  gender?: string;
  birth_date?: string | null;
  avatar?: string | null;
}

/** DRF field errors → first message per field */
export function fieldErrors(data: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (data && typeof data === "object") {
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      const m = Array.isArray(v) ? v[0] : v;
      if (typeof m === "string" && m.trim()) out[k] = m;
    }
  }
  return out;
}

export const profileService = {
  async get(): Promise<ProfileData> {
    return (await apiClient.get<ProfileData>("/accounts/profile/")).data;
  },

  /** PATCH multipart (avatar needs multipart); reports upload progress 0-100. */
  async update(p: ProfilePayload, onProgress?: (pct: number) => void): Promise<ProfileData> {
    const form = new FormData();
    form.append("full_name", p.full_name);
    form.append("gender", p.gender);
    if (p.birth_date) form.append("birth_date", p.birth_date);
    if (p.avatar) form.append("avatar", p.avatar);
    const res = await apiClient.patch<ProfileData>("/accounts/profile/", form, {
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
    return res.data;
  },
};

/** Complete = name + gender + birth date (mirrors the API `profile_complete`). */
export function isProfileComplete(p: { full_name?: string | null; gender?: string | null; birth_date?: string | null } | null | undefined): boolean {
  return !!(p?.full_name && p.full_name.trim() && p.gender && p.birth_date);
}
