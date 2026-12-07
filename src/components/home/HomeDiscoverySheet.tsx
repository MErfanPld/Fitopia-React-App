/**
 * Discovery panel — the section that starts right below the membership card and
 * holds the categories, map, popular gyms and banner.
 *
 * It sits in normal page flow right below the card, so it scrolls with the rest
 * of the page and simply gets pushed down when the card is expanded.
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

      <div className="home-discovery-sheet__content">
        <CategorySlider />
        <NearbyGymsMap />
        <PopularGyms />
        <HomeBanner />
      </div>
    </section>
  );
}
