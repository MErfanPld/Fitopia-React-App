/**
 * Full-bleed nearby gym map — glass bottom nav floats over the map (no header)
 * Route: /gym-map
 */

import { useEffect, useState } from "react";
import { BottomNavigation } from "../components/BottomNavigation";
import { GymMap } from "../components/GymMap";

export function GymMapPage() {
  const [sheetOpen, setSheetOpen] = useState(false);
  useEffect(() => {
    document.title = "FITOPIA | نقشه باشگاه‌ها";
  }, []);

  return (
    <div className="home-with-rail relative bg-[var(--fx-canvas)]">
      {/* Full-bleed map down to the screen bottom; the glass nav floats over it */}
      <main
        className="fixed inset-0 z-0 pt-[env(safe-area-inset-top,0px)]"
        style={{ boxSizing: "border-box" }}
      >
        <div className="relative h-full w-full overflow-hidden">
          <GymMap onSheetOpenChange={setSheetOpen} />
        </div>
      </main>
      {!sheetOpen ? <BottomNavigation glass /> : null}
    </div>
  );
}
