/**
 * Full-screen nearby gym map — bottom nav only (no header)
 * Route: /gym-map
 */

import { useEffect } from "react";
import { BottomNavigation } from "../components/BottomNavigation";
import { GymMap } from "../components/GymMap";

export function GymMapPage() {
  useEffect(() => {
    document.title = "FITOPIA | نقشه باشگاه‌ها";
  }, []);

  return (
    <div className="home-with-rail relative bg-[#07070A]">
      {/* Full viewport under status bar; clear floating bottom nav */}
      <main
        className="fixed inset-0 z-0 pt-[env(safe-area-inset-top,0px)] pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-4"
        style={{ boxSizing: "border-box" }}
      >
        <div className="relative h-full w-full overflow-hidden">
          <GymMap />
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
