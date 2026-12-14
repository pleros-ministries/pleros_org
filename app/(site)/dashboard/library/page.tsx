import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryHome } from "@/components/dashboard/library/library-home";
import { fetchAnchorEpisodes } from "@/lib/anchor-rss";
import { getAppSession } from "@/lib/app-session";
import { courseTotals, libraryLevels, libraryVideoCount, podcastProgress } from "@/lib/dashboard/library";
import { getPodcastEpisodeProgress } from "@/lib/db/queries/podcast-progress";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Library" };

export default async function DashboardLibraryPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library");
  // The course's count from the person's own course (or the curriculum when not enrolled), and the podcast's
  // from the feed and what they've listened to. Either unreadable, its card shows without a count.
  const [course, episodes, listened] = await Promise.all([
    getSogpDashboardData(session.user.id).catch(() => null),
    fetchAnchorEpisodes().catch(() => []),
    getPodcastEpisodeProgress(session.user.id).catch(() => null),
  ]);
  const enrolled = Boolean(course && course.learnerState !== "withdrawn");
  const podcast = listened ? podcastProgress(episodes.map(episode => episode.guid), listened) : null;
  return <LibraryHome course={courseTotals(libraryLevels(enrolled ? course!.tracks : null))} enrolled={enrolled} podcast={podcast} videoCount={libraryVideoCount(discipleshipFoundationsVideos.length, getDiscipleshipJourneySeriesCards())} />;
}
