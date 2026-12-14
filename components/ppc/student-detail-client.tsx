"use client";

import { useState } from "react";

import { AdminControls } from "@/components/ppc/student-detail/admin-controls";
import { LessonProgress } from "@/components/ppc/student-detail/lesson-progress";
import { LevelTabs } from "@/components/ppc/student-detail/level-tabs";
import { StudentHeader } from "@/components/ppc/student-detail/student-header";
import type { StudentDetailClientProps } from "@/components/ppc/student-detail/student-detail-model";
import { SubmissionList } from "@/components/ppc/student-detail/submission-list";
import { ThreadList } from "@/components/ppc/student-detail/thread-list";
import { useStudentDetailActions } from "@/components/ppc/student-detail/use-student-detail-actions";

export function StudentDetailClient({
  student,
  levelProgress,
  submissions,
  threads,
  isAdmin,
}: StudentDetailClientProps) {
  const [activeLevel, setActiveLevel] = useState(1);
  const [expandedSub, setExpandedSub] = useState<number | null>(null);
  const actions = useStudentDetailActions(student.id);

  const currentLP = levelProgress.find((lp) => lp.levelId === activeLevel);
  const levelSubs = submissions.filter((s) => s.levelId === activeLevel);

  return (
    <div className="grid gap-4">
      <StudentHeader student={student} />
      <LevelTabs levelProgress={levelProgress} activeLevel={activeLevel} onSelect={setActiveLevel} />
      {currentLP && <LessonProgress level={currentLP} />}
      {levelSubs.length > 0 && (
        <SubmissionList
          submissions={levelSubs}
          expandedId={expandedSub}
          onExpand={setExpandedSub}
          actions={actions}
        />
      )}
      {threads.length > 0 && <ThreadList threads={threads} />}
      {isAdmin && (
        <AdminControls
          activeLevel={activeLevel}
          graduated={currentLP?.graduated ?? false}
          actions={actions}
        />
      )}
    </div>
  );
}
