import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryHome } from "@/components/dashboard/library/library-home";
import { getAppSession } from "@/lib/app-session";
import { libraryLevels } from "@/lib/dashboard/library";
import { hasAdvancedSogpInterest } from "@/lib/db/queries/advanced-sogp-interest";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Library" };

export default async function DashboardLibraryPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library");
  // The perfecting course from the person's own course (heard and open), or as the curriculum when not enrolled.
  const [course, advancedInterest] = await Promise.all([
    getSogpDashboardData(session.user.id).catch(() => null),
    hasAdvancedSogpInterest(session.user.id).catch(() => false),
  ]);
  const enrolled = Boolean(course && course.learnerState !== "withdrawn");
  return <LibraryHome levels={libraryLevels(enrolled ? course!.tracks : null)} enrolled={enrolled} advancedInterest={advancedInterest} series={getDiscipleshipJourneySeriesCards()} />;
}
