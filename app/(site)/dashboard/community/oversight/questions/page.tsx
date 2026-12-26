import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { GroupQuestionsWaiting } from "@/components/dashboard/church/group-oversight-view";
import { getAppSession } from "@/lib/app-session";
import { listOwnWaitingQuestions } from "@/lib/db/queries/sogp-episode-questions";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Questions waiting" };

/** The viewer's own unanswered questions; the bell's older question notifications open here. */
export default async function QuestionsWaitingPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/community/oversight/questions");
  return <GroupQuestionsWaiting own={await listOwnWaitingQuestions(session.user.id)} />;
}
