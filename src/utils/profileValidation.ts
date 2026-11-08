/** Pure validators shared by registration / profile completion (no React). */

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // backend: accounts.serializers.MAX_AVATAR_BYTES
export const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Collapses whitespace like the backend does. */
export function normalizeFullName(v: string): string {
  return v.split(/\s+/).filter(Boolean).join(" ");
}

/** Returns a Persian error message, or null when valid. */
export function validateFullName(v: string): string | null {
  const n = normalizeFullName(v ?? "");
  if (!n) return "نام و نام خانوادگی الزامی است.";
  if (n.length < 3) return "نام باید حداقل ۳ کاراکتر باشد.";
  if (n.length > 255) return "نام حداکثر ۲۵۵ کاراکتر می‌تواند باشد.";
  return null;
}

/** ISO Gregorian "YYYY-MM-DD" (the backend DateField format). Empty string is allowed (field is optional). */
export function validateBirthDateIso(iso: string, today: Date = new Date()): string | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "تاریخ تولد نامعتبر است.";
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return "تاریخ تولد نامعتبر است.";
  }
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (dt.getTime() > t) return "تاریخ تولد نمی‌تواند در آینده باشد.";
  if (y < 1900) return "تاریخ تولد نامعتبر است.";
  return null;
}

export function validateAvatarFile(f: { type: string; size: number }): string | null {
  if (!ALLOWED_AVATAR_TYPES.includes(f.type)) return "فقط تصویر JPG، PNG یا WebP مجاز است.";
  if (f.size > MAX_AVATAR_BYTES) return "حجم تصویر پروفایل باید حداکثر ۲ مگابایت باشد.";
  if (f.size === 0) return "فایل انتخاب‌شده خالی است.";
  return null;
}
