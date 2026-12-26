import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { GroupQuestionsWaiting } from "@/components/dashboard/church/group-oversight-view";
import { getAppSession } from "@/lib/app-session";
import { getGroupOversight } from "@/lib/db/queries/group-oversight";
import { listOwnWaitingQuestions } from "@/lib/db/queries/sogp-episode-questions";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Questions waiting" };

/** The viewer's own unanswered questions, then the leaders they oversee who have some: names and counts only. */
export default async function QuestionsWaitingPage({ searchParams }: { searchParams: Promise<{ under?: string }> }) {
  const [session, { under }] = await Promise.all([getAppSession(), searchParams]);
  if (!session) redirect("/login?returnTo=/dashboard/community/oversight/questions");
  const [data, own] = await Promise.all([getGroupOversight(session.user.id, { under }), under ? [] : listOwnWaitingQuestions(session.user.id)]);
  if (!data) redirect("/dashboard/community");
  return <GroupQuestionsWaiting data={data} own={own} />;
}
