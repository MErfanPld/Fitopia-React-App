/**
 * Discovery panel — the section that starts right below the membership card and
 * holds the categories, map, popular gyms and banner.
 *
 * It does not move on its own: its height is simply the space left under the
 * orange card, so it only slides up/down when that card is expanded/collapsed.
 * The content scrolls inside the panel.
 */

import { CategorySlider } from "../CategorySlider";
import { NearbyGymsMap } from "../NearbyGymsMap";
import { PopularGyms } from "../PopularGyms";
import { HomeBanner } from "./HomeBanner";

type Props = {
  /** Height of the panel when it rests just below the membership card. */
  collapsedHeight: number;
};

export function HomeDiscoverySheet({ collapsedHeight }: Props) {
  return (
    <section
      className="home-discovery-sheet"
      style={{ height: collapsedHeight }}
      aria-label="دسته‌بندی‌ها و باشگاه‌ها"
    >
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
