import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { HomeSoulMockup } from "./mockup";

export const metadata = { title: "You Home with illustrated cards preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 10 December 2026): the task list read soulless, so the day comes back as cards. */
export default function HomeSoulPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <HomeSoulMockup />
  </div>;
}
