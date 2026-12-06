/**
 * Premium discovery search — navigates to /gym/all with optional query.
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
      <div className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={18}
            strokeWidth={1.85}
            className="pointer-events-none absolute end-3.5 top-1/2 z-10 -translate-y-1/2 text-[var(--fx-text-3)]"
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
            className="w-full min-h-[3.15rem] rounded-full border border-[var(--fx-border)] bg-[var(--fx-surface-2)] pe-11 ps-4 text-[13px] text-[var(--fx-text)] placeholder:text-[var(--fx-text-3)] outline-none transition-[border-color,box-shadow] focus:border-[var(--fx-brand)]/55 focus:shadow-[0_0_0_3px_rgba(255,138,36,0.12)]"
          />
        </div>
        <button
          type="button"
          onClick={() => navigate("/gym/all")}
          className="flex h-[3.15rem] w-[3.15rem] shrink-0 items-center justify-center rounded-full border border-[var(--fx-border)] bg-[var(--fx-surface-2)] text-[var(--fx-text-2)] active:scale-95"
          aria-label="فیلترها"
        >
          <SlidersHorizontal size={18} aria-hidden />
        </button>
      </div>
    </form>
  );
}
