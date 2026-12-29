import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { ReportSeenMockup } from "./mockup";

export const metadata = { title: "Report seen", robots: { index: false, follow: false } };

/** Mockup (Pastor's call, 29 December 2026): a leader marks a report as seen, and the person who sent it knows. */
export default function Page() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <div className="mx-auto w-full max-w-[520px] px-4 pt-3 pb-12"><ReportSeenMockup /></div>
  </div>;
}
