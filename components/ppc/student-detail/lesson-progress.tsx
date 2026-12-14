import { CompletionSignals } from "@/components/ppc/completion-signals";

import { DetailSection } from "./detail-section";
import type { StudentLevelProgress } from "./student-detail-model";

export function LessonProgress({ level }: { level: StudentLevelProgress }) {
  return (
    <DetailSection label="Lesson progress">
      <div className="grid gap-2">
        {level.lessons.map((lesson) => {
          const prog = level.progress.find((p) => p.lessonId === lesson.id);
          return (
            <div
              key={lesson.id}
              className="flex items-center gap-3 rounded-sm border border-zinc-100 px-2 py-1.5"
            >
              <span className="min-w-[20px] text-[10px] text-zinc-400">#{lesson.lessonNumber}</span>
              <span className="flex-1 text-xs text-zinc-700 truncate">{lesson.title}</span>
              <CompletionSignals
                audioListened={prog?.audioListened ?? false}
                notesRead={prog?.notesRead ?? false}
                quizPassed={prog?.quizPassed ?? false}
                writtenApproved={prog?.writtenApproved ?? false}
                compact
              />
            </div>
          );
        })}
      </div>
    </DetailSection>
  );
}
