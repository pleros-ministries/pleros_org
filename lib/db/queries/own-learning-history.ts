import "server-only";

import { and, eq, inArray, isNotNull, like, not } from "drizzle-orm";

import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";
import { lagosToday } from "@/lib/sogp/daily-date";
import { toLagosDateKey } from "@/lib/sogp/daily-participation";
import { isVideoKey } from "@/lib/sogp/learning-input";
import { pastLearning, type PastLearning } from "@/lib/sogp/past-learning";

import { getSogpDashboardData } from "./sogp";

/**
 * What the signed-in learner completed in SOGP (user, 10 December 2026): each
 * Doctrinal level with its teachings, the podcast, and the months they learnt
 * in. Read-only; shaped by `pastLearning`.
 */
export async function getOwnLearningHistory(userId: string): Promise<PastLearning | null> {
  const course = await getSogpDashboardData(userId);
  if (!course) return null;
  const lessonIds = course.tracks.map(track => track.lesson.id);
  // The days learnt count what the month calendar counts: listening, quizzes, written answers and Pre-SOGP.
  const [progress, episodes, quizzes, written, preparation, again] = await Promise.all([
    lessonIds.length ? db.select({ lessonId: s.studentProgress.lessonId, listenedAt: s.studentProgress.audioListenedAt, quiz: s.studentProgress.highestQuizScore })
      .from(s.studentProgress)
      .where(and(eq(s.studentProgress.userId, userId), inArray(s.studentProgress.lessonId, lessonIds))) : [],
    db.select({ guid: s.podcastEpisodeProgress.episodeGuid, at: s.podcastEpisodeProgress.listenedAt })
      .from(s.podcastEpisodeProgress)
      .where(and(eq(s.podcastEpisodeProgress.userId, userId), not(like(s.podcastEpisodeProgress.episodeGuid, "teaching:%")))),
    db.select({ at: s.quizAttempts.createdAt }).from(s.quizAttempts).where(eq(s.quizAttempts.userId, userId)),
    db.select({ at: s.writtenSubmissions.submittedAt }).from(s.writtenSubmissions).where(and(eq(s.writtenSubmissions.userId, userId), isNotNull(s.writtenSubmissions.submittedAt))),
    db.select({ at: s.sogpPreparationCompletions.completedAt }).from(s.sogpPreparationCompletions).where(eq(s.sogpPreparationCompletions.enrollmentId, course.enrollment.id)),
    // Hearing an episode again is a day learnt, never another episode finished (27 December 2026).
    db.select({ at: s.sogpEpisodeRelistens.heardAt }).from(s.sogpEpisodeRelistens).where(eq(s.sogpEpisodeRelistens.userId, userId)),
  ]);
  const byLesson = new Map(progress.map(row => [row.lessonId, row]));
  const dateOf = (value: Date | null) => value ? toLagosDateKey(value) : null;

  return pastLearning({
    todayKey: lagosToday(),
    startKey: toLagosDateKey(new Date(course.cohort.startsAt)),
    tracks: course.tracks.filter(track => track.dayNumber != null).map(track => {
      const row = byLesson.get(track.lesson.id);
      return {
        level: track.curriculumLevel,
        order: track.curriculumOrder,
        dayNumber: track.dayNumber!,
        title: track.lesson.title,
        listened: track.progress.audioListened,
        listenedOn: dateOf(row?.listenedAt ?? null),
        quiz: row?.quiz ?? null,
        open: track.accessible,
      };
    }),
    episodeDays: episodes.filter(row => !isVideoKey(row.guid)).map(row => toLagosDateKey(row.at)),
    videoDays: episodes.filter(row => isVideoKey(row.guid)).map(row => toLagosDateKey(row.at)),
    otherDays: [...quizzes, ...written, ...preparation, ...again].flatMap(row => row.at ? [toLagosDateKey(row.at)] : []),
  });
}
