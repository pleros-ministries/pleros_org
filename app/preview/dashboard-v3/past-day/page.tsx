import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { PastDayView } from "@/components/dashboard/v3/past-day-view";
import { pastDayTasks } from "@/lib/dashboard/past-day";

export const metadata = { title: "A past day preview", robots: { index: false, follow: false } };

const row = (category: "devotional" | "ministry" | "meetings", status: string) => ({ category, title: category, description: "", status, tone: "neutral" as const });

/** An earlier day on its own page (Pastor, 11 December 2026), with sample data. */
export default function PastDayPreview() {
  const day = pastDayTasks({
    prayer: { watches: ["morning", "evening"], otherTimes: 0 },
    bible: { book: "Romans", chapter: 4 },
    teaching: { title: "Bibliology", heard: true },
    assessment: { done: true },
    reports: { rows: [row("ministry", "Reported"), row("meetings", "Not reported")], kinds: { evangelism: 0, discipleship: 2 } },
    online: ["whatsapp"],
    assignment: { goals: 0 },
  });
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <PastDayView day={{ dateKey: "2026-12-08", ...day, editable: true, until: "2026-12-15", reporting: true }} />
  </div>;
}
