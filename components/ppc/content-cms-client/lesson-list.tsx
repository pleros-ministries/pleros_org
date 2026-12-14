"use client";

import { cn } from "@/lib/utils";

import { getLessonListStatus, getSavedLessonReadiness } from "./helpers";
import type { Lesson, QuestionsByLesson } from "./types";

/** The chosen level's lessons, each with its question count and state. */
export function LessonList({
  lessons,
  questions,
  selectedLessonId,
  onSelect,
}: {
  lessons: Lesson[];
  questions: QuestionsByLesson;
  selectedLessonId: number | null;
  onSelect: (lesson: Lesson) => void;
}) {
  return (
    <div className="grid content-start gap-1 rounded-sm border border-zinc-200 bg-white p-2">
      {lessons.length ? (
        lessons.map((lesson) => (
          <LessonListItem
            key={lesson.id}
            lesson={lesson}
            questions={questions}
            isSelected={selectedLessonId === lesson.id}
            onSelect={onSelect}
          />
        ))
      ) : (
        <div className="rounded-sm border border-dashed border-zinc-200 px-3 py-6 text-center text-xs text-zinc-400">
          No lessons yet for this level
        </div>
      )}
    </div>
  );
}

function LessonListItem({
  lesson,
  questions,
  isSelected,
  onSelect,
}: {
  lesson: Lesson;
  questions: QuestionsByLesson;
  isSelected: boolean;
  onSelect: (lesson: Lesson) => void;
}) {
  const readiness = getSavedLessonReadiness(lesson, questions);
  const { meta, dotClassName } = getLessonListStatus(lesson, readiness.isReady);

  return (
    <button
      onClick={() => onSelect(lesson)}
      className={cn(
        "flex items-center gap-2 rounded-sm border px-2 py-2 text-left transition-colors",
        isSelected
          ? "border-zinc-400 bg-zinc-50"
          : "border-zinc-200 bg-white hover:bg-zinc-50",
      )}
    >
      <div className="grid shrink-0 justify-items-center gap-1">
        <span className="text-[10px] text-zinc-400">{lesson.lessonNumber}</span>
        <span className={cn("size-1.5 rounded-full", dotClassName)} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-zinc-700">
          {lesson.title}
        </p>
        <p className="text-[10px] text-zinc-400">
          {(questions[lesson.id] ?? []).length} questions
          {" · "}
          {meta}
        </p>
      </div>
    </button>
  );
}
