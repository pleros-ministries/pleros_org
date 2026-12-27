import { redirect } from "next/navigation";
import { getAppSession } from "@/lib/app-session";
import { getOwnLearningView } from "@/lib/db/queries/sogp-learning-view";
import { LearningBoundary } from "@/components/sogp/learning/learning-boundary";

// Reads the session on every request (Cache Components).
export const instant = false;
/** A video on the Video series path (user, 27 December 2026). */
export default async function SogpWatchPage({ searchParams }: { searchParams: Promise<{ video?: string; play?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp/watch");
  const data = await getOwnLearningView(session.user.id);
  if (!data) redirect("/sogp/enrol");
  const { video, play } = await searchParams;
  return <LearningBoundary mode="watch" initialData={data} requestedVideo={video} play={play === "1"} />;
}
