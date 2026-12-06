/**
 * Route-level error boundary: a render error (or a failed lazy chunk) shows a recoverable Persian
 * screen instead of a blank page. Resets automatically when the route changes.
 */

import { Component, type ErrorInfo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertCircle, Home, RefreshCw } from "lucide-react";

interface BoundaryProps {
  children: ReactNode;
  resetKey: string;
}
interface BoundaryState {
  error: Error | null;
}

const CHUNK_RE = /dynamically imported module|Loading chunk|Importing a module script failed/i;

class Boundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // message only — never log state/props that could carry tokens
    console.error("UI error:", error.message, info.componentStack?.split("\n")[1]?.trim() ?? "");
  }

  componentDidUpdate(prev: BoundaryProps) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const isChunk = CHUNK_RE.test(error.message);
    return (
      <div role="alert" className="min-h-dvh bg-[var(--fx-canvas)] flex flex-col items-center justify-center gap-5 px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--fx-brand)]/30 bg-[var(--fx-brand)]/10">
          <AlertCircle className="text-[var(--fx-brand)]" size={30} aria-hidden />
        </div>
        <div className="space-y-2 max-w-sm">
          <h1 className="fx-page-title font-extrabold">مشکلی پیش آمد</h1>
          <p className="text-sm leading-relaxed text-white/60">
            {isChunk
              ? "نسخه‌ی جدیدی از برنامه منتشر شده است. صفحه را دوباره بارگذاری کنید."
              : "این بخش درست بارگذاری نشد. می‌توانید دوباره تلاش کنید یا به صفحه‌ی اصلی برگردید."}
          </p>
        </div>
        <div className="flex w-full max-w-xs flex-col gap-2.5">
          <button
            type="button"
            onClick={() => (isChunk ? window.location.reload() : this.setState({ error: null }))}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--fx-brand)] px-5 text-sm font-bold text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fx-brand-light)]"
          >
            <RefreshCw size={16} aria-hidden /> {isChunk ? "بارگذاری دوباره" : "تلاش مجدد"}
          </button>
          <button
            type="button"
            onClick={() => window.location.assign("/home")}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--fx-border-strong)] bg-white/[0.04] px-5 text-sm font-semibold text-white/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fx-brand-light)]"
          >
            <Home size={16} aria-hidden /> صفحه اصلی
          </button>
        </div>
      </div>
    );
  }
}

export function ErrorBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <Boundary resetKey={pathname}>{children}</Boundary>;
}
