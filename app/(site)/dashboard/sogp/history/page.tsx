import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LearningHistoryView } from "@/components/sogp/learning/learning-history";
import { getAppSession } from "@/lib/app-session";
import { getOwnLearningHistory } from "@/lib/db/queries/own-learning-history";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Your history" };

/** What you completed in SOGP (user, 10 December 2026): by level and the podcast, or `?view=month`. */
export default async function LearningHistoryPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp/history");
  const [history, query] = await Promise.all([getOwnLearningHistory(session.user.id), searchParams]);
  if (!history) redirect("/sogp/enrol");
  return <LearningHistoryView history={history} view={query.view === "month" ? "month" : "sogp"} />;
}
