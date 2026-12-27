import { redirect } from "next/navigation";
import { getAppSession } from "@/lib/app-session";
import { getOwnLearningView } from "@/lib/db/queries/sogp-learning-view";
import { LearningBoundary } from "@/components/sogp/learning/learning-boundary";

// Reads the session on every request (Cache Components).
export const instant = false;
export default async function SogpListeningPage({ searchParams }: { searchParams: Promise<{ day?: string; episode?: string; play?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp/listen");
  const data = await getOwnLearningView(session.user.id);
  if (!data) redirect("/sogp/enrol");
  const { day: dayParam, episode, play } = await searchParams;
  const day = Number(dayParam);
  return <LearningBoundary mode="listen" initialData={data} requestedDay={Number.isSafeInteger(day) && day > 0 ? day : undefined} requestedEpisode={episode} play={play === "1"} />;
}
