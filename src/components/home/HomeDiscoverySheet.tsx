/**
 * Discovery panel — the section under the fixed membership card that holds the
 * categories, map, popular gyms and banner.
 *
 * It sits below the static stage (header + search + orange card) and only its
 * own content scrolls; the card and the bottom navigation never move.
 */

import { CategorySlider } from "../CategorySlider";
import { NearbyGymsMap } from "../NearbyGymsMap";
import { PopularGyms } from "../PopularGyms";
import { HomeBanner } from "./HomeBanner";

export function HomeDiscoverySheet() {
  return (
    <section className="home-discovery-sheet" aria-label="دسته‌بندی‌ها و باشگاه‌ها">
      <div className="home-discovery-sheet__chrome" aria-hidden>
        <span className="home-discovery-sheet__grip" />
      </div>

      <div className="home-discovery-sheet__content hide-scrollbar">
        <CategorySlider />
        <NearbyGymsMap />
        <PopularGyms />
        <HomeBanner />
      </div>
    </section>
  );
}
