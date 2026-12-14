import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryVideos } from "@/components/dashboard/library/library-videos";
import { getAppSession } from "@/lib/app-session";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Video series" };

/** Every video in Library, opened from its Video series card (user, 14 December 2026). */
export default async function LibraryVideosPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library/videos");
  return <LibraryVideos series={getDiscipleshipJourneySeriesCards()} />;
}
