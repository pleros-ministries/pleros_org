import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { OversightReportsMockup } from "./mockup";

export const metadata = { title: "Oversight, reports first", robots: { index: false, follow: false } };

/** Mockup (Pastor's voice note, 14 December 2026): Oversight opens on reports; tap a group, then a person. */
export default function OversightReportsPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <div className="mx-auto w-full max-w-[520px] px-4 pt-3 pb-12"><OversightReportsMockup /></div>
  </div>;
}
