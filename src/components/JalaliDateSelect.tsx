/**
 * Birth-date input as three Jalali selects (روز / ماه / سال). Far easier on a phone than paging a calendar
 * back decades, and it cannot produce an impossible date. Value/onChange use the API format (Gregorian ISO).
 */
import { useEffect, useMemo, useState } from "react";
import { JALALI_MONTHS, currentJalaliYear, isoToJalali, jalaliMonthLength, jalaliToIso } from "../utils/jalali";

interface Props {
  id: string;
  value: string; // Gregorian "YYYY-MM-DD" or ""
  onChange: (iso: string) => void;
  invalid?: boolean;
}

const fa = (n: number) => n.toLocaleString("fa-IR", { useGrouping: false });

export function JalaliDateSelect({ id, value, onChange, invalid }: Props) {
  const initial = useMemo(() => isoToJalali(value), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [year, setYear] = useState<number | "">(initial?.year ?? "");
  const [month, setMonth] = useState<number | "">(initial?.month ?? "");
  const [day, setDay] = useState<number | "">(initial?.day ?? "");

  // external value arriving later (e.g. profile loaded) → fill the selects once
  useEffect(() => {
    const j = isoToJalali(value);
    if (j && year === "" && month === "" && day === "") {
      setYear(j.year); setMonth(j.month); setDay(j.day);
    }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const thisYear = useMemo(() => currentJalaliYear(), []);
  const years = useMemo(() => Array.from({ length: 95 }, (_, i) => thisYear - i), [thisYear]);
  const maxDay = year !== "" && month !== "" ? jalaliMonthLength(year, month) : 31;

  const emit = (y: number | "", m: number | "", d: number | "") => {
    let dd = d;
    if (y !== "" && m !== "" && d !== "" && d > jalaliMonthLength(y, m)) {
      dd = jalaliMonthLength(y, m); // e.g. 31 → 30 when switching to a shorter month
      setDay(dd);
    }
    onChange(y !== "" && m !== "" && dd !== "" ? jalaliToIso({ year: y, month: m, day: dd }) : "");
  };

  const cls = `min-h-12 w-full appearance-none rounded-xl border bg-white/[0.04] px-2 text-center text-sm text-white outline-none focus:border-primary/60 ${invalid ? "border-[rgba(255,138,128,0.35)]" : "border-white/10"}`;

  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby={`${id}-label`}>
      <select id={id} aria-label="روز تولد" className={cls} value={day} onChange={(e) => { const v = e.target.value ? Number(e.target.value) : ""; setDay(v); emit(year, month, v); }}>
        <option value="" className="bg-[var(--fx-surface)]">روز</option>
        {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => <option key={d} value={d} className="bg-[var(--fx-surface)]">{fa(d)}</option>)}
      </select>
      <select aria-label="ماه تولد" className={cls} value={month} onChange={(e) => { const v = e.target.value ? Number(e.target.value) : ""; setMonth(v); emit(year, v, day); }}>
        <option value="" className="bg-[var(--fx-surface)]">ماه</option>
        {JALALI_MONTHS.map((name, i) => <option key={name} value={i + 1} className="bg-[var(--fx-surface)]">{name}</option>)}
      </select>
      <select aria-label="سال تولد" className={cls} value={year} onChange={(e) => { const v = e.target.value ? Number(e.target.value) : ""; setYear(v); emit(v, month, day); }}>
        <option value="" className="bg-[var(--fx-surface)]">سال</option>
        {years.map((y) => <option key={y} value={y} className="bg-[var(--fx-surface)]">{fa(y)}</option>)}
      </select>
    </div>
  );
}
