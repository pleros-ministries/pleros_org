import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { MonthView } from "@/components/dashboard/month/month-view";
import { getAppSession } from "@/lib/app-session";
import { reportableDateKeys } from "@/lib/community/ministry-report";
import { getDashboardViewer } from "@/lib/dashboard/viewer";
import { getMonthCalendarData } from "@/lib/dashboard/month-data";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getOwnSogpLearning } from "@/lib/db/queries/sogp-learning";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "This month" };

/** The shared month (Pastor, 25 November 2026): what you did each day, and your plan to the month's end; `?month=2026-10` steps back. */
export default async function SogpMonthPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp/month");
  const userId = session.user.id;
  const [course, state, viewer, query] = await Promise.all([getSogpDashboardData(userId), getOwnSogpLearning(userId).catch(() => null), getDashboardViewer(), searchParams]);
  if (!course) redirect("/sogp/enrol");
  const data = await getMonthCalendarData(userId, { state, course, monthKey: query.month });
  // A missing Prayer Watch or Bible reading links to My reports while the day can still be reported.
  return <MonthView data={data} reportDays={viewer?.capabilities.reporting ? reportableDateKeys(data.todayKey) : null} />;
}
