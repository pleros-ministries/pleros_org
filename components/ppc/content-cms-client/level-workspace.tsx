"use client";

import { Plus, Save } from "lucide-react";

import { cn } from "@/lib/utils";

import { LessonAudioPanel } from "./lesson-audio-panel";
import {
  DeleteControl,
  FeedbackBanner,
  FormError,
  UnsavedBadge,
} from "./parts";
import type { ContentCms } from "./use-content-cms";
import type { LessonActions } from "./use-lesson-actions";
import type { LevelActions } from "./use-level-actions";

/** One button per level along the top, with its published count. */
export function LevelTabs({
  cms,
  levelActions,
}: {
  cms: ContentCms;
  levelActions: LevelActions;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-zinc-200">
      {cms.levelRecords.map((level) => (
        <button
          key={level.id}
          onClick={() => levelActions.selectLevel(level)}
          className={cn(
            "flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition-colors",
            cms.activeLevelId === level.id
              ? "border-[var(--color-brand-blue)] text-zinc-900"
              : "border-transparent text-zinc-400 hover:text-zinc-600",
          )}
        >
          {level.title}
          <span className="text-[10px] text-zinc-400">
            {level.publishedCount}/{level.totalLessons}
          </span>
        </button>
      ))}
      <button
        onClick={levelActions.toggleCreateLevel}
        className="ml-auto inline-flex items-center gap-1.5 border-b-2 border-transparent px-3 py-2 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-700"
      >
        <Plus className="size-3.5" />
        New level
      </button>
    </div>
  );
}

