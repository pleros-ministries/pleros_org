import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { ReportCardMockup } from "./mockup";

export const metadata = { title: "Weekly report card", robots: { index: false, follow: false } };

/** Mockup (Pastor's call, 29 December 2026): last week's report card pops up on You Home and opens a designed page. */
export default function Page() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <div className="mx-auto w-full max-w-[520px] px-4 pt-3 pb-12"><ReportCardMockup /></div>
  </div>;
}
