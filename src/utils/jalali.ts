/**
 * Jalali (Persian) ⇄ Gregorian ISO helpers for the birth-date selects. Pure functions on top of react-date-object.
 * The API stores Gregorian "YYYY-MM-DD"; the UI shows Jalali year/month/day.
 */
import DateObjectImport from "react-date-object";
import gregorianImport from "react-date-object/calendars/gregorian.js";
import persianImport from "react-date-object/calendars/persian.js";

// the package ships CommonJS: bundlers hand over the default export directly, Node's ESM loader wraps it in {default}
const unwrap = <T,>(m: T): T => ((m as unknown as { default?: T }).default ?? m);
const DateObject = unwrap(DateObjectImport);
const gregorian = unwrap(gregorianImport);
const persian = unwrap(persianImport);

export const JALALI_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

export interface JDate { year: number; month: number; day: number }

/** number of days in a Jalali month (handles Esfand in leap years) */
export function jalaliMonthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  const d = new DateObject({ calendar: persian, year, month: 12, day: 30 });
  return d.isValid && d.month.number === 12 && d.day === 30 ? 30 : 29;
}

export function jalaliToIso(j: JDate): string {
  if (!j.year || !j.month || !j.day) return "";
  if (j.month < 1 || j.month > 12 || j.day < 1 || j.day > jalaliMonthLength(j.year, j.month)) return "";
  const d = new DateObject({ calendar: persian, year: j.year, month: j.month, day: j.day });
  return d.isValid ? d.convert(gregorian).format("YYYY-MM-DD") : "";
}

export function isoToJalali(iso: string | null | undefined): JDate | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  // the date library is lenient (it rolls 13th months over), so reject impossible dates first
  const [y, m, dd] = iso.split("-").map(Number);
  const real = new Date(Date.UTC(y, m - 1, dd));
  if (real.getUTCFullYear() !== y || real.getUTCMonth() !== m - 1 || real.getUTCDate() !== dd) return null;
  const d = new DateObject({ date: iso, format: "YYYY-MM-DD", calendar: gregorian });
  if (!d.isValid) return null;
  const p = d.convert(persian);
  return { year: p.year, month: p.month.number, day: p.day };
}

export function currentJalaliYear(now: Date = new Date()): number {
  return new DateObject({ date: now, calendar: gregorian }).convert(persian).year;
}
