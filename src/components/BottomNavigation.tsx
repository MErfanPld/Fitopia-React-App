/**
 * Fitopia navigation
 * Order (RTL): خانه → باشگاه‌ها → اعتبار → نقشه → اشتراک‌ها
 * Mobile: floating pill; خانه raised (design refs)
 * Desktop: thin 68px icon rail (RTL)
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  House,
  Compass,
  MapPinned,
  Wallet,
  UserRound,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  CreditCard,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

type NavItem = {
  id: string;
  to: string;
  label: string;
  icon: typeof House;
  match: (p: string) => boolean;
  primary?: boolean;
};

/** خانه (raised) → باشگاه‌ها → اعتبار → نقشه → اشتراک‌ها */
const primaryNav: NavItem[] = [
  {
    id: "home",
    to: "/home",
    label: "خانه",
    icon: House,
    primary: true,
    match: (p) => p === "/home" || p.startsWith("/home/"),
  },
  {
    id: "explore",
    to: "/gym/all",
    label: "باشگاه‌ها",
    icon: Compass,
    match: (p) =>
      p === "/gym/all" || (p.startsWith("/gym/") && !p.startsWith("/gym-map")),
  },
  {
    id: "credit",
    to: "/gym-access/tokens",
    label: "اعتبار",
    icon: Wallet,
    match: (p) => p.startsWith("/gym-access"),
  },
  {
    id: "map",
    to: "/gym-map",
    label: "نقشه",
    icon: MapPinned,
    match: (p) => p.startsWith("/gym-map"),
  },
  {
    id: "subscriptions",
    to: "/subscriptions",
    label: "اشتراک‌ها",
    icon: CreditCard,
    match: (p) => p.startsWith("/subscriptions"),
  },
];

function isActive(match: NavItem["match"], pathname: string) {
  return match(pathname);
}

