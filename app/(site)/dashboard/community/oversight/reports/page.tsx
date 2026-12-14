import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ReportsHome } from "@/components/dashboard/church/oversight-reports/views";
import { getAppSession } from "@/lib/app-session";
import { getOversightReports } from "@/lib/db/queries/oversight-reports";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Reports · Oversight" };

/** Oversight opens here (Pastor, 14 December 2026): the day's reports across the groups you lead. */
export default async function OversightReportsPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const [session, params] = await Promise.all([getAppSession(), searchParams]);
  if (!session) redirect("/login?returnTo=/dashboard/community/oversight/reports");
  const view = await getOversightReports(session.user.id, { day: params.day });
  if (!view) redirect("/dashboard/community");
  return <ReportsHome view={view} />;
}
