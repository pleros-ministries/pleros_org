import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { GroupReportsView } from "@/components/dashboard/church/oversight-reports/views";
import { getAppSession } from "@/lib/app-session";
import { getOversightReports } from "@/lib/db/queries/oversight-reports";

// Reads the session and params on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Group reports · Oversight" };

/** One group in your oversight with the day's reports: tapped straight into from Reports, never folded open. */
export default async function OversightGroupReportsPage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ day?: string }> }) {
  const [session, { groupId }, query] = await Promise.all([getAppSession(), params, searchParams]);
  if (!session) redirect("/login?returnTo=/dashboard/community/oversight/reports");
  if (!/^\d{1,9}$/.test(groupId)) notFound();
  const view = await getOversightReports(session.user.id, { day: query.day, groupId: Number(groupId) });
  if (!view) notFound();
  return <GroupReportsView view={view} />;
}
