/**
 * Full-screen nearby gym map
 * Route: /gym-map
 */

import { useEffect } from "react";
import { Header } from "../components/Header";
import { BottomNavigation } from "../components/BottomNavigation";
import { GymMap } from "../components/GymMap";

export function GymMapPage() {
  useEffect(() => {
    document.title = "FITOPIA | نقشه باشگاه‌ها";
  }, []);

  return (
    <div className="home-with-rail relative bg-[#07070A]">
      <Header />
      {/* Extra bottom padding so map clears the floating bottom nav cleanly */}
      <main
        className="fixed inset-0 z-0 pt-14 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pt-16 md:pb-4"
        style={{ boxSizing: "border-box" }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-none">
          <GymMap />
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
