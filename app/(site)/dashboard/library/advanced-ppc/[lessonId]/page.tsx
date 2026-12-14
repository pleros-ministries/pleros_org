import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AdvancedTeachingView } from "@/components/dashboard/library/advanced-teaching";
import { getAppSession } from "@/lib/app-session";
import { advancedPlace } from "@/lib/dashboard/library";
import { getAdvancedPpcLessons, isSogpEnrolled } from "@/lib/db/queries/advanced-ppc";

// Reads the session and params on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Advanced PPC" };

/** An Advanced PPC teaching on its own page, for people enrolled in SOGP; others go back to Advanced PPC to enrol. */
export default async function AdvancedTeachingPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId: raw } = await params;
  const lessonId = Number(raw);
  if (!Number.isInteger(lessonId) || lessonId <= 0) notFound();
  const session = await getAppSession();
  if (!session) redirect(`/login?returnTo=/dashboard/library/advanced-ppc/${lessonId}`);
  const [lessons, enrolled] = await Promise.all([getAdvancedPpcLessons(session.user.id), isSogpEnrolled(session.user.id)]);
  if (!enrolled) redirect("/dashboard/library/advanced-ppc");
  const lesson = lessons.find(item => item.lessonId === lessonId);
  const place = advancedPlace(lessons, lessonId);
  if (!lesson || !place) notFound();
  const neighbour = (item: typeof lesson | null) => item ? { lessonId: item.lessonId, title: item.title } : null;
  return <AdvancedTeachingView key={lessonId} lessonId={lessonId} title={lesson.title} audioUrl={lesson.audioUrl} notesContent={lesson.notesContent} heard={lesson.heard}
    position={place.position} total={place.total} previous={neighbour(place.previous)} next={neighbour(place.next)} />;
}