function MobileBottomNav({ glass = false }: { glass?: boolean }) {
  const location = useLocation();

  return (
    <nav
      className="fixed inset-x-0 z-50 flex justify-center pointer-events-none md:hidden"
      style={{ bottom: "calc(max(12px, env(safe-area-inset-bottom, 0px)) + 6px)" }}
      aria-label="منوی اصلی"
    >
      <div
        role="list"
        className={`pointer-events-auto relative flex items-center justify-between gap-1 w-[min(calc(100vw-1.5rem),23.75rem)] h-[4.25rem] p-1.5 rounded-[var(--fx-radius-pill)] border border-[var(--fx-border-default)] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl backdrop-saturate-150 ${
          glass ? "bg-[rgba(42,42,47,0.55)]" : "bg-[rgba(42,42,47,0.82)]"
        }`}
      >
        {primaryNav.map(({ id, to, label, icon: Icon, match }) => {
          const current = isActive(match, location.pathname);

          return (
            <Link
              key={id}
              to={to}
              role="listitem"
              aria-label={label}
              aria-current={current ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 min-h-12 min-w-0 no-underline rounded-[var(--fx-radius-card)] px-1 py-1 transition-all duration-300 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-brand)] ${
                current ? "text-[var(--fx-brand)]" : "text-[var(--fx-text-secondary)] active:bg-[rgba(255,255,255,0.06)]"
              }`}
            >
              {current ? (
                <span
                  aria-hidden
                  className="absolute inset-[3px] rounded-[calc(var(--fx-radius-card)-2px)] bg-[var(--fx-white)] transition-all duration-300 ease-out"
                />
              ) : null}
              <Icon
                size={20}
                strokeWidth={current ? 2.15 : 1.75}
                className={`relative z-10 ${current ? "text-[var(--fx-brand)]" : "text-[var(--fx-text-secondary)]"}`}
                aria-hidden
              />
              <span
                className={`relative z-10 text-[10.5px] leading-none tracking-tight ${
                  current
                    ? "font-bold text-[var(--fx-text-on-brand)]"
                    : "font-medium text-[var(--fx-text-tertiary)]"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function DesktopNavRail() {
  const location = useLocation();
  const navigate = useNavigate();
  const { displayName, logout } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [tooltip, setTooltip] = useState<{ label: string; y: number } | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggle = useCallback(() => setExpanded((v) => !v), []);

  useEffect(() => {
    document.documentElement.classList.add("has-nav-rail");
    return () => {
      document.documentElement.classList.remove("has-nav-rail");
    };
  }, []);

  useEffect(() => {
    return () => {
      if (tipTimer.current) clearTimeout(tipTimer.current);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1199px)");
    const onChange = () => {
      if (mq.matches) setExpanded(false);
    };
    mq.addEventListener("change", onChange);
    onChange();
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const showTip = (label: string, el: HTMLElement) => {
    if (expanded) return;
    if (tipTimer.current) clearTimeout(tipTimer.current);
    tipTimer.current = setTimeout(() => {
      const rect = el.getBoundingClientRect();
      setTooltip({ label, y: rect.top + rect.height / 2 });
    }, 140);
  };

  const hideTip = () => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
    setTooltip(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/welcome", { replace: true });
  };

  return (
    <>
      <aside
        className={`hidden md:flex fixed top-0 z-40 h-dvh flex-col bg-[var(--fx-canvas)] border-[var(--fx-border)] transition-[width] duration-200 ease-out overflow-hidden motion-reduce:transition-none start-0 border-e ${
          expanded ? "w-[220px]" : "w-[68px]"
        }`}
        aria-label="ناوبری اصلی"
      >
        <div
          className={`flex h-12 shrink-0 items-center border-b border-white/[0.04] ${
            expanded ? "px-3 gap-2" : "justify-center"
          }`}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[rgba(255,138,36,0.14)]">
            <span className="text-[10.5px] font-black tracking-tight text-[var(--fx-brand)]">F</span>
          </div>
          {expanded && (
            <>
              <span className="text-[13px] font-extrabold text-white/90 tracking-wide">FITOPIA</span>
              <button
                type="button"
                onClick={toggle}
                className="ms-auto flex h-7 w-7 items-center justify-center rounded-lg text-white/60 hover:text-white/75 hover:bg-white/[0.05]"
                aria-label="جمع کردن منو"
              >
                <PanelLeftClose size={14} aria-hidden />
              </button>
            </>
          )}
        </div>

        {!expanded && (
          <div className="flex justify-center py-2">
            <button
              type="button"
              onClick={toggle}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-white/25 hover:text-white/70 hover:bg-white/[0.05]"
              aria-label="باز کردن منو"
              aria-expanded={false}
            >
              <PanelLeftOpen size={14} aria-hidden />
            </button>
          </div>
        )}

        <nav
          className={`flex-1 flex flex-col py-2 gap-0.5 ${
            expanded ? "px-2" : "items-center px-0"
          }`}
        >
          <div className={`flex flex-col gap-0.5 ${expanded ? "" : "items-center"}`}>
            {primaryNav.map((item) => (
              <RailLink
                key={item.id}
                item={item}
                pathname={location.pathname}
                expanded={expanded}
                onTip={showTip}
                onTipHide={hideTip}
                emphasize={!!item.primary}
              />
            ))}
          </div>
        </nav>

        <div
          className={`shrink-0 border-t border-white/[0.04] py-2 ${
            expanded ? "px-2" : "flex justify-center"
          }`}
        >
          <Link
            to="/profile"
            className={`flex items-center rounded-xl no-underline hover:bg-white/[0.04] transition-colors ${
              expanded ? "gap-2 px-2 min-h-9" : "h-8 w-8 justify-center"
            }`}
            aria-label={displayName || "پروفایل"}
            onMouseEnter={(e) => showTip(displayName || "پروفایل", e.currentTarget)}
            onMouseLeave={hideTip}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.05] border border-[var(--fx-border)] text-white/60">
              <UserRound size={14} strokeWidth={1.85} aria-hidden />
            </span>
            {expanded && (
              <span className="text-[13px] font-semibold text-white/70 truncate max-w-[7.5rem]">
                {displayName || "پروفایل"}
              </span>
            )}
          </Link>
          {expanded && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 w-full flex items-center gap-2 rounded-xl px-2 min-h-8 text-white/60 hover:text-[var(--fx-danger)] hover:bg-[var(--fx-danger-soft)] text-[13px]"
            >
              <LogOut size={14} strokeWidth={1.85} aria-hidden />
              خروج
            </button>
          )}
        </div>
      </aside>

      {tooltip && !expanded && (
        <div
          role="tooltip"
          className="hidden md:block fixed z-50 pointer-events-none px-2.5 py-1 rounded-lg bg-[var(--fx-surface)] border border-white/10 text-[10.5px] font-semibold text-white shadow-lg"
          style={{
            insetInlineStart: "4.6rem",
            top: tooltip.y,
            transform: "translateY(-50%)",
          }}
        >
          {tooltip.label}
        </div>
      )}
    </>
  );
}

function RailLink({
  item,
  pathname,
  expanded,
  onTip,
  onTipHide,
  emphasize,
}: {
  item: NavItem;
  pathname: string;
  expanded: boolean;
  onTip: (label: string, el: HTMLElement) => void;
  onTipHide: () => void;
  emphasize?: boolean;
}) {
  const active = isActive(item.match, pathname);
  const Icon = item.icon;

  return (
    <Link
      to={item.to}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      onMouseEnter={(e) => onTip(item.label, e.currentTarget)}
      onMouseLeave={onTipHide}
      className={`relative flex items-center no-underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--fx-brand)]/50 rounded-xl transition-colors duration-150 ${
        expanded ? "gap-2.5 min-h-10 w-full px-2.5" : "h-10 w-10 justify-center"
      } ${
        active
          ? "bg-[rgba(255,138,36,0.14)] text-[var(--fx-brand)]"
          : "text-[var(--fx-text-secondary)] hover:bg-white/[0.04] hover:text-white/85"
      }`}
    >
      {active && (
        <span
          aria-hidden
          className="absolute start-0 top-1/2 -translate-y-1/2 h-3.5 w-[2px] rounded-full bg-[var(--fx-brand)]"
        />
      )}
      <Icon
        size={emphasize || item.primary ? 21 : 19}
        strokeWidth={active ? 2.05 : 1.75}
        className="shrink-0"
        aria-hidden
      />
      {expanded && (
        <span className={`text-[13px] whitespace-nowrap ${active ? "font-bold" : "font-semibold"}`}>
          {item.label}
        </span>
      )}
    </Link>
  );
}

/** `glass`: translucent blurred mobile pill, used where the nav floats over a full-bleed map */
export function BottomNavigation({ glass = false }: { glass?: boolean }) {
  return (
    <>
      <MobileBottomNav glass={glass} />
      <DesktopNavRail />
    </>
  );
}