/** The level card: its summary, the level forms and the new-lesson form. */
export function LevelWorkspace({
  cms,
  fieldId,
  levelActions,
  lessonActions,
  releaseLabel,
}: {
  cms: ContentCms;
  fieldId: string;
  levelActions: LevelActions;
  lessonActions: LessonActions;
  releaseLabel: string | null;
}) {
  const { activeLevel } = cms;

  return (
    <div className="rounded-sm border border-zinc-200 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
            {activeLevel?.title ?? "Level"}
          </p>
          <p className="mt-1 text-sm font-medium text-zinc-900">
            {activeLevel?.totalLessons ?? 0} lessons with{" "}
            {activeLevel?.publishedCount ?? 0} published
          </p>
          {releaseLabel != null ? (
            <p className="mt-1 text-[11px] text-zinc-500">{releaseLabel}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={levelActions.toggleCreateLevel}
            className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Plus className="size-3.5" />
            New level
          </button>
          <button
            onClick={lessonActions.toggleCreateLesson}
            disabled={!activeLevel}
            className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            <Plus className="size-3.5" />
            New lesson
          </button>
        </div>
      </div>

      <FeedbackBanner
        message={cms.workspaceFeedback.message}
        tone={cms.workspaceFeedback.tone}
        spacing="mt-3"
      />

      {cms.isCreateLevelOpen ? (
        <CreateLevelForm cms={cms} levelActions={levelActions} />
      ) : null}

      {activeLevel ? (
        <LevelDetailsForm cms={cms} fieldId={fieldId} levelActions={levelActions} />
      ) : null}

      {cms.isCreateLessonOpen ? (
        <CreateLessonForm cms={cms} lessonActions={lessonActions} />
      ) : null}
    </div>
  );
}

function FormFooter({
  submitLabel,
  submitDisabled,
  onSubmit,
  onClose,
}: {
  submitLabel: string;
  submitDisabled: boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button
        onClick={onSubmit}
        disabled={submitDisabled}
        className="flex h-7 items-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
      >
        <Plus className="size-3" />
        {submitLabel}
      </button>
      <button
        onClick={onClose}
        className="h-7 rounded-sm border border-zinc-200 px-3 text-xs text-zinc-600 hover:bg-zinc-50"
      >
        Close
      </button>
    </div>
  );
}

const CREATE_INPUT_CLASS =
  "h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400";
const CREATE_TEXTAREA_CLASS =
  "rounded-sm border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400";

function CreateLevelForm({
  cms,
  levelActions,
}: {
  cms: ContentCms;
  levelActions: LevelActions;
}) {
  const form = levelActions.createForm;

  return (
    <div className="mt-3 grid gap-2 rounded-sm border border-zinc-100 bg-zinc-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-zinc-900">
          Create level {levelActions.nextLevelSortOrder}
        </p>
        <span className="text-[10px] text-zinc-400">
          Empty until lessons are added
        </span>
      </div>
      <FormError message={form.error} />
      <input
        aria-label="Level title"
        type="text"
        value={form.title}
        onChange={(event) => form.setTitle(event.target.value)}
        placeholder="Level title"
        className={CREATE_INPUT_CLASS}
      />
      <textarea
        aria-label="Level description"
        value={form.description}
        onChange={(event) => form.setDescription(event.target.value)}
        rows={3}
        placeholder="Level description (optional)"
        className={CREATE_TEXTAREA_CLASS}
      />
      <FormFooter
        submitLabel="Create level"
        submitDisabled={cms.isPending}
        onSubmit={levelActions.createLevel}
        onClose={() => cms.setIsCreateLevelOpen(false)}
      />
    </div>
  );
}

const LEVEL_INPUT_CLASS =
  "h-8 w-full rounded-sm border border-zinc-200 bg-white px-2 text-xs outline-none focus:border-zinc-400";

function LevelDetailsForm({
  cms,
  fieldId,
  levelActions,
}: {
  cms: ContentCms;
  fieldId: string;
  levelActions: LevelActions;
}) {
  const { levelForm } = cms;
  const activeLevel = cms.activeLevel!;

  return (
    <div className="mt-3 grid gap-2 rounded-sm border border-zinc-100 bg-zinc-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-zinc-900">Level details</p>
        <UnsavedBadge show={levelForm.hasChanges} />
      </div>
      <div className="grid gap-2 sm:grid-cols-[88px_minmax(0,1fr)]">
        <div>
          <label htmlFor={`${fieldId}-level-order`} className="mb-0.5 block text-[10px] text-zinc-400">
            Order
          </label>
          <input
            id={`${fieldId}-level-order`}
            type="number"
            min={1}
            step={1}
            value={levelForm.sortOrder}
            onChange={(event) => levelForm.setSortOrder(event.target.value)}
            className={LEVEL_INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-level-title`} className="mb-0.5 block text-[10px] text-zinc-400">
            Title
          </label>
          <input
            id={`${fieldId}-level-title`}
            type="text"
            value={levelForm.title}
            onChange={(event) => levelForm.setTitle(event.target.value)}
            className={LEVEL_INPUT_CLASS}
          />
        </div>
      </div>
      <div>
        <label htmlFor={`${fieldId}-level-description`} className="mb-0.5 block text-[10px] text-zinc-400">
          Description
        </label>
        <textarea
          id={`${fieldId}-level-description`}
          value={levelForm.description}
          onChange={(event) => levelForm.setDescription(event.target.value)}
          rows={3}
          className="w-full rounded-sm border border-zinc-200 bg-white px-2 py-1.5 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={levelActions.saveLevel}
          disabled={cms.isPending || !levelForm.hasChanges}
          className="flex h-7 items-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
        >
          <Save className="size-3" />
          Save level
        </button>
      </div>
      <div className="mt-1 grid gap-2 rounded-sm border border-zinc-200 bg-white p-2 text-[11px]">
        <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-2.5 py-2 text-zinc-600">
          {levelForm.deletionState?.detail ??
            "Select a level to manage its lifecycle."}
        </div>
        <DeleteControl
          label="Delete level"
          prompt={`Delete ${activeLevel.title} from the pathway?`}
          canDelete={Boolean(levelForm.deletionState?.canDelete)}
          isConfirming={levelForm.deleteConfirmId === activeLevel.id}
          isPending={cms.isPending}
          onRequest={() => levelForm.setDeleteConfirmId(activeLevel.id)}
          onConfirm={levelActions.deleteLevel}
          onCancel={() => levelForm.setDeleteConfirmId(null)}
        />
      </div>
    </div>
  );
}

function CreateLessonForm({
  cms,
  lessonActions,
}: {
  cms: ContentCms;
  lessonActions: LessonActions;
}) {
  const fields = cms.newLessonFields;

  return (
    <div className="mt-3 grid gap-2 rounded-sm border border-zinc-100 bg-zinc-50 p-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-zinc-900">
          Create lesson {cms.nextLessonNumber}
        </p>
        <span className="text-[10px] text-zinc-400">Draft by default</span>
      </div>
      <FormError message={lessonActions.newLessonError} />
      <input
        aria-label="Lesson title"
        type="text"
        value={fields.title}
        onChange={(event) => fields.setTitle(event.target.value)}
        placeholder="Lesson title"
        className={CREATE_INPUT_CLASS}
      />
      <input
        aria-label="Audio URL"
        type="text"
        value={fields.audioUrl}
        onChange={(event) =>
          lessonActions.changeAudioUrl("create", event.target.value)
        }
        placeholder="Audio URL (optional)"
        className={CREATE_INPUT_CLASS}
      />
      <LessonAudioPanel
        target="create"
        fields={fields}
        audio={cms.audio}
        onUpload={(file) => void lessonActions.uploadAudio("create", file)}
        onClear={() => lessonActions.clearAudio("create")}
      />
      <textarea
        aria-label="Starter notes"
        value={fields.notes}
        onChange={(event) => fields.setNotes(event.target.value)}
        rows={4}
        placeholder="Starter notes (optional)"
        className={CREATE_TEXTAREA_CLASS}
      />
      <textarea
        aria-label="Written response prompt"
        value={fields.responsePrompt}
        onChange={(event) => fields.setResponsePrompt(event.target.value)}
        rows={4}
        placeholder="Written response prompt (optional)"
        className={CREATE_TEXTAREA_CLASS}
      />
      <textarea
        aria-label="Admin marking guide"
        value={fields.markingGuide}
        onChange={(event) => fields.setMarkingGuide(event.target.value)}
        rows={4}
        placeholder="Admin marking guide (optional)"
        className={CREATE_TEXTAREA_CLASS}
      />
      <FormFooter
        submitLabel="Create lesson"
        submitDisabled={cms.isPending || cms.audio.isUploadingFor("create")}
        onSubmit={lessonActions.createLesson}
        onClose={() => cms.setIsCreateLessonOpen(false)}
      />
    </div>
  );
}
