import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { SavedPeopleMockup } from "./mockup";

export const metadata = { title: "Saved people under a report row", robots: { index: false, follow: false } };

/** Mockup (14 December 2026): what a saved evangelism or discipleship report shows under its row. */
export default function ReportSavedPeoplePreview() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <div className="mx-auto w-full max-w-[520px] px-4 pt-3 pb-12"><SavedPeopleMockup /></div>
  </div>;
}
