import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { MyReportsSummaryMockup } from "./mockup";

export const metadata = { title: "My reports by day, week and month", robots: { index: false, follow: false } };

/** Mockup (Pastor, 15 December 2026): people see their own reports as a leader does, by day, week and month. */
export default function MyReportsSummaryPreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <div className="mx-auto w-full max-w-[520px] px-4 pt-3 pb-12"><MyReportsSummaryMockup /></div>
  </div>;
}
