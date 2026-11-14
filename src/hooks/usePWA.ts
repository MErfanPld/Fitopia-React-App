/**
 * @file usePWA.ts
 * @description Advanced React Custom Hook for tracking Progressive Web App (PWA) lifecycle.
 * Manages:
 * - Real-time online/offline connectivity status
 * - Intercepting and deferring the browser's native installation prompt
 * - Automatic background service worker updates and notification state
 */

import { useState, useEffect } from "react";

/**
 * Custom interface for the standard of browser beforeinstallprompt support.
 */
export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// ── One shared install-prompt store (several components use this hook; listening once avoids duplicate
// preventDefault calls). We only defer the browser's own install banner when OUR install UI can actually
// be shown; otherwise the event is left alone so the browser can show its native banner.
const A2HS_DISMISS_KEY = "fitopia_a2hs_dismissed";
const A2HS_DISMISS_DAYS = 7;

function customInstallUiSuppressed(): boolean {
  try {
    if (window.self !== window.top) return true; // map gym-detail iframe
  } catch {
    return true;
  }
  try {
    const ts = Number(localStorage.getItem(A2HS_DISMISS_KEY));
    return Number.isFinite(ts) && ts > 0 && Date.now() - ts < A2HS_DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

let sharedPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(e: BeforeInstallPromptEvent | null) => void>();
const setSharedPrompt = (e: BeforeInstallPromptEvent | null) => {
  sharedPrompt = e;
  promptListeners.forEach((l) => l(e));
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    if (customInstallUiSuppressed()) return; // let the browser handle it natively
    e.preventDefault(); // defer: shown later from our own «نصب» button via prompt()
    setSharedPrompt(e as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setSharedPrompt(null));
}

export function usePWA() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(sharedPrompt);
  const [isInstallable, setIsInstallable] = useState(!!sharedPrompt);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    // 1. Connectivity Status Handlers
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // 2. Installation prompt (shared store above)
    const onPrompt = (e: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(e);
      setIsInstallable(!!e);
    };
    promptListeners.add(onPrompt);

    // If app is already running in standalone display mode (installed)
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstallable(false);
    }

    // 3. Service Worker Update Detection
    // We register a callback on navigator.serviceWorker to see if there is an update waiting
    let isInsideIframe = false;
    try {
      isInsideIframe = window.self !== window.top;
    } catch {
      isInsideIframe = true;
    }

    if ("serviceWorker" in navigator && !isInsideIframe) {
      navigator.serviceWorker.ready
        .then((reg) => {
          setSwRegistration(reg);
          
          // Check if an update is already waiting (installed status)
          if (reg.waiting) {
            setUpdateAvailable(true);
          }

          // Listen for new service worker being installed
          reg.addEventListener("updatefound", () => {
            const newSW = reg.installing;
            if (newSW) {
              newSW.addEventListener("statechange", () => {
                if (newSW.state === "installed" && navigator.serviceWorker.controller) {
                  setUpdateAvailable(true);
                }
              });
            }
          });
        })
        .catch((err) => {
          console.warn("FITOPIA PWA: Service worker ready probe bypassed inside iframe container:", err);
        });
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      promptListeners.delete(onPrompt);
    };
  }, []);

  // Trigger Native Install Prompt
  const installApp = async () => {
    if (!deferredPrompt) return false;
    
    // Show prompt overlay
    await deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    
    // a prompt event can be used only once
    setSharedPrompt(null);
    return choiceResult.outcome === "accepted";
  };

  // Perform Service Worker Update
  const updateApp = () => {
    if (swRegistration && swRegistration.waiting) {
      // Send postmessage to active service worker to prompt SKIP_WAITING
      swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
      
      // Reload page to activate the update
      window.location.reload();
    }
  };

  return {
    isOffline,
    isInstallable,
    updateAvailable,
    installApp,
    updateApp,
  };
}
