/**
 * Fitopia navigation
 * Order: خانه → باشگاه‌ها → اعتبار → نقشه → اشتراک‌ها
 * Mobile: floating pill, اعتبار raised center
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

/** خانه → باشگاه‌ها → اعتبار (center) → نقشه → پروفایل */
const primaryNav: NavItem[] = [
  {
    id: "home",
    to: "/home",
    label: "خانه",
    icon: House,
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
    primary: true,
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
    // پروفایل از منوی عکس بالای صفحه در دسترس است؛ این جایگاه به اشتراک‌ها می‌رود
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
        className={`pointer-events-auto relative flex items-center justify-between w-[min(calc(100vw-1.5rem),23.75rem)] h-[4.25rem] px-1.5 rounded-full border shadow-[0_10px_32px_rgba(0,0,0,0.45)] ${
          glass
            ? "border-white/[0.16] bg-[rgba(24,24,30,0.38)] backdrop-blur-xl backdrop-saturate-150"
            : "border-[var(--fx-border)] bg-[rgba(18,18,22,0.94)] backdrop-blur-md"
        }`}
        role="list"
      >
        {primaryNav.map(({ id, to, label, icon: Icon, match, primary }) => {
          const current = isActive(match, location.pathname);

          if (primary) {
            return (
              <Link
                key={id}
                to={to}
                role="listitem"
                aria-label={label}
                aria-current={current ? "page" : undefined}
                className="relative flex flex-1 flex-col items-center justify-center gap-0.5 min-h-12 min-w-0 no-underline outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]/70 rounded-full py-1"
              >
                <span
                  className={`flex items-center justify-center rounded-full transition-all duration-200 ease-out motion-reduce:transition-none -mt-5 ${
                    current
                      ? "h-12 w-12 bg-[#FF6A00] text-white shadow-[0_6px_16px_rgba(255,106,0,0.32)]"
                      : "h-11 w-11 bg-[#FF6A00]/90 text-white/95 shadow-[0_4px_12px_rgba(255,106,0,0.22)] active:scale-95"
                  }`}
                >
                  <Icon size={current ? 23 : 21} strokeWidth={current ? 2.15 : 1.9} aria-hidden />
                </span>
                <span className={`text-[11px] font-semibold leading-none tracking-tight ${current ? "text-[#FF6A00]" : "text-[#9B97A2]"}`}>
                  {label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={id}
              to={to}
              role="listitem"
              aria-label={label}
              aria-current={current ? "page" : undefined}
              className="relative flex flex-1 flex-col items-center justify-center gap-0.5 min-h-12 min-w-0 no-underline rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]/60 py-1"
            >
              <span
                className={`flex items-center justify-center h-9 w-9 rounded-full transition-colors duration-200 ease-out motion-reduce:transition-none ${
                  current
                    ? "bg-[rgba(255,106,0,0.14)] text-[#FF6A00]"
                    : "text-[#B0ACB6] active:opacity-70"
                }`}
              >
                <Icon
                  size={20}
                  strokeWidth={current ? 2.05 : 1.7}
                  aria-hidden
                />
              </span>
              <span
                className={`text-[11px] font-semibold leading-none tracking-tight transition-colors duration-200 ${
                  current ? "text-[#FF6A00]" : "text-[#9B97A2]"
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
        className={`hidden md:flex fixed top-0 z-40 h-dvh flex-col bg-[#0B0B0F] border-[var(--fx-border)] transition-[width] duration-200 ease-out overflow-hidden motion-reduce:transition-none start-0 border-e ${
          expanded ? "w-[220px]" : "w-[68px]"
        }`}
        aria-label="ناوبری اصلی"
      >
        <div
          className={`flex h-12 shrink-0 items-center border-b border-white/[0.04] ${
            expanded ? "px-3 gap-2" : "justify-center"
          }`}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[rgba(255,106,0,0.14)]">
            <span className="text-[11px] font-black tracking-tight text-[#FF6A00]">F</span>
          </div>
          {expanded && (
            <>
              <span className="text-[12px] font-extrabold text-white/90 tracking-wide">FITOPIA</span>
              <button
                type="button"
                onClick={toggle}
                className="ms-auto flex h-7 w-7 items-center justify-center rounded-md text-white/60 hover:text-white/75 hover:bg-white/[0.05]"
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
              className="flex h-7 w-7 items-center justify-center rounded-md text-white/25 hover:text-white/70 hover:bg-white/[0.05]"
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
            {primaryNav.slice(0, 2).map((item) => (
              <RailLink
                key={item.id}
                item={item}
                pathname={location.pathname}
                expanded={expanded}
                onTip={showTip}
                onTipHide={hideTip}
              />
            ))}
          </div>

          <div className={`my-1.5 flex ${expanded ? "" : "justify-center"}`}>
            <RailLink
              item={primaryNav[2]}
              pathname={location.pathname}
              expanded={expanded}
              onTip={showTip}
              onTipHide={hideTip}
              emphasize
            />
          </div>

          <div className={`flex flex-col gap-0.5 ${expanded ? "" : "items-center"}`}>
            {primaryNav.slice(3).map((item) => (
              <RailLink
                key={item.id}
                item={item}
                pathname={location.pathname}
                expanded={expanded}
                onTip={showTip}
                onTipHide={hideTip}
              />
            ))}
          </div>

          {expanded && (
            <>
              <div className="my-2 mx-1 border-t border-[var(--fx-border)]" />
              <Link
                to="/subscriptions"
                className={`flex items-center gap-2.5 rounded-xl min-h-9 px-2.5 no-underline text-[12.5px] transition-colors ${
                  location.pathname.startsWith("/subscriptions")
                    ? "bg-[rgba(255,106,0,0.12)] text-[#FF6A00] font-bold"
                    : "text-[#7A7A82] hover:bg-white/[0.04] hover:text-white/80 font-semibold"
                }`}
              >
                <CreditCard size={17} strokeWidth={1.8} aria-hidden />
                اشتراک
              </Link>
            </>
          )}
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
              <span className="text-[12px] font-semibold text-white/70 truncate max-w-[7.5rem]">
                {displayName || "پروفایل"}
              </span>
            )}
          </Link>
          {expanded && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 w-full flex items-center gap-2 rounded-xl px-2 min-h-8 text-white/60 hover:text-red-300 hover:bg-red-500/10 text-[12px]"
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
          className="hidden md:block fixed z-50 pointer-events-none px-2.5 py-1 rounded-md bg-[#16161c] border border-white/10 text-[11px] font-semibold text-white shadow-lg"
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
      className={`relative flex items-center no-underline outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00]/50 rounded-xl transition-colors duration-150 ${
        expanded ? "gap-2.5 min-h-10 w-full px-2.5" : "h-10 w-10 justify-center"
      } ${
        active
          ? "bg-[rgba(255,106,0,0.14)] text-[#FF6A00]"
          : "text-[#7A7A82] hover:bg-white/[0.04] hover:text-white/85"
      }`}
    >
      {active && (
        <span
          aria-hidden
          className="absolute start-0 top-1/2 -translate-y-1/2 h-3.5 w-[2px] rounded-full bg-[#FF6A00]"
        />
      )}
      <Icon
        size={emphasize || item.primary ? 21 : 19}
        strokeWidth={active ? 2.05 : 1.75}
        className="shrink-0"
        aria-hidden
      />
      {expanded && (
        <span className={`text-[12.5px] whitespace-nowrap ${active ? "font-bold" : "font-semibold"}`}>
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
