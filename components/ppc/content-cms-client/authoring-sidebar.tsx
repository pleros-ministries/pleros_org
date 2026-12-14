"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { DeleteControl } from "./parts";
import type { getActiveLevelReleaseSummary, LessonEditorStatus } from "./helpers";
import type { ContentCms } from "./use-content-cms";

type ReleaseSummary = NonNullable<ReturnType<typeof getActiveLevelReleaseSummary>>;

function SidebarCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-sm border border-zinc-200 bg-white p-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
        {title}
      </p>
      {children}
    </div>
  );
}

function StatusTile({
  label,
  valueClassName = "mt-1 text-sm font-medium text-zinc-900",
  children,
}: {
  label: string;
  valueClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.12em] text-zinc-400">
        {label}
      </p>
      <p className={valueClassName}>{children}</p>
    </div>
  );
}

function AuthoringStatus({
  cms,
  releaseSummary,
}: {
  cms: ContentCms;
  releaseSummary: ReleaseSummary | null;
}) {
  return (
    <SidebarCard title="Authoring status">
      <div className="mt-3 grid gap-2">
        <StatusTile label="Selected lesson">
          {cms.selectedLesson?.title ?? "None selected"}
        </StatusTile>
        <StatusTile
          label="Lesson status"
          valueClassName="mt-1 text-sm font-medium text-zinc-900 capitalize"
        >
          {cms.selectedLesson?.status ?? "Draft"}
        </StatusTile>
        <StatusTile label="Quiz questions">{cms.lessonQuestions.length}</StatusTile>
        {releaseSummary ? (
          <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-2">
            <p className="text-[10px] uppercase tracking-[0.12em] text-zinc-400">
              Level release state
            </p>
            <p className="mt-1 text-sm font-medium text-zinc-900">
              {releaseSummary.published}/
              {releaseSummary.totalLessons} published
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              {releaseSummary.readyDrafts} ready ·{" "}
              {releaseSummary.incompleteDrafts} incomplete
            </p>
          </div>
        ) : null}
      </div>
    </SidebarCard>
  );
}

function PublishingChecklist({
  requirements,
  showSaveHint,
}: {
  requirements: LessonEditorStatus["readiness"]["requirements"];
  showSaveHint: boolean;
}) {
  return (
    <SidebarCard title="Publishing checklist">
      <div className="mt-3 grid gap-2">
        {requirements.map((requirement) => (
          <div
            key={requirement.id}
            className={cn(
              "rounded-sm border px-3 py-2 text-[11px]",
              requirement.met
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800",
            )}
          >
            <div className="flex items-start gap-2">
              {requirement.met ? (
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              )}
              <div>
                <p>{requirement.label}</p>
                {requirement.detail ? (
                  <p
                    className={cn(
                      "mt-1",
                      requirement.met ? "text-emerald-600" : "text-amber-700",
                    )}
                  >
                    {requirement.detail}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>
      {showSaveHint ? (
        <p className="mt-3 text-[11px] text-zinc-500">
          Save lesson changes before publishing.
        </p>
      ) : null}
    </SidebarCard>
  );
}

function LessonLifecycle({
  cms,
  deletionState,
  onDelete,
}: {
  cms: ContentCms;
  deletionState: LessonEditorStatus["deletionState"];
  onDelete: () => void;
}) {
  const lesson = cms.selectedLesson;

  return (
    <SidebarCard title="Lesson lifecycle">
      <div className="mt-3 grid gap-2 text-[11px]">
        <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-2 text-zinc-600">
          {deletionState?.detail ?? "Select a lesson to manage its lifecycle."}
        </div>
        {lesson ? (
          <DeleteControl
            label="Delete lesson"
            prompt={`Delete lesson ${lesson.lessonNumber} and all related student records?`}
            canDelete={Boolean(deletionState?.canDelete)}
            isConfirming={cms.deleteConfirmLessonId === lesson.id}
            isPending={cms.isPending}
            onRequest={() => cms.setDeleteConfirmLessonId(lesson.id)}
            onConfirm={onDelete}
            onCancel={() => cms.setDeleteConfirmLessonId(null)}
          />
        ) : null}
      </div>
    </SidebarCard>
  );
}

/** Where the chosen lesson stands, what it needs to go live, and deleting it. */
export function AuthoringSidebar({
  cms,
  status,
  releaseSummary,
  onDeleteLesson,
}: {
  cms: ContentCms;
  status: LessonEditorStatus;
  releaseSummary: ReleaseSummary | null;
  onDeleteLesson: () => void;
}) {
  return (
    <aside className="grid content-start gap-3">
      <AuthoringStatus cms={cms} releaseSummary={releaseSummary} />
      <PublishingChecklist
        requirements={status.readiness.requirements}
        showSaveHint={cms.selectedLesson?.status !== "published" && status.hasChanges}
      />
      <LessonLifecycle
        cms={cms}
        deletionState={status.deletionState}
        onDelete={onDeleteLesson}
      />
    </aside>
  );
}
