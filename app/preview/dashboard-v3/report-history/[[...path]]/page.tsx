import { HistoryHome } from "@/components/community/report/report-history/history-home";
import { DayStatus } from "@/components/community/report/report-history/parts";
import { PeriodView } from "@/components/community/report/report-history/period-view";
import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { PastDayView } from "@/components/dashboard/v3/past-day-view";
import { cardRows } from "@/lib/community/report-card";
import { countedDays, parsePeriod, weekdayIndex, type ReportDay } from "@/lib/community/report-history";
import { pastDayTasks } from "@/lib/dashboard/past-day";
import { shiftDate } from "@/lib/sogp/daily-date";
import { enumerateDateKeys } from "@/lib/sogp/daily-participation";

export const metadata = { title: "Report history (live components)", robots: { index: false, follow: false } };
// Reads params and searchParams on every request (Cache Components).
export const instant = false;

const BASE = "/preview/dashboard-v3/report-history", TODAY = "2026-12-18", FIRST = "2026-10-01";
const MISSED = new Set(["2026-12-09", "2026-12-04", "2026-12-06", "2026-11-29", "2026-11-21", "2026-11-12", "2026-11-08", "2026-11-03", "2026-10-31", "2026-10-25", "2026-10-18", "2026-10-11", "2026-10-07"]);
const sampleDay = (key: string, index: number): ReportDay => key === TODAY ? { key, share: .5, at: null } : MISSED.has(key) ? { key, share: index % 2 ? .5 : 0, at: null }
  : { key, share: 1, at: index % 9 === 4 ? `${shiftDate(key, 1)}T07:10:00Z` : `${key}T${19 + index % 2}:${10 + index * 7 % 50}:00Z` };
const row = (category: "ministry" | "meetings", status: string) => ({ category, title: category, description: "", status, tone: "neutral" as const });

/** The real report History pages on sample data: `/2026-11-01_2026-11-30` opens a month, `/day/2026-12-09` a day. */
export default async function ReportHistoryPreview({ params, searchParams }: { params: Promise<{ path?: string[] }>; searchParams: Promise<{ view?: string }> }) {
  const [{ path = [] }, { view }] = await Promise.all([params, searchParams]);
  const days = enumerateDateKeys(FIRST, TODAY).map(sampleDay);
  const day = path[0] === "day" ? days.find(entry => entry.key === path[1]) : undefined;
  const period = path.length === 1 ? parsePeriod(path[0]!) : null, counted = period ? countedDays(period, FIRST, TODAY) : null;
  const inside = counted ? days.filter(entry => entry.key >= counted.from && entry.key <= counted.to) : [], done = inside.filter(entry => entry.at);
  const people = done.filter(entry => weekdayIndex(entry.key) === 5).length * 3;
  const totals: [string, string][] = [["Prayer Watch", `${done.length * 2} of ${inside.length * 3} watches`], ["Bible reading", `${done.length} of ${inside.length} days · ${done.length * 2} chapters`], ["Hearing the word", `${done.length} of ${inside.length} days`],
    ["Online ministry", `${Math.ceil(done.length / 2)} of ${inside.length} days`], ["Evangelism", people ? `${people} people reached` : "No one reached"], ["Discipleship", "2 people followed up"], ["Meetings", "1 meeting"]];
  // A week's sample report card.
  const keys = done.map(entry => entry.key), some = (every: number) => keys.filter((_, index) => index % every === 0);
  const act = (kind: "outreach" | "follow_up" | "prayer_meeting", key: string) => ({ kind, activityDate: key, peopleCount: kind === "prayer_meeting" ? 0 : 3, followUps: 0, reachedOnline: 0, reachedOffline: 0 });
  const card = period?.kind === "week" && counted ? { seen: done.length > 1 ? `Tunde Bakare has seen ${done.length - 1} of your ${done.length} reports` : null, rows: cardRows(period, counted, { prayer: keys.flatMap(key => [{ day: key, watch: true }, { day: key, watch: true }]), bible: keys.map(key => ({ day: key, chapters: 3 })), heard: some(2), online: some(2), onlineSince: "2026-12-11",
    activities: [...some(3).map(key => act("outreach", key)), ...some(2).map(key => act("follow_up", key)), ...some(3).map(key => act("prayer_meeting", key))] }) } : undefined;
  const tasks = pastDayTasks({ prayer: { watches: day?.at ? ["morning", "evening"] : [], otherTimes: 0 }, bible: Boolean(day?.at), teaching: { title: "Bibliology", heard: Boolean(day?.at) }, assessment: { done: false },
    reports: { rows: [row("ministry", day?.at ? "Reported" : "Not reported"), row("meetings", "Not reported")], kinds: { evangelism: 0, discipleship: day?.at ? 2 : 0 } }, online: day?.at ? ["whatsapp"] : [], assignment: { goals: 0 } });
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 pt-3 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <div className="px-4 pt-3 pb-10">
      {day ? <PastDayView status={<DayStatus day={day} today={TODAY} />} day={{ dateKey: day.key, ...tasks, editable: day.key >= shiftDate(TODAY, -7), until: shiftDate(day.key, 7), reporting: true }} />
        : period && counted ? <PeriodView period={period} days={inside} totals={totals} card={card} first={FIRST} today={TODAY} base={BASE} />
        : <HistoryHome days={days} first={FIRST} today={TODAY} initialView={view === "months" ? "months" : "weeks"} base={BASE} />}
    </div>
  </div>;
}
