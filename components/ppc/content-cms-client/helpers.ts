import {
  getLessonAudioAssetLabel,
  getLessonDeletionState,
  getLessonPublishGuidance,
  getLessonPublishReadiness,
  getLevelReleaseSummary,
  hasLessonDraftChanges,
} from "@/lib/ppc-content-cms";

import type {
  AudioUploadState,
  Lesson,
  LessonStatus,
  Level,
  QuestionsByLesson,
  QuizQuestion,
  UploadedLessonAudioAsset,
} from "./types";
import type { LessonFields } from "./use-form-hooks";

export const IDLE_AUDIO_UPLOAD: AudioUploadState = {
  target: null,
  fileName: null,
  progress: 0,
  error: null,
  success: null,
};

export function normalizeLessonRecord(
  lesson: Omit<Lesson, "audioUploadedAt"> & {
    audioUploadedAt: string | Date | null;
  },
): Lesson {
  return {
    ...lesson,
    audioUploadedAt:
      lesson.audioUploadedAt instanceof Date
        ? lesson.audioUploadedAt.toISOString()
        : lesson.audioUploadedAt,
  };
}

export function recalculateLevelCounts(level: Level): Level {
  const publishedCount = level.lessons.filter(
    (lesson) => lesson.status === "published",
  ).length;
  const totalLessons = level.lessons.length;

  return {
    ...level,
    publishedCount,
    draftCount: totalLessons - publishedCount,
    totalLessons,
  };
}

/** The question fields the publishing rules look at. */
export function toReadinessQuestions(questions: QuizQuestion[] | undefined) {
  return (questions ?? []).map((question) => ({
    questionType: question.questionType,
    questionText: question.questionText,
    options: question.options,
    correctAnswer: question.correctAnswer,
  }));
}

export function getSavedLessonReadiness(
  lesson: Lesson,
  questions: QuestionsByLesson,
) {
  return getLessonPublishReadiness({
    title: lesson.title,
    audioUrl: lesson.audioUrl,
    notesContent: lesson.notesContent,
    responsePrompt: lesson.responsePrompt,
    responseMarkingGuide: lesson.responseMarkingGuide,
    questions: toReadinessQuestions(questions[lesson.id]),
  });
}

export function getActiveLevelReleaseSummary(
  level: Level | undefined,
  questions: QuestionsByLesson,
) {
  if (!level) return null;

  return getLevelReleaseSummary(
    level.lessons.map((lesson) => ({
      status: lesson.status as LessonStatus,
      title: lesson.title,
      audioUrl: lesson.audioUrl,
      notesContent: lesson.notesContent,
      responsePrompt: lesson.responsePrompt,
      responseMarkingGuide: lesson.responseMarkingGuide,
      questions: toReadinessQuestions(questions[lesson.id]),
    })),
  );
}

/** The word and dot colour a lesson gets in the lesson list. */
export function getLessonListStatus(lesson: Lesson, isReady: boolean) {
  const isPublished = lesson.status === "published";
  const readyLabel = isReady ? "Published" : "Published with gaps";
  const draftLabel = isReady ? "Ready to publish" : "Incomplete draft";
  let dotClassName = "bg-zinc-300";
  if (isPublished && isReady) {
    dotClassName = "bg-emerald-500";
  } else if (isPublished || isReady) {
    dotClassName = "bg-amber-500";
  }

  return { meta: isPublished ? readyLabel : draftLabel, dotClassName };
}

export function getUploadedAssetFromLesson(
  lesson: Lesson,
): UploadedLessonAudioAsset | null {
  if (!lesson.audioUploadKey) return null;

  return {
    url: lesson.audioUrl ?? "",
    uploadKey: lesson.audioUploadKey,
    fileName:
      lesson.audioFileName ??
      getLessonAudioAssetLabel(lesson.audioUrl) ??
      "Lesson audio",
    fileSize: lesson.audioFileSize,
    uploadedAt: lesson.audioUploadedAt,
  };
}

type UploadResult =
  | {
      ufsUrl?: string;
      serverData?: UploadedLessonAudioAsset | null;
    }[]
  | undefined;

/** What an UploadThing upload left behind, or null when it has no URL. */
export function getUploadedAudio(result: UploadResult, file: File) {
  const serverData = result?.[0]?.serverData;
  const uploadedAudio = serverData
    ? {
        url: serverData.url,
        uploadKey: serverData.uploadKey,
        fileName: serverData.fileName,
        fileSize: serverData.fileSize,
        uploadedAt: serverData.uploadedAt,
      }
    : null;
  const uploadedUrl = uploadedAudio?.url ?? result?.[0]?.ufsUrl;

  if (!uploadedUrl) return null;

  return {
    url: uploadedUrl,
    asset: uploadedAudio ?? {
      url: uploadedUrl,
      uploadKey: "",
      fileName: file.name,
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
    },
  };
}

