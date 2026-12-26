import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { HistoryHome } from "@/components/community/report/report-history/history-home";
import { getAppSession } from "@/lib/app-session";
import { getCommunityContext } from "@/lib/community/context";
import { HISTORY_PATH } from "@/lib/community/report-history";
import { canAccessReporting } from "@/lib/community/reporting-access";
import { getFirstReportDay, getReportDays } from "@/lib/db/queries/report-history";
import { lagosToday } from "@/lib/sogp/daily-date";

// Reads the session and searchParams on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "History" };

/** Every week or month since your first report (user, 26 December 2026). */
export default async function ReportHistoryPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [session, ctx, { view }] = await Promise.all([getAppSession(), getCommunityContext(), searchParams]);
  if (!session) redirect(`/login?returnTo=${HISTORY_PATH}`);
  if (!ctx || !(await canAccessReporting(ctx))) redirect("/sogp/enrol");
  const today = lagosToday();
  const first = await getFirstReportDay(ctx.userId) ?? today;
  return <HistoryHome days={await getReportDays(ctx.userId, first, today)} first={first} today={today} initialView={view === "months" ? "months" : "weeks"} />;
}
