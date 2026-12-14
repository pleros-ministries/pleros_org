"use client";

import { useId } from "react";

import { AuthoringSidebar } from "./authoring-sidebar";
import {
  getActiveLevelReleaseSummary,
  getLessonEditorStatus,
} from "./helpers";
import { LessonEditor } from "./lesson-editor";
import { LessonList } from "./lesson-list";
import { LevelTabs, LevelWorkspace } from "./level-workspace";
import { QuizEditor } from "./quiz-editor";
import { useContentCms } from "./use-content-cms";
import { useLessonActions } from "./use-lesson-actions";
import { useLevelActions } from "./use-level-actions";
import type { ContentCmsClientProps } from "./types";

/** The PPC content editor: levels, lessons, their audio and quizzes. */
export function ContentCmsClient(props: ContentCmsClientProps) {
  const fieldId = useId();
  const cms = useContentCms(props);
  const levelActions = useLevelActions(cms);
  const lessonActions = useLessonActions(cms);
  const { selectedLesson } = cms;

  const releaseSummary = getActiveLevelReleaseSummary(cms.activeLevel, cms.questions);
  const status = getLessonEditorStatus({
    selectedLesson,
    fields: cms.editFields,
    lessonQuestions: cms.lessonQuestions,
    isUploading: cms.audio.isUploadingFor("edit"),
  });

  return (
    <div className="grid gap-3">
      <LevelTabs cms={cms} levelActions={levelActions} />

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid gap-3">
          <LevelWorkspace
            cms={cms}
            fieldId={fieldId}
            levelActions={levelActions}
            lessonActions={lessonActions}
            releaseLabel={releaseSummary?.label ?? null}
          />

          <div className="grid gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
            <LessonList
              lessons={cms.activeLevel?.lessons ?? []}
              questions={cms.questions}
              selectedLessonId={cms.selectedLessonId}
              onSelect={cms.selectLesson}
            />

            {selectedLesson == null ? (
              <div className="flex items-center justify-center rounded-sm border border-zinc-200 bg-white py-12 text-xs text-zinc-400">
                Select a lesson to edit
              </div>
            ) : (
              <div className="grid gap-3">
                <LessonEditor
                  cms={cms}
                  lesson={selectedLesson}
                  fieldId={fieldId}
                  status={status}
                  lessonActions={lessonActions}
                />
                <QuizEditor
                  quiz={cms.quiz}
                  questions={cms.lessonQuestions}
                  isPending={cms.isPending}
                />
              </div>
            )}
          </div>
        </div>

        <AuthoringSidebar
          cms={cms}
          status={status}
          releaseSummary={releaseSummary}
          onDeleteLesson={lessonActions.deleteLesson}
        />
      </div>
    </div>
  );
}
