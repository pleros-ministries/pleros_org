import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { LearningLevelView } from "@/components/sogp/learning/learning-history";
import { getAppSession } from "@/lib/app-session";
import { getOwnLearningHistory } from "@/lib/db/queries/own-learning-history";

// Reads the session and params on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Your history" };

/** One Doctrinal level's teachings, to go back over (user, 10 December 2026). */
export default async function LearningLevelPage({ params }: { params: Promise<{ level: string }> }) {
  const [session, { level }] = await Promise.all([getAppSession(), params]);
  if (!session) redirect(`/login?returnTo=/dashboard/sogp/history/level/${encodeURIComponent(level)}`);
  const history = await getOwnLearningHistory(session.user.id);
  if (!history) redirect("/sogp/enrol");
  const found = history.levels.find(item => String(item.level) === level);
  if (!found) notFound();
  return <LearningLevelView level={found} />;
}
