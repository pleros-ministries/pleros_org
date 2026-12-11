import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { CommunityBoxesMockup } from "./mockup";

export const metadata = { title: "Community Home as numbered boxes preview", robots: { index: false, follow: false } };

/** Mockup (Pastor, 11 December 2026): Community Home as the same numbered boxes as You Home. */
export default function CommunityBoxesPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <CommunityBoxesMockup />
  </div>;
}
