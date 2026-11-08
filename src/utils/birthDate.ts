/**
 * Birth-date conversion between the Jalali date picker and the API (Gregorian ISO "YYYY-MM-DD").
 * react-multi-date-picker keeps the picked value in the Jalali calendar, so formatting it directly would
 * send a Jalali string (e.g. 1375-05-10) to a Gregorian DateField — always convert.
 */
import DateObject from "react-date-object";
import gregorian from "react-date-object/calendars/gregorian";
import persian from "react-date-object/calendars/persian";

export function pickerToIso(d: DateObject | null | undefined): string {
  if (!d) return "";
  return new DateObject(d).convert(gregorian).format("YYYY-MM-DD");
}

export function isoToPicker(iso: string | null | undefined): DateObject | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  try {
    return new DateObject({ date: iso, format: "YYYY-MM-DD", calendar: gregorian }).convert(persian);
  } catch {
    return null;
  }
}
