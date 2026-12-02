import { dashboardFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { BiblePlanLinkMockup } from "./mockup";

export const metadata = { title: "Bible plan link preview", robots: { index: false, follow: false } };

/** Mockup (user, 2 December 2026): making the reading plan easy to find in the Bible reading drawer. */
export default function BiblePlanLinkPreview() {
  return <div className={`${dashboardFont.className} ${styles.root}`} data-dashboard-v3>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <BiblePlanLinkMockup />
  </div>;
}
