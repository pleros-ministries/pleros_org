import { dashboardFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { DoctrinalLevelsMockup } from "./mockup";

export const metadata = { title: "Doctrinal levels preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 2 December 2026): the Doctrinal path's levels are PPC's Levels 1 to 3, chosen like the Podcast path. */
export default function DoctrinalLevelsPreview() {
  return <div className={`${dashboardFont.className} ${styles.root}`} data-dashboard-v3>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <DoctrinalLevelsMockup />
  </div>;
}
