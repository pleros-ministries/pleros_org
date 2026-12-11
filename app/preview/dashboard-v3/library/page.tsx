import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { LibraryMockup } from "./mockup";

export const metadata = { title: "Library preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 11 December 2026): Library as all our resources in one place, the perfecting course first. */
export default function LibraryPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <LibraryMockup />
  </div>;
}
