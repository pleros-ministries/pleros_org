"use client";

import { useState } from "react";

import {
  createNewLesson,
  publishLessonAction,
  removeLessonAction,
  unpublishLessonAction,
  updateLessonContent,
} from "@/app/ppc/_actions/content-actions";
import {
  getLessonDeletionState,
  renumberLessonsForTarget,
} from "@/lib/ppc-content-cms";

import {
  addLessonToLevel,
  applySavedLesson,
  normalizeLessonRecord,
  pickNeighbour,
  removeLessonFromLevel,
  setLessonStatus,
} from "./helpers";
import type { ContentCms } from "./use-content-cms";
import type { AudioUploadTarget, LessonStatus } from "./types";

/** Creating, saving, publishing and deleting lessons, and their audio. */
export function useLessonActions(cms: ContentCms) {
  const {
    activeLevel,
    audio,
    editFields,
    lessonFeedback,
    newLessonFields,
    run,
    selectedLesson,
    selectedLessonId,
    setIsCreateLessonOpen,
    setLevelRecords,
    workspaceFeedback,
  } = cms;
  const [newLessonError, setNewLessonError] = useState<string | null>(null);

  const fieldsFor = (target: AudioUploadTarget) =>
    target === "create" ? newLessonFields : editFields;

  const confirmLessonSaved = (message: string) => {
    lessonFeedback.show(message);
    workspaceFeedback.clear();
    audio.reset();
  };

  const toggleCreateLesson = () => {
    setIsCreateLessonOpen((current) => !current);
    setNewLessonError(null);
  };

  const createLesson = () => {
    if (!activeLevel) return;
    if (!newLessonFields.title.trim()) {
      setNewLessonError("Lesson title is required.");
      return;
    }

    run(async () => {
      const createdLesson = await createNewLesson({
        levelId: activeLevel.id,
        lessonNumber: cms.nextLessonNumber,
        title: newLessonFields.title.trim(),
        ...newLessonFields.audioDraft,
        notesContent: newLessonFields.notes.trim() || undefined,
        responsePrompt: newLessonFields.responsePrompt.trim() || null,
        responseMarkingGuide: newLessonFields.markingGuide.trim() || null,
      });

      if (!createdLesson) return;

      const lesson = normalizeLessonRecord(createdLesson);
      setLevelRecords((prev) => addLessonToLevel(prev, activeLevel.id, lesson));
      cms.setQuestions((prev) => ({ ...prev, [lesson.id]: [] }));
      newLessonFields.clear();
      setNewLessonError(null);
      setIsCreateLessonOpen(false);
      cms.selectLesson(lesson);
      confirmLessonSaved("New lesson created.");
    });
  };

  const saveLesson = () => {
    if (selectedLessonId == null) return;
    const parsedLessonNumber = Number.parseInt(editFields.lessonNumber, 10);
    if (!editFields.title.trim()) {
      lessonFeedback.show("Lesson title is required.", "error");
      return;
    }
    if (!Number.isInteger(parsedLessonNumber) || parsedLessonNumber < 1) {
      lessonFeedback.show(
        "Lesson number must be a whole number greater than zero.",
        "error",
      );
      return;
    }

    run(async () => {
      const savedLesson = await updateLessonContent(selectedLessonId, {
        lessonNumber: parsedLessonNumber,
        title: editFields.title.trim(),
        ...editFields.audioDraft,
        notesContent: editFields.notes.trim() || null,
        responsePrompt: editFields.responsePrompt.trim() || null,
        responseMarkingGuide: editFields.markingGuide.trim() || null,
      });
      if (savedLesson.error !== null) {
        lessonFeedback.show(savedLesson.error, "error");
        return;
      }

      const lesson = normalizeLessonRecord(savedLesson);
      const reorderedLessons =
        activeLevel && parsedLessonNumber !== selectedLesson?.lessonNumber
          ? renumberLessonsForTarget(
              activeLevel.lessons,
              selectedLessonId,
              parsedLessonNumber,
            )
          : null;
      setLevelRecords((prev) =>
        applySavedLesson(prev, lesson, activeLevel?.id, reorderedLessons),
      );
      cms.selectLesson(lesson);
      confirmLessonSaved("Lesson details saved.");
    });
  };

  const togglePublished = () => {
    if (!selectedLesson) return;
    run(async () => {
      const lesson =
        selectedLesson.status === "published"
          ? await unpublishLessonAction(selectedLesson.id)
          : await publishLessonAction(selectedLesson.id);
      if (lesson.error !== null) {
        lessonFeedback.show(lesson.error, "error");
        return;
      }

      setLevelRecords((prev) => setLessonStatus(prev, lesson.id, lesson.status));
      lessonFeedback.show(
        lesson.status === "published"
          ? "Lesson published."
          : "Lesson returned to draft.",
      );
      cms.setDeleteConfirmLessonId(null);
    });
  };

  const deleteLesson = () => {
    if (!selectedLesson || !activeLevel) return;
    const deletionState = getLessonDeletionState(
      selectedLesson.status as LessonStatus,
    );

    if (!deletionState.canDelete) {
      lessonFeedback.show(deletionState.detail, "error");
      return;
    }

    run(async () => {
      const removalResult = await removeLessonAction(selectedLesson.id);

      if (removalResult.error) {
        lessonFeedback.show(removalResult.error, "error");
        return;
      }

      const lessonIndex = activeLevel.lessons.findIndex(
        (lesson) => lesson.id === selectedLesson.id,
      );
      const remainingLessons = activeLevel.lessons.filter(
        (lesson) => lesson.id !== selectedLesson.id,
      );
      const nextLesson = pickNeighbour(remainingLessons, lessonIndex);

      setLevelRecords((prev) =>
        removeLessonFromLevel(prev, activeLevel.id, selectedLesson.id),
      );
      cms.setQuestions((prev) => {
        const nextQuestions = { ...prev };
        delete nextQuestions[selectedLesson.id];
        return nextQuestions;
      });

      if (nextLesson) {
        cms.selectLesson(nextLesson);
        lessonFeedback.show(`Deleted lesson ${selectedLesson.lessonNumber}.`);
        workspaceFeedback.clear();
        return;
      }

      cms.clearSelectedLesson();
      workspaceFeedback.show(
        `Deleted lesson ${selectedLesson.lessonNumber}. This level has no lessons left.`,
      );
      setIsCreateLessonOpen(true);
    });
  };

  return {
    newLessonError,
    toggleCreateLesson,
    createLesson,
    saveLesson,
    togglePublished,
    deleteLesson,
    changeAudioUrl: (target: AudioUploadTarget, value: string) =>
      fieldsFor(target).changeAudioUrl(value),
    uploadAudio: (target: AudioUploadTarget, file: File | null) =>
      audio.upload(target, file, fieldsFor(target)),
    clearAudio: (target: AudioUploadTarget) => {
      fieldsFor(target).attachAudio("", null);
      audio.reset();
    },
  };
}

export type LessonActions = ReturnType<typeof useLessonActions>;
