/**
 * Shared page chrome for authenticated app screens.
 * Matches Fitopia design refs: dark canvas, home-pad, bottom-nav clearance.
 */
import type { ReactNode } from "react";
import { Header } from "../Header";
import { BottomNavigation } from "../BottomNavigation";

type PageShellProps = {
  children: ReactNode;
  /** Show greeting block in header (home only) */
  showGreeting?: boolean;
  /** Hide bottom nav (e.g. map full-bleed handles its own) */
  hideNav?: boolean;
  /** Glass nav over map */
  glassNav?: boolean;
  /** Extra class on outer wrapper */
  className?: string;
  /** Constrain content width (default max-w-lg mobile marketplace) */
  contentClassName?: string;
};

export function PageShell({
  children,
  showGreeting = false,
  hideNav = false,
  glassNav = false,
  className = "",
  contentClassName = "mx-auto flex w-full max-w-lg flex-col gap-[var(--fx-space-24)]"
}: PageShellProps) {
  return (
    <div className={`min-h-dvh bg-[var(--fx-bg)] text-right home-with-rail ${className}`.trim()}>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,_rgba(255,138,36,0.08),_transparent_55%)]"
      />
      <Header showGreeting={showGreeting} />
      <main
        className={`relative z-10 home-shell home-pad ${
          hideNav
            ? "pb-4"
            : "pb-[calc(6.75rem+env(safe-area-inset-bottom))] md:pb-12"
        }`}
      >
        <div className={contentClassName}>{children}</div>
      </main>
      {!hideNav ? <BottomNavigation glass={glassNav} /> : null}
    </div>
  );
}
