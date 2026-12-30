import { connection } from "next/server";

import { GroupReportsView, ReportsHome } from "@/components/dashboard/church/oversight-reports/views";
import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import type { OversightReportsView } from "@/lib/db/queries/oversight-reports";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

export const metadata = { title: "Oversight reports (live components)", robots: { index: false, follow: false } };
// Reads the clock and searchParams on every request (Cache Components).
export const instant = false;

/** The real Oversight Reports views on sample data: `?view=group`. People don't open here (no sign-in). */
export default async function OversightReportsLivePreview({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await connection();
  const { view } = await searchParams;
  const today = lagosToday();
  const at = (h: number, m: number) => `${today}T${String(h - 1).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`;
  // Sample people only.
  const person = (name: string, group: string, extra: Partial<OversightReportsView["people"][number]> = {}) => ({ userId: name, name, reported: false, at: null, missed: 0, groupName: group, ...extra });
  const meeting = (id: number, ago: number, kind: "Prayer" | "Teaching", leader: string, time: string, length: string, venue: string, workers: number, members: number, taught: string | null = null) =>
    ({ id, day: shiftDate(today, -ago), kind: `${kind} meeting`, prayer: kind === "Prayer", leaderId: leader, leader, group: "Campus fellowship", time, length, venue, taught, workers, members });
  const data: OversightReportsView = {
    role: "leader", today, day: today, sub: "4 groups you lead · 16 people in all", updates: 2, others: 0, group: null,
    days: [0.9, 0.8, 0.85, 0.6, 0.7, 0.4, 0.56].map((share, index) => ({ key: shiftDate(today, index - 6), share })),
    people: [
      person("Musa Ibrahim", "Campus fellowship", { missed: 3 }), person("Chinedu Obi", "Campus fellowship"), person("Sola Ajayi", "Thursday Bible study", { missed: 4 }),
      person("Bisi Coker", "Thursday Bible study"), person("Halima Sule", "New believers", { missed: 7 }), person("Peter Okon", "New believers"), person("Dayo Ogun", "New believers"),
      person("Tolu Adebayo", "Campus fellowship", { reported: true, at: at(20, 42) }), person("Kemi Okafor", "Campus fellowship", { seen: true, reported: true, at: at(21, 5) }),
      person("Grace Eze", "Campus fellowship", { reported: true, at: at(19, 58) }), person("Funmi Lawal", "Campus fellowship", { reported: true, at: at(21, 20) }),
      person("Ade Bello", "Campus fellowship", { reported: true, at: at(20, 15) }), person("Ifeoma Nwosu", "Thursday Bible study", { reported: true, at: at(21, 1) }),
      person("Ngozi Uche", "Yaba leaders", { reported: true, at: at(20, 30) }), person("Femi Oyelaran", "Yaba leaders", { reported: true, at: at(20, 50) }), person("Joy Ekpo", "New believers", { reported: true, at: at(21, 12) }),
    ],
    meetings: [
      meeting(1, 0, "Prayer", "Funmi Lawal", "6 am to 7:30 am", "1 hr 30 min", "Unilag chapel hall", 4, 14), meeting(2, 0, "Teaching", "Ade Bello", "2 pm to 4 pm", "2 hr", "Yaba centre", 6, 25, "The new creation"),
      meeting(3, 1, "Prayer", "Ade Bello", "8:30 pm to 9 pm", "30 min", "Online", 5, 17), meeting(4, 3, "Teaching", "Oluwaseun Adebayo", "5:30 pm to 7 pm", "1 hr 30 min", "Church hall", 3, 9, "Faith that works"),
    ],
    groups: [{ id: 4, name: "New believers", left: 3, total: 4 }, { id: 1, name: "Campus fellowship", left: 2, total: 7 }, { id: 2, name: "Thursday Bible study", left: 2, total: 3 }, { id: 3, name: "Yaba leaders", left: 0, total: 2 }],
  };
  const group = { ...data, people: data.people.filter(row => row.groupName === "Campus fellowship").map(row => ({ ...row, groupName: null })), group: { id: 1, name: "Campus fellowship", leader: null, yours: true },
    groups: [{ id: 9, name: "Tolu’s discipleship group", left: 1, total: 5 }, { id: 10, name: "Unilag outreach team", left: 0, total: 4 }] };
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3>
    <p className="px-4 pt-3 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <div className="mx-auto w-full max-w-[640px] px-4 pt-2 pb-10">
      {view === "group" ? <GroupReportsView view={group} /> : <ReportsHome view={data} />}
    </div>
  </div>;
}
