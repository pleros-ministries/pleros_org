import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryAdvanced } from "@/components/dashboard/library/library-advanced";
import { getAppSession } from "@/lib/app-session";
import { getAdvancedPpcLessons, isSogpEnrolled } from "@/lib/db/queries/advanced-ppc";
import { hasAdvancedSogpInterest } from "@/lib/db/queries/advanced-sogp-interest";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Advanced PPC" };

/** Advanced PPC (PPC 5), opened from its card in Library (Pastor, 12 December 2026): its teachings, or Coming soon. */
export default async function LibraryAdvancedPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library/advanced-ppc");
  const [lessons, enrolled, registered] = await Promise.all([
    getAdvancedPpcLessons(session.user.id),
    isSogpEnrolled(session.user.id).catch(() => false),
    hasAdvancedSogpInterest(session.user.id).catch(() => false),
  ]);
  return <LibraryAdvanced teachings={lessons.map(({ lessonId, lessonNumber, title, heard }) => ({ lessonId, lessonNumber, title, heard }))} enrolled={enrolled} registered={registered} />;
}
