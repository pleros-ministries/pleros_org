import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DashboardFooter } from "@/components/dashboard/dashboard-footer";
import { PastDayView } from "@/components/dashboard/v3/past-day-view";
import { getPastDay } from "@/lib/dashboard/past-day-data";
import { getDashboardViewer } from "@/lib/dashboard/viewer";
import { lagosToday } from "@/lib/sogp/daily-date";

// Reads the session and params on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Your day" };

/** An earlier day on its own page (Pastor, 11 December 2026), opened from Home's week. */
export default async function PastDayPage({ params }: { params: Promise<{ date: string }> }) {
  const [{ date }, viewer] = await Promise.all([params, getDashboardViewer()]);
  if (!viewer) redirect(`/login?returnTo=${encodeURIComponent(`/dashboard/day/${date}`)}`);
  // Only real earlier days: today and later are Home.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || date >= lagosToday()) redirect("/dashboard");
  const day = await getPastDay(viewer, date);
  return <>
    <PastDayView day={day} />
    <DashboardFooter />
  </>;
}
