import { useState, useEffect, useRef } from "react";
import { User, LogOut, CreditCard, MessageSquare, Info, Phone, Dumbbell, UserRound, Users } from "lucide-react";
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
  const { logout, displayName } = useAuth();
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
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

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

  const handleProfileClick = () => {
    setOpen(false);
    navigate("/profile");
  };

  const handleLogoutClick = async () => {
    setLoading(true);
    try {
      await logout();
      setOpen(false);
      navigate("/welcome", { replace: true });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const name = displayName || "کاربر عزیز";

  return (
    <>
      <header className="relative z-40 w-full">
        <div className="home-shell home-pad pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <div className="flex items-center gap-3">
            {/* Brand mark — visual start in RTL screenshots is opposite of avatar */}
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="order-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--fx-radius-card)] bg-[linear-gradient(145deg,var(--fx-brand-light),var(--fx-brand))] text-[22px] font-black leading-none text-[var(--fx-text-on-brand)] shadow-[0_6px_18px_rgba(255,138,36,0.28)] active:scale-95 transition-transform"
              aria-label="منو"
              aria-expanded={sidebarOpen}
            >
              f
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

            <div className="relative order-1" ref={ref}>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-[var(--fx-brand)]/25 to-white/5 border border-[var(--fx-brand)]/40 inline-flex items-center justify-center p-0 hover:border-[var(--fx-brand)]/70 transition-colors"
                aria-label="منوی کاربر"
                aria-expanded={open}
                aria-haspopup="menu"
              >
                {avatarSrc ? (
                  <img src={avatarSrc} alt="" onError={onAvatarError} className="h-full w-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-[var(--fx-brand)]" strokeWidth={1.75} aria-hidden />
                )}
              </button>

              {open && (
                <div
                  role="menu"
                  className="absolute left-0 top-12 w-52 rounded-2xl border border-[var(--fx-border)] bg-[var(--fx-surface-2)] elevation-3 overflow-hidden z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleProfileClick}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-white/85 hover:bg-white/[0.05] text-right"
                  >
                    <User size={16} aria-hidden />
                    پروفایل
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => { setOpen(false); navigate("/subscriptions"); }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-white/85 hover:bg-white/[0.05] text-right border-t border-[var(--fx-border)]"
                  >
                    <CreditCard size={16} aria-hidden />
                    اشتراک من
                  </button>
                  {([["/my-coach", "مربی من", UserRound], ["/coaches", "مربیان", Users], ["/my-programs", "برنامه‌های من", Dumbbell], ["/support", "تیکت پشتیبانی", MessageSquare], ["/about", "درباره ما", Info], ["/contact", "تماس با ما", Phone]] as const).map(([to, label, Icon]) => (
                    <button
                      key={to}
                      type="button"
                      role="menuitem"
                      onClick={() => { setOpen(false); navigate(to); }}
                      className="w-full flex items-center gap-2 px-4 py-3 text-sm text-white/85 hover:bg-white/[0.05] text-right border-t border-[var(--fx-border)]"
                    >
                      <Icon size={16} aria-hidden />
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    disabled={loading}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-[var(--fx-danger)] hover:bg-[var(--fx-danger-soft)] text-right border-t border-[var(--fx-border)]"
                  >
                    <LogOut size={16} aria-hidden />
                    {loading ? "در حال خروج..." : "خروج"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <SidebarMenu isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </>
  );
}
