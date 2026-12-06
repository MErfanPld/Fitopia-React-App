import { useState, useEffect, useRef } from "react";
import { User, Menu } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useProfile } from "../context/ProfileContext";
import { mediaUrl } from "../config";
import { useNavigate, useLocation } from "react-router-dom";
import SidebarMenu from "./SidebarMenu";

function greetingByHour(): string {
  const h = new Date().getHours();
  if (h < 5) return "شب بخیر";
  if (h < 12) return "صبح بخیر";
  if (h < 17) return "ظهر بخیر";
  if (h < 21) return "عصر بخیر";
  return "شب بخیر";
}

function clearScrollLock() {
  document.documentElement.classList.remove("drawer-open");
  document.body.classList.remove("drawer-open");
  document.body.style.overflow = "";
  document.documentElement.style.overflow = "";
}

type HeaderProps = {
  showGreeting?: boolean;
};

export function Header({ showGreeting = false }: HeaderProps) {
  const { displayName } = useAuth();
  const { profile, refresh: refreshProfile } = useProfile();
  const [imgFailed, setImgFailed] = useState(false);
  const retried = useRef(false);
  const avatarSrc = !imgFailed ? mediaUrl(profile?.avatar ?? null) : null;
  const onAvatarError = () => {
    if (!retried.current) {
      retried.current = true;
      void refreshProfile();
    } else {
      setImgFailed(true);
    }
  };
  useEffect(() => {
    setImgFailed(false);
  }, [profile?.avatar]);
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSidebarOpen(false);
    clearScrollLock();
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      menuBtnRef.current?.focus();
    };
  }, [sidebarOpen]);

  useEffect(() => {
    return () => clearScrollLock();
  }, []);

  const openSidebar = () => setSidebarOpen(true);
  const name = displayName || "کاربر عزیز";

  return (
    <>
      <header className="relative z-40 w-full">
        <div className="home-shell home-pad pb-3 pt-[max(0.9rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-4">
            {/* Avatar — opens the profile directly (the old dropdown now lives in the sidebar) */}
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="order-1 h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--fx-brand)]/40 bg-gradient-to-br from-[var(--fx-brand)]/25 to-white/5 p-0 hover:border-[var(--fx-brand)]/70 transition-colors inline-flex items-center justify-center"
              aria-label="پروفایل من"
            >
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt=""
                  onError={onAvatarError}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-5 w-5 text-[var(--fx-brand)]" strokeWidth={1.75} aria-hidden />
              )}
            </button>

            {showGreeting ? (
              <div className="order-2 min-w-0 flex-1 text-right">
                <p className="truncate text-[15px] font-extrabold leading-tight text-[var(--fx-text-primary)]">
                  {greetingByHour()}، {name.split(" ")[0]}
                </p>
                <p className="mt-1 line-clamp-1 text-[10.5px] font-medium leading-relaxed text-[var(--fx-text-tertiary)]">
                  باشگاه و فعالیت بعدی‌ات را پیدا کن
                </p>
              </div>
            ) : (
              <div className="order-2 flex-1 min-w-0" aria-hidden />
            )}

            <button
              ref={menuBtnRef}
              type="button"
              onClick={openSidebar}
              className="order-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--fx-radius-card)] border border-[var(--fx-border-default)] bg-[var(--fx-surface)] text-[var(--fx-text-secondary)] active:scale-95 transition-transform"
              aria-label="باز کردن منو"
              aria-expanded={sidebarOpen}
              aria-controls="app-sidebar"
            >
              <Menu size={20} strokeWidth={1.9} aria-hidden />
            </button>

            {/* Brand mark — also opens the sidebar */}
            <button
              type="button"
              onClick={openSidebar}
              className="order-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--fx-radius-card)] bg-[linear-gradient(145deg,var(--fx-brand-light),var(--fx-brand))] text-[22px] font-black leading-none text-[var(--fx-text-on-brand)] shadow-[0_6px_18px_rgba(255,138,36,0.28)] active:scale-95 transition-transform"
              aria-label="فیتوپیا — باز کردن منو"
            >
              f
            </button>
          </div>
        </div>
      </header>

      <SidebarMenu isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </>
  );
}
