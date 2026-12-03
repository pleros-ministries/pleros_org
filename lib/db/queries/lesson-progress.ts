import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

/**
 * `done: false` lets a learner unmark a step they marked by mistake. The first
 * time a teaching is marked listened is kept, so the monthly calendar can place
 * it on its day; unmarking clears it.
 *
 * A lesson finishes on the parts it has (PPC Level 3, 3 December 2026): the
 * teachings recorded without notes, a quiz or a written prompt count their
 * missing parts as done once they're listened to, so they can be completed.
 */
export async function markLessonAudioListened(userId: string, lessonId: number, done = true) {
  const [parts] = await db
    .select({
      notes: sql<boolean>`coalesce(length(${schema.lessons.notesContent}), 0) > 0`,
      quiz: sql<boolean>`exists (select 1 from ${schema.quizQuestions} where ${schema.quizQuestions.lessonId} = ${schema.lessons.id})`,
      written: sql<boolean>`coalesce(length(${schema.lessons.responsePrompt}), 0) > 0`,
    })
    .from(schema.lessons)
    .where(sql`${schema.lessons.id} = ${lessonId}`);
  const missing = listenOnlyParts(parts, done);
  await db
    .insert(schema.studentProgress)
    .values({ userId, lessonId, audioListened: done, audioListenedAt: done ? new Date() : null, ...missing })
    .onConflictDoUpdate({
      target: [schema.studentProgress.userId, schema.studentProgress.lessonId],
      set: { audioListened: done, audioListenedAt: done ? sql`coalesce(${schema.studentProgress.audioListenedAt}, now())` : null, ...missing },
    });
}

/** The parts a lesson doesn't have follow its listen: done with it, undone with it. */
export function listenOnlyParts(parts: { notes: boolean; quiz: boolean; written: boolean } | undefined, done: boolean) {
  if (!parts) return {};
  return {
    ...(parts.notes ? {} : { notesRead: done }),
    ...(parts.quiz ? {} : { quizPassed: done }),
    ...(parts.written ? {} : { writtenApproved: done }),
  };
}

export async function markLessonNotesRead(userId: string, lessonId: number, done = true) {
  await db
    .insert(schema.studentProgress)
    .values({ userId, lessonId, notesRead: done })
    .onConflictDoUpdate({
      target: [schema.studentProgress.userId, schema.studentProgress.lessonId],
      set: { notesRead: done },
    });
}
