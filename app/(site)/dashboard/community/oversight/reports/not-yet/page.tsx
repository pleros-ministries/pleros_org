import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { NotYetView } from "@/components/dashboard/church/oversight-reports/views";
import { getAppSession } from "@/lib/app-session";
import { getOversightReports } from "@/lib/db/queries/oversight-reports";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Not yet reported · Oversight" };

/** Everyone still to report across your groups; `?missed=1`, only those with days missed. */
export default async function OversightNotYetPage({ searchParams }: { searchParams: Promise<{ day?: string; missed?: string }> }) {
  const [session, params] = await Promise.all([getAppSession(), searchParams]);
  if (!session) redirect("/login?returnTo=/dashboard/community/oversight/reports/not-yet");
  const view = await getOversightReports(session.user.id, { day: params.day });
  if (!view) redirect("/dashboard/community");
  return <NotYetView view={view} missed={params.missed === "1"} />;
}
