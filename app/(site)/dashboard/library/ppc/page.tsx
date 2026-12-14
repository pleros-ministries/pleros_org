import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryCourse } from "@/components/dashboard/library/library-course";
import { getAppSession } from "@/lib/app-session";
import { libraryLevels } from "@/lib/dashboard/library";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Pleros Perfecting Course" };

/** The Pleros Perfecting Course, opened from its card in Library (Pastor, 12 December 2026). */
export default async function LibraryCoursePage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library/ppc");
  // The person's own course (heard and open), or the curriculum when not enrolled.
  const course = await getSogpDashboardData(session.user.id).catch(() => null);
  const enrolled = Boolean(course && course.learnerState !== "withdrawn");
  return <LibraryCourse levels={libraryLevels(enrolled ? course!.tracks : null)} enrolled={enrolled} />;
}
