"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { getNextLessonNumber } from "@/lib/ppc-content-cms";

import {
  useAudioUpload,
  useFeedback,
  useLessonFields,
  useLevelForm,
  useServerCopy,
} from "./use-form-hooks";
import { useQuizEditor } from "./use-quiz-editor";
import type { ContentCmsClientProps, Lesson, RunAction } from "./types";

/**
 * The editor's shared state: the levels and questions being edited, which
 * level and lesson are chosen, the forms and the messages above them.
 */
export function useContentCms({ levels, initialQuestions }: ContentCmsClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const run: RunAction = (task) =>
    startTransition(async () => {
      await task();
      router.refresh();
    });

  const [levelRecords, setLevelRecords] = useServerCopy(levels);
  const [questions, setQuestions] = useServerCopy(initialQuestions);
  const [activeLevelId, setActiveLevelId] = useState<number | null>(
    levels[0]?.id ?? null,
  );
  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(
    levels[0]?.lessons[0]?.id ?? null,
  );
  const [isCreateLevelOpen, setIsCreateLevelOpen] = useState(levels.length === 0);
  const [isCreateLessonOpen, setIsCreateLessonOpen] = useState(
    (levels[0]?.lessons.length ?? 0) === 0,
  );
  const [deleteConfirmLessonId, setDeleteConfirmLessonId] = useState<
    number | null
  >(null);

  const workspaceFeedback = useFeedback();
  const lessonFeedback = useFeedback();
  const editFields = useLessonFields();
  const newLessonFields = useLessonFields();
  const audio = useAudioUpload();

  const activeLevel = levelRecords.find((l) => l.id === activeLevelId);
  const selectedLesson = activeLevel?.lessons.find(
    (l) => l.id === selectedLessonId,
  );
  const lessonQuestions =
    selectedLessonId != null ? questions[selectedLessonId] ?? [] : [];

  const levelForm = useLevelForm(activeLevel);
  const quiz = useQuizEditor({
    lessonId: selectedLessonId,
    lessonQuestions,
    setQuestions,
    run,
  });

  const resetLessonEditor = (lesson: Lesson | null) => {
    setSelectedLessonId(lesson?.id ?? null);
    if (lesson) {
      editFields.load(lesson);
    } else {
      editFields.clear();
    }
    quiz.resetForLesson();
    setDeleteConfirmLessonId(null);
    lessonFeedback.clear();
    audio.reset();
  };

  return {
    isPending,
    run,
    levelRecords,
    setLevelRecords,
    questions,
    setQuestions,
    activeLevelId,
    setActiveLevelId,
    activeLevel,
    selectedLessonId,
    selectedLesson,
    lessonQuestions,
    nextLessonNumber: getNextLessonNumber(activeLevel?.lessons ?? []),
    isCreateLevelOpen,
    setIsCreateLevelOpen,
    isCreateLessonOpen,
    setIsCreateLessonOpen,
    deleteConfirmLessonId,
    setDeleteConfirmLessonId,
    workspaceFeedback,
    lessonFeedback,
    editFields,
    newLessonFields,
    audio,
    levelForm,
    quiz,
    selectLesson: (lesson: Lesson) => resetLessonEditor(lesson),
    clearSelectedLesson: () => resetLessonEditor(null),
  };
}

export type ContentCms = ReturnType<typeof useContentCms>;
