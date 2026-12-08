import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { HomeTasksMockup } from "./mockup";

export const metadata = { title: "You Home as today’s tasks preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 6 December 2026): You Home enumerates the day's tasks in God's purpose. */
export default function HomeTasksPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <HomeTasksMockup />
  </div>;
}