export function pickNeighbour<T>(items: T[], index: number): T | null {
  return items[Math.min(index, items.length - 1)] ?? null;
}

function savedContentFields(lesson: Lesson) {
  return {
    title: lesson.title,
    audioUrl: lesson.audioUrl,
    audioUploadKey: lesson.audioUploadKey,
    audioFileName: lesson.audioFileName,
    audioFileSize: lesson.audioFileSize,
    audioUploadedAt: lesson.audioUploadedAt,
    notesContent: lesson.notesContent,
    responsePrompt: lesson.responsePrompt,
    responseMarkingGuide: lesson.responseMarkingGuide,
  };
}

/**
 * Puts a saved lesson back into the levels. When its number moved, the
 * active level takes the renumbered order and the saved status.
 */
export function applySavedLesson(
  levels: Level[],
  lesson: Lesson,
  activeLevelId: number | undefined,
  reorderedLessons: Lesson[] | null,
) {
  return levels.map((level) =>
    recalculateLevelCounts({
      ...level,
      lessons:
        reorderedLessons && level.id === activeLevelId
          ? reorderedLessons.map((item) =>
              item.id === lesson.id
                ? { ...item, status: lesson.status, ...savedContentFields(lesson) }
                : item,
            )
          : level.lessons.map((item) =>
              item.id === lesson.id
                ? {
                    ...item,
                    lessonNumber: lesson.lessonNumber,
                    ...savedContentFields(lesson),
                  }
                : item,
            ),
    }),
  );
}

export function setLessonStatus(
  levels: Level[],
  lessonId: number,
  status: string,
) {
  return levels.map((level) =>
    recalculateLevelCounts({
      ...level,
      lessons: level.lessons.map((item) =>
        item.id === lessonId ? { ...item, status } : item,
      ),
    }),
  );
}

export function addLessonToLevel(
  levels: Level[],
  levelId: number,
  lesson: Lesson,
) {
  return levels.map((level) =>
    level.id !== levelId
      ? level
      : recalculateLevelCounts({
          ...level,
          lessons: [...level.lessons, lesson].sort(
            (left, right) => left.lessonNumber - right.lessonNumber,
          ),
        }),
  );
}

export function removeLessonFromLevel(
  levels: Level[],
  levelId: number,
  lessonId: number,
) {
  return levels.map((level) =>
    level.id !== levelId
      ? level
      : recalculateLevelCounts({
          ...level,
          lessons: level.lessons.filter((lesson) => lesson.id !== lessonId),
        }),
  );
}

/** Whether the lesson being edited has unsaved changes, and if it can go live. */
export function getLessonEditorStatus({
  selectedLesson,
  fields,
  lessonQuestions,
  isUploading,
}: {
  selectedLesson: Lesson | undefined;
  fields: LessonFields;
  lessonQuestions: QuizQuestion[];
  isUploading: boolean;
}) {
  const hasChanges = selectedLesson
    ? hasLessonDraftChanges(selectedLesson, {
        lessonNumber: Number.parseInt(fields.lessonNumber, 10),
        title: fields.title,
        audioUrl: fields.audioUrl,
        audioUploadKey: fields.uploadedAudio?.uploadKey ?? null,
        notesContent: fields.notes,
        responsePrompt: fields.responsePrompt,
        responseMarkingGuide: fields.markingGuide,
      })
    : false;
  const readiness = getLessonPublishReadiness({
    title: fields.title,
    audioUrl: fields.audioDraft.audioUrl,
    notesContent: fields.notes,
    responsePrompt: fields.responsePrompt,
    responseMarkingGuide: fields.markingGuide,
    questions: toReadinessQuestions(lessonQuestions),
  });
  const guidance = selectedLesson
    ? getLessonPublishGuidance({
        status: selectedLesson.status as LessonStatus,
        hasUnsavedChanges: hasChanges || isUploading,
        isReady: readiness.isReady,
        unmetRequirements: readiness.requirements.filter(
          (requirement) => !requirement.met,
        ),
      })
    : null;
  const deletionState = selectedLesson
    ? getLessonDeletionState(selectedLesson.status as LessonStatus)
    : null;

  return { hasChanges, readiness, guidance, deletionState };
}

export type LessonEditorStatus = ReturnType<typeof getLessonEditorStatus>;
