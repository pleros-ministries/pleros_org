import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { MeetingsDayMockup } from "./mockup";

export const metadata = { title: "Meetings of the day", robots: { index: false, follow: false } };

/** Mockup (Pastor's call, 29 December 2026): Oversight shows the day's meetings, who led them and who was there. */
export default function Page() {
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <div className="mx-auto w-full max-w-[520px] px-4 pt-3 pb-12"><MeetingsDayMockup /></div>
  </div>;
}
