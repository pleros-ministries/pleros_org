import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryHome } from "@/components/dashboard/library/library-home";
import { fetchAnchorEpisodes } from "@/lib/anchor-rss";
import { getAppSession } from "@/lib/app-session";
import { courseTotals, libraryLevels, libraryWelcomeCards, podcastProgress } from "@/lib/dashboard/library";
import { getReminderPreferences } from "@/lib/db/queries/notification-preferences";
import { getPodcastEpisodeProgress } from "@/lib/db/queries/podcast-progress";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";
import { getWelcomePackHubCards } from "@/lib/welcome-pack-hub";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Library" };

export default async function DashboardLibraryPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library");
  // The course's count from the person's own course (or the curriculum when not enrolled), and the podcast's
  // from the feed and what they've listened to. Either unreadable, its card shows without a count.
  // App and reminders shows Done once reminders are saved; unreadable, it shows without.
  const [course, episodes, listened, reminders] = await Promise.all([
    getSogpDashboardData(session.user.id).catch(() => null),
    fetchAnchorEpisodes().catch(() => []),
    getPodcastEpisodeProgress(session.user.id).catch(() => null),
    getReminderPreferences(session.user.id).catch(() => null),
  ]);
  const enrolled = Boolean(course && course.learnerState !== "withdrawn");
  const podcast = listened ? podcastProgress(episodes.map(episode => episode.guid), listened) : null;
  return <LibraryHome course={courseTotals(libraryLevels(enrolled ? course!.tracks : null))} enrolled={enrolled} podcast={podcast} welcome={libraryWelcomeCards(getWelcomePackHubCards(), Boolean(reminders?.remindersSavedAt))} series={getDiscipleshipJourneySeriesCards()} />;
}
