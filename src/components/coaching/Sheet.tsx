/** Bottom sheet used by the coaching pages (portal, scroll lock, Esc / backdrop to close). */
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" dir="rtl" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-label="بستن" />
      <div className="relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-[var(--fx-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-right sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-white/80" aria-label="بستن"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export const inputCls = "w-full min-h-12 rounded-2xl border border-white/10 bg-white/[0.05] px-4 text-[15px] text-white placeholder:text-white/35 focus:border-[var(--fx-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--fx-brand)]/25";
export const labelCls = "mb-1.5 mt-3 block text-xs font-bold text-white/70";
export const cardCls = "rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)]";
export const faNum = (n: number | string) => (typeof n === "number" ? n.toLocaleString("fa-IR") : String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]));
