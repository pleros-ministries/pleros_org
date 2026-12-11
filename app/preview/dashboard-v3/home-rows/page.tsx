import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { HomeRowsMockup } from "./mockup";

export const metadata = { title: "You Home as light rows preview", robots: { index: false, follow: false } };

/** Mockup (user, 11 December 2026): You Home towards Insight Timer and Tiimo — light rows, one round control each. */
export default function HomeRowsPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <HomeRowsMockup />
  </div>;
}
