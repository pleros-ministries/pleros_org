import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { HomeNumberedMockup } from "./mockup";

export const metadata = { title: "You Home, numbered, preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 11 December 2026, second review): the tasks numbered again under three groups. */
export default function HomeNumberedPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <HomeNumberedMockup />
  </div>;
}
