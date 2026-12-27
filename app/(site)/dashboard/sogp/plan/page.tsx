import { redirect } from "next/navigation";
import { getAppSession } from "@/lib/app-session";
import { getOwnLearningView } from "@/lib/db/queries/sogp-learning-view";
import { LearningBoundary } from "@/components/sogp/learning/learning-boundary";
import { isPodcastGuid, isPodcastPath } from "@/lib/sogp/learning-input";

// Reads the session on every request (Cache Components).
export const instant = false;
export default async function SogpPlanPage({ searchParams }: { searchParams: Promise<{ path?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp/plan");
  const data = await getOwnLearningView(session.user.id);
  if (!data) redirect("/sogp/enrol");
  const { path } = await searchParams;
  const requestedPath = path === "podcast_one" || path === "podcast_two" || path === "traditional" ? path : undefined;
  // Episodes are chosen in the Podcast sheet (user, 27 December 2026); only a saved podcast plan is edited here.
  const plan = data.state?.plan, podcastPlan = Boolean(plan && [...plan.episodeGuids, ...plan.historyEpisodeGuids].every(isPodcastGuid));
  const wantsPodcast = requestedPath ? requestedPath !== "traditional" : isPodcastPath(data.state?.path);
  // Videos are chosen by series, in their own sheet.
  if (!requestedPath && data.state?.path === "video") redirect("/dashboard/sogp/path?open=video");
  if (wantsPodcast && !podcastPlan) redirect("/dashboard/sogp/path?open=podcast");
  if (!wantsPodcast && !requestedPath && !plan) redirect("/dashboard/sogp/path");
  return <LearningBoundary mode="plan" initialData={data} requestedPath={requestedPath} />;
}
