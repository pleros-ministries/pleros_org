import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SeenLine } from "@/components/community/report/seen-line";
import { DayStatus } from "@/components/community/report/report-history/parts";
import { PastDayView } from "@/components/dashboard/v3/past-day-view";
import { isDateKey } from "@/lib/community/ministry-report";
import { HISTORY_PATH } from "@/lib/community/report-history";
import { seenLine } from "@/lib/community/report-seen";
import { getSeenBy } from "@/lib/db/queries/report-seen";
import { getReportDays } from "@/lib/db/queries/report-history";
import { getPastDay } from "@/lib/dashboard/past-day-data";
import { getDashboardViewer } from "@/lib/dashboard/viewer";
import { lagosToday } from "@/lib/sogp/daily-date";

// Reads the session and params on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "History" };

/** One earlier day of History: Home's past day, with whether and when it was reported. Today is My reports. */
export default async function ReportHistoryDayPage({ params }: { params: Promise<{ date: string }> }) {
  const [viewer, { date }] = await Promise.all([getDashboardViewer(), params]);
  if (!viewer) redirect(`/login?returnTo=${encodeURIComponent(`${HISTORY_PATH}/day/${date}`)}`);
  if (!viewer.capabilities.reporting) redirect("/sogp/enrol");
  const today = lagosToday();
  if (!isDateKey(date) || date >= today) redirect("/dashboard/community/report");
  const [day, [reported], seen] = await Promise.all([getPastDay(viewer, date), getReportDays(viewer.session.user.id, date, date),
    getSeenBy(viewer.session.user.id, [date]).then(byDay => byDay.get(date) ?? []).catch(() => [])]);
  return <PastDayView day={day} status={<DayStatus day={reported} today={today} />} seen={seen.length ? <SeenLine>{seenLine(seen)}</SeenLine> : null} />;
}
