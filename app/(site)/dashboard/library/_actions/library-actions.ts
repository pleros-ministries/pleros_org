"use server";

import { revalidatePath } from "next/cache";

import { getDashboardActionSession } from "@/lib/dashboard-action-session";
import { revalidateReportingViews } from "@/lib/dashboard/revalidate-reporting";
import { markLessonAudioListened } from "@/lib/db/queries/lesson-progress";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";

const FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * Tick a Perfecting Course teaching heard in Library (Pastor, 11 December 2026; user, 12 December 2026:
 * any teaching, wherever it was heard, open yet or not). The same save as the lesson page's Mark
 * listened, so it counts the same; only the person's own, published course teachings.
 */
export async function markTeachingHeardAction(input: { lessonId: number; heard: boolean }) {
  const session = await getDashboardActionSession();
  if (!session) return { ok: false as const, error: "Sign in to keep track of your teachings." };
  if (!Number.isInteger(input?.lessonId) || typeof input?.heard !== "boolean") return { ok: false as const, error: FAILED };
  try {
    const course = await getSogpDashboardData(session.user.id);
    if (!course || course.learnerState === "withdrawn") return { ok: false as const, error: "Enrol in SOGP to keep track of your teachings." };
    const track = course.tracks.find(item => item.lesson.id === input.lessonId && item.lesson.status === "published");
    if (!track) return { ok: false as const, error: "That teaching isn’t in your course." };
    await markLessonAudioListened(session.user.id, input.lessonId, input.heard);
    revalidateReportingViews();
    revalidatePath("/dashboard/library");
    revalidatePath("/dashboard/library/ppc");
    return { ok: true as const };
  } catch {
    return { ok: false as const, error: FAILED };
  }
}
