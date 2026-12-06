/**
 * Premium discovery search — one pill: magnifier, field, filter action.
 * Navigates to /gym/all with optional query.
 */

import { FormEvent, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function HomeSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur?.();
    const term = q.trim();
    if (term) {
      navigate(`/gym/all?q=${encodeURIComponent(term)}`);
    } else {
      navigate("/gym/all");
    }
  };

  return (
    <form onSubmit={submit} role="search" aria-label="جستجوی باشگاه و فعالیت" className="w-full">
      <label className="sr-only" htmlFor="home-search">
        جستجو
      </label>
      <div className="flex min-h-[3.25rem] w-full items-center gap-1 rounded-[var(--fx-radius-pill)] border border-[var(--fx-border-default)] bg-[var(--fx-surface)] pe-1.5 ps-4 transition-[border-color,box-shadow] focus-within:border-[var(--fx-brand)]/55 focus-within:shadow-[0_0_0_3px_rgba(255,138,36,0.12)]">
        <Search
          size={18}
          strokeWidth={1.85}
          className="shrink-0 text-[var(--fx-text-tertiary)]"
          aria-hidden
        />
        <input
          id="home-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="باشگاه، ورزش یا فعالیت..."
          enterKeyHint="search"
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-right text-[13px] text-[var(--fx-text-primary)] placeholder:text-[var(--fx-text-tertiary)] outline-none"
        />
        <button
          type="button"
          onClick={() => navigate("/gym/all")}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--fx-radius-pill)] text-[var(--fx-text-secondary)] active:scale-95 transition-transform"
          aria-label="فیلترها"
        >
          <SlidersHorizontal size={18} aria-hidden />
        </button>
      </div>
    </form>
  );
}
