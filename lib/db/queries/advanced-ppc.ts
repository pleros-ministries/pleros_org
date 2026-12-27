import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";

import { ADVANCED_PPC_LEVEL } from "@/lib/dashboard/library";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";

export type AdvancedPpcLesson = { lessonId: number; lessonNumber: number; title: string; audioUrl: string | null; notesContent: string | null; heard: boolean };

/**
 * Advanced PPC's teachings (PPC 5): level 5's published lessons in their order (the number's hundreds is the
 * CDO course, `advancedCourses`), each with whether this person has listened to it. Empty until admins publish one, which keeps Advanced PPC Coming soon.
 */
export async function getAdvancedPpcLessons(userId: string): Promise<AdvancedPpcLesson[]> {
  const rows = await db
    .select({ lessonId: s.lessons.id, lessonNumber: s.lessons.lessonNumber, title: s.lessons.title, audioUrl: s.lessons.audioUrl, notesContent: s.lessons.notesContent, heard: s.studentProgress.audioListened })
    .from(s.lessons)
    .leftJoin(s.studentProgress, and(eq(s.studentProgress.lessonId, s.lessons.id), eq(s.studentProgress.userId, userId)))
    .where(and(eq(s.lessons.levelId, ADVANCED_PPC_LEVEL), eq(s.lessons.status, "published")))
    .orderBy(asc(s.lessons.lessonNumber));
  return rows.map(row => ({ ...row, heard: Boolean(row.heard) }));
}

/** Whether this person is enrolled in SOGP: their latest enrolment, unless they withdrew (as Library reads it). */
export async function isSogpEnrolled(userId: string): Promise<boolean> {
  const [row] = await db.select({ status: s.sogpEnrollments.status }).from(s.sogpEnrollments)
    .where(eq(s.sogpEnrollments.userId, userId)).orderBy(desc(s.sogpEnrollments.createdAt)).limit(1);
  return Boolean(row && row.status !== "withdrawn");
}
