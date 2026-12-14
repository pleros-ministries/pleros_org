"use client";

import { Eye, EyeOff, Save } from "lucide-react";

import { StatusBadge } from "@/components/ppc/status-badge";
import { cn } from "@/lib/utils";

import { LessonAudioPanel } from "./lesson-audio-panel";
import { FeedbackBanner, UnsavedBadge } from "./parts";
import type { LessonEditorStatus } from "./helpers";
import type { ContentCms } from "./use-content-cms";
import type { LessonActions } from "./use-lesson-actions";
import type { Lesson } from "./types";

const FIELD_LABEL_CLASS = "mb-0.5 block text-[10px] text-zinc-400";
const INPUT_CLASS =
  "h-8 w-full rounded-sm border border-zinc-200 px-2 text-xs outline-none focus:border-zinc-400";
const TEXTAREA_CLASS =
  "w-full rounded-sm border border-zinc-200 px-2 py-1.5 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400";

const GUIDANCE_TONES = {
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    text: "text-emerald-700",
  },
  warning: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    text: "text-amber-800",
  },
  neutral: {
    box: "border-zinc-200 bg-zinc-50 text-zinc-700",
    text: "text-zinc-500",
  },
} as const;

function TextAreaField({
  id,
  label,
  rows,
  value,
  onChange,
}: {
  id: string;
  label: string;
  rows: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL_CLASS}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        className={TEXTAREA_CLASS}
      />
    </div>
  );
}

function PublishGuidanceNote({
  guidance,
}: {
  guidance: NonNullable<LessonEditorStatus["guidance"]>;
}) {
  const tone = GUIDANCE_TONES[guidance.tone];

  return (
    <div className={cn("rounded-sm border px-3 py-2", tone.box)}>
      <p className="text-xs font-medium">{guidance.title}</p>
      <p className={cn("mt-1 text-[11px]", tone.text)}>{guidance.description}</p>
    </div>
  );
}

function PublishButton({
  lesson,
  guidance,
  isPending,
  onClick,
}: {
  lesson: Lesson;
  guidance: LessonEditorStatus["guidance"];
  isPending: boolean;
  onClick: () => void;
}) {
  const isPublished = lesson.status === "published";

  return (
    <button
      onClick={onClick}
      disabled={isPending || (!isPublished && !guidance?.canPublish)}
      className={cn(
        "flex h-7 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium disabled:opacity-50",
        isPublished
          ? "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
          : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
      )}
    >
      {isPublished ? (
        <>
          <EyeOff className="size-3" />
          {guidance?.actionLabel ?? "Unpublish"}
        </>
      ) : (
        <>
          <Eye className="size-3" />
          {guidance?.actionLabel ?? "Publish lesson"}
        </>
      )}
    </button>
  );
}

/** The chosen lesson's details, audio, publishing note and actions. */
export function LessonEditor({
  cms,
  lesson,
  fieldId,
  status,
  lessonActions,
}: {
  cms: ContentCms;
  lesson: Lesson;
  fieldId: string;
  status: LessonEditorStatus;
  lessonActions: LessonActions;
}) {
  const fields = cms.editFields;
  const isUploadingHere = cms.audio.isUploadingFor("edit");

  return (
    <div className="rounded-sm border border-zinc-200 bg-white p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            Lesson details
          </p>
          <p className="mt-1 text-sm font-medium text-zinc-900">
            Lesson {lesson.lessonNumber}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <UnsavedBadge show={status.hasChanges} />
          <StatusBadge
            status={lesson.status}
            variant={lesson.status === "published" ? "success" : "default"}
          />
        </div>
      </div>

      <FeedbackBanner
        message={cms.lessonFeedback.message}
        tone={cms.lessonFeedback.tone}
        spacing="mb-3"
      />

      <div className="grid gap-2">
        <div>
          <label htmlFor={`${fieldId}-lesson-lesson-number`} className={FIELD_LABEL_CLASS}>
            Lesson number
          </label>
          <input
            id={`${fieldId}-lesson-lesson-number`}
            type="number"
            min={1}
            step={1}
            value={fields.lessonNumber}
            onChange={(event) => fields.setLessonNumber(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-lesson-title`} className={FIELD_LABEL_CLASS}>
            Title
          </label>
          <input
            id={`${fieldId}-lesson-title`}
            type="text"
            value={fields.title}
            onChange={(event) => fields.setTitle(event.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-lesson-audio-url`} className={FIELD_LABEL_CLASS}>
            Audio URL
          </label>
          <input
            id={`${fieldId}-lesson-audio-url`}
            type="text"
            value={fields.audioUrl}
            onChange={(event) =>
              lessonActions.changeAudioUrl("edit", event.target.value)
            }
            placeholder="https://..."
            className="h-8 w-full rounded-sm border border-zinc-200 px-2 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400"
          />
        </div>
        <LessonAudioPanel
          target="edit"
          fields={fields}
          audio={cms.audio}
          onUpload={(file) => void lessonActions.uploadAudio("edit", file)}
          onClear={() => lessonActions.clearAudio("edit")}
        />
        <TextAreaField
          id={`${fieldId}-lesson-notes`}
          label="Notes"
          rows={7}
          value={fields.notes}
          onChange={fields.setNotes}
        />
        <TextAreaField
          id={`${fieldId}-lesson-written-response-prompt`}
          label="Written response prompt"
          rows={5}
          value={fields.responsePrompt}
          onChange={fields.setResponsePrompt}
        />
        <TextAreaField
          id={`${fieldId}-lesson-admin-marking-guide`}
          label="Admin marking guide"
          rows={5}
          value={fields.markingGuide}
          onChange={fields.setMarkingGuide}
        />

        {status.guidance ? <PublishGuidanceNote guidance={status.guidance} /> : null}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={lessonActions.saveLesson}
            disabled={cms.isPending || !status.hasChanges || isUploadingHere}
            className="flex h-7 items-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
          >
            <Save className="size-3" />
            Save changes
          </button>
          <PublishButton
            lesson={lesson}
            guidance={status.guidance}
            isPending={cms.isPending}
            onClick={lessonActions.togglePublished}
          />
        </div>
      </div>
    </div>
  );
}
