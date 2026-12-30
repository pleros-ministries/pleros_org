import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PeriodView } from "@/components/community/report/report-history/period-view";
import { CardOpened } from "@/components/community/report/report-card/card-opened";
import { getAppSession } from "@/lib/app-session";
import { getCommunityContext } from "@/lib/community/context";
import { countedDays, HISTORY_PATH, parsePeriod } from "@/lib/community/report-history";
import { canAccessReporting } from "@/lib/community/reporting-access";
import { lastWeek } from "@/lib/community/report-card";
import { weekSeenLine } from "@/lib/community/report-seen";
import { getSeenBy } from "@/lib/db/queries/report-seen";
import { enumerateDateKeys } from "@/lib/sogp/daily-participation";
import { getFirstReportDay, getReportCardRows, getReportDays, getReportTotals } from "@/lib/db/queries/report-history";
import { lagosToday } from "@/lib/sogp/daily-date";

// Reads the session and params on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "History" };

/** One week, month or run of chosen dates: `2026-12-07_2026-12-13`. */
export default async function ReportHistoryPeriodPage({ params }: { params: Promise<{ period: string }> }) {
  const [session, ctx, { period: slug }] = await Promise.all([getAppSession(), getCommunityContext(), params]);
  if (!session) redirect(`/login?returnTo=${encodeURIComponent(`${HISTORY_PATH}/${slug}`)}`);
  if (!ctx || !(await canAccessReporting(ctx))) redirect("/sogp/enrol");
  const today = lagosToday();
  const period = parsePeriod(slug);
  const first = await getFirstReportDay(ctx.userId) ?? today;
  const counted = period ? countedDays(period, first, today) : null;
  if (!period || !counted) redirect(HISTORY_PATH);
  if (period.kind === "week") {
    const [days, rows, seen] = await Promise.all([
      getReportDays(ctx.userId, counted.from, counted.to), getReportCardRows(ctx.userId, period, counted),
      getSeenBy(ctx.userId, enumerateDateKeys(counted.from, counted.to)).catch(() => new Map()),
    ]);
    return <>
      <PeriodView period={period} days={days} card={{ rows, seen: weekSeenLine(seen, days.filter(day => day.at).length) }} first={first} today={today} />
      {period.from === lastWeek(today).from ? <CardOpened weekStart={period.from} /> : null}
    </>;
  }
  const [days, totals] = await Promise.all([getReportDays(ctx.userId, counted.from, counted.to), getReportTotals(ctx.userId, counted.from, counted.to)]);
  return <PeriodView period={period} days={days} totals={totals} first={first} today={today} />;
}
