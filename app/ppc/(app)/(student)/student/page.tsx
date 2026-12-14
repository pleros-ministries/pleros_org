import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { getAppSession } from "@/lib/app-session";
import { toExternalPpcPath } from "@/lib/ppc-access";
import {
  getAllLessonsByLevel,
  getLevels,
  getLessonsByLevel,
} from "@/lib/db/queries/lessons";
import { getGraduations } from "@/lib/db/queries/graduations";
import { StudentDashboardView } from "@/components/ppc/student-dashboard-view";
import { db } from "@/lib/db";
import { studentProgress } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  getCurrentLevelId,
  getDashboardFocus,
  getLevelJourneyRows,
} from "@/lib/student-journey";

export default async function StudentDashboardPage() {
  const session = await getAppSession();
  if (!session) {
    const h = await headers();
    redirect(toExternalPpcPath(h.get("host"), "/login"));
  }

  const userId = session.user.id;
  const [levels, graduations, progress] = await Promise.all([
    getLevels(),
    getGraduations(userId),
    db.select().from(studentProgress).where(eq(studentProgress.userId, userId)),
  ]);
  const graduatedIds = new Set(graduations.map((g) => g.levelId));

  const currentLevel = getCurrentLevelId(
    graduations.map((graduation) => graduation.levelId),
    levels.length,
  );

  const [allCurrentLessons, currentLessons] = await Promise.all([
    getAllLessonsByLevel(currentLevel),
    getLessonsByLevel(currentLevel),
  ]);

  const progressByLesson = new Map(progress.map((pr) => [pr.lessonId, pr]));
  const currentProgress = currentLessons.map((lesson) => {
    const p = progressByLesson.get(lesson.id);
    return {
      lesson,
      completed: p
        ? p.audioListened && p.notesRead && p.quizPassed && p.writtenApproved
        : false,
    };
  });

  const completedCount = currentProgress.filter((p) => p.completed).length;
  const lockedLessonCount = Math.max(
    allCurrentLessons.length - currentLessons.length,
    0,
  );
  const progressPercent =
    allCurrentLessons.length > 0
      ? Math.round((completedCount / allCurrentLessons.length) * 100)
      : 0;
  const nextLesson = currentProgress.find((p) => !p.completed);
  const dashboardFocus = getDashboardFocus({
    currentLevelId: currentLevel,
    completedLessons: completedCount,
    totalLessons: allCurrentLessons.length,
    lockedLessons: lockedLessonCount,
    nextLesson: nextLesson
      ? {
          id: nextLesson.lesson.id,
          lessonNumber: nextLesson.lesson.lessonNumber,
          title: nextLesson.lesson.title,
        }
      : null,
  });
  const pathwayRows = getLevelJourneyRows(levels, graduatedIds, currentLevel);
  return (
    <StudentDashboardView
      studentName={session.user.name}
      currentLevel={currentLevel}
      graduatedLevelCount={graduatedIds.size}
      completedLessonCount={completedCount}
      totalLessonCount={allCurrentLessons.length}
      progressPercent={progressPercent}
      dashboardFocus={dashboardFocus}
      pathwayRows={pathwayRows}
    />
  );
}
