"use client";

import Link from "next/link";
import { CheckCircle2, RotateCcw } from "lucide-react";

import { LevelBadge } from "@/components/ppc/level-badge";
import { safeHtml } from "@/lib/safe-html";
import { cn } from "@/lib/utils";

import {
  formatDate,
  formatSubmittedDate,
  gradingBlockedTitle,
  readinessTone,
  type AssigneeLabel,
  type GradingReadiness,
  type ReadinessTone,
  type ReviewStaffOption,
  type ReviewStaffRole,
  type ReviewSubmission,
} from "./review-queue-model";
import type { ReviewSubmissionActions } from "./use-review-queue";

const secondaryButton =
  "h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50";

const missingNotice =
  "mb-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700";

export function ReviewQueueNoSelection() {
  return (
    <div className="flex min-h-[220px] items-center justify-center text-center text-xs text-zinc-400">
      Select a submission to review
    </div>
  );
}

function SubmissionHeader({ submission }: { submission: ReviewSubmission }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-zinc-900">{submission.studentName}</p>
            <LevelBadge level={submission.levelId} />
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">
            {submission.studentEmail} · L{submission.lessonNumber}:{" "}
            {submission.lessonTitle}
          </p>
        </div>
        <Link
          href={`/admin/students/${submission.userId}`}
          className="text-[11px] font-medium text-zinc-500 hover:text-zinc-700"
        >
          Open student record
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 text-[10px] text-zinc-400">
        <span>Submitted {formatSubmittedDate(submission.submittedAt)}</span>
        {submission.reviewedAt ? (
          <span>Reviewed {formatDate(submission.reviewedAt)}</span>
        ) : null}
      </div>
    </>
  );
}

type AssignmentPanelProps = {
  submission: ReviewSubmission;
  currentStaffId: string;
  currentStaffRole: ReviewStaffRole;
  staffOptions: ReviewStaffOption[];
  assigneeLabel: AssigneeLabel;
  assignmentValue: string;
  onAssignmentValueChange: (value: string) => void;
  isPending: boolean;
  onAssign: (submissionId: number, assignedToId: string | null) => void;
};

function AdminAssignmentControls({
  submission,
  staffOptions,
  assignmentValue,
  onAssignmentValueChange,
  isPending,
  onAssign,
}: AssignmentPanelProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Assign to"
        value={assignmentValue}
        onChange={(event) => onAssignmentValueChange(event.target.value)}
        className="h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs outline-none focus:border-zinc-400"
      >
        <option value="">Unassigned</option>
        {staffOptions.map((staff) => (
          <option key={staff.id} value={staff.id}>
            {staff.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onAssign(submission.id, assignmentValue || null)}
        disabled={isPending || assignmentValue === (submission.assignedToId ?? "")}
        className={secondaryButton}
      >
        Save assignment
      </button>
    </div>
  );
}

function InstructorAssignmentControls({
  submission,
  currentStaffId,
  isPending,
  onAssign,
}: AssignmentPanelProps) {
  const isMine = submission.assignedToId === currentStaffId;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onAssign(submission.id, isMine ? null : currentStaffId)}
        disabled={isPending}
        className={secondaryButton}
      >
        {isMine ? "Unassign" : "Assign to me"}
      </button>
    </div>
  );
}

function AssignmentPanel(props: AssignmentPanelProps) {
  const Controls =
    props.currentStaffRole === "admin" ? AdminAssignmentControls : InstructorAssignmentControls;
  return (
    <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-zinc-700">Assignment</p>
          <p className="text-[11px] text-zinc-500">
            {props.assigneeLabel(props.submission.assignedToId)}
          </p>
        </div>

        <Controls {...props} />
      </div>
    </div>
  );
}

const readinessStyles: Record<ReadinessTone, { box: string; label: string; detail: string }> = {
  ready: {
    box: "border-emerald-200 bg-emerald-50",
    label: "text-emerald-800",
    detail: "text-emerald-700",
  },
  pending: {
    box: "border-amber-200 bg-amber-50",
    label: "text-amber-800",
    detail: "text-amber-700",
  },
  done: {
    box: "border-zinc-200 bg-zinc-50",
    label: "text-zinc-700",
    detail: "text-zinc-500",
  },
};

function ReadinessNotice({
  readiness,
  status,
}: {
  readiness: GradingReadiness;
  status: string;
}) {
  const styles = readinessStyles[readinessTone(readiness, status)];
  return (
    <div className={cn("rounded-sm border px-3 py-2", styles.box)}>
      <p className={cn("text-[11px] font-medium", styles.label)}>{readiness.label}</p>
      <p className={cn("mt-1 text-[11px]", styles.detail)}>{readiness.detail}</p>
    </div>
  );
}

type RichTextPanelProps = {
  html: string | null;
  title: string;
  missingText: string;
  boxClassName: string;
  titleClassName: string;
  bodyClassName: string;
};

/** Editor-written HTML, cleaned by safeHtml, or a notice when the lesson lacks it. */
function RichTextPanel({
  html,
  title,
  missingText,
  boxClassName,
  titleClassName,
  bodyClassName,
}: RichTextPanelProps) {
  if (!html) {
    return <div className={missingNotice}>{missingText}</div>;
  }

  return (
    <div className={boxClassName}>
      <p className={cn("mb-1 text-[11px] font-medium", titleClassName)}>{title}</p>
      <div
        className={cn("prose prose-sm max-w-none", bodyClassName)}
        dangerouslySetInnerHTML={{ __html: safeHtml(html) }}
      />
    </div>
  );
}

function SubmissionContent({ submission }: { submission: ReviewSubmission }) {
  return (
    <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-3">
      <RichTextPanel
        html={submission.responsePrompt}
        title="Written prompt"
        missingText="Written prompt is missing for this lesson."
        boxClassName="mb-3 rounded-sm border border-zinc-200 bg-white px-3 py-2"
        titleClassName="text-zinc-700"
        bodyClassName="text-zinc-600"
      />
      <RichTextPanel
        html={submission.responseMarkingGuide}
        title="Marking guide"
        missingText="Admin marking guide is missing for this lesson."
        boxClassName="mb-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2"
        titleClassName="text-amber-800"
        bodyClassName="text-amber-900"
      />
      <div className="rounded-sm border border-zinc-200 bg-white px-3 py-2">
        <p className="mb-1 text-[11px] font-medium text-zinc-700">Student response</p>
        <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-600">
          {submission.content.trim() || "No response content."}
        </p>
      </div>
    </div>
  );
}

type GradingActionsProps = {
  submissionId: number;
  canGrade: boolean;
  isPending: boolean;
  revisionNote: string;
  onRevisionNoteChange: (submissionId: number, note: string) => void;
  onApprove: (submissionId: number) => void;
  onRequestRevision: (submissionId: number) => void;
};

function GradingActions({
  submissionId,
  canGrade,
  isPending,
  revisionNote,
  onRevisionNoteChange,
  onApprove,
  onRequestRevision,
}: GradingActionsProps) {
  const blockedTitle = canGrade ? undefined : gradingBlockedTitle;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onApprove(submissionId)}
          disabled={isPending || !canGrade}
          title={blockedTitle}
          className="flex h-7 items-center gap-1.5 rounded-sm bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <CheckCircle2 className="size-3" />
          Approve
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input
          aria-label="Revision note"
          type="text"
          placeholder="Revision note…"
          value={revisionNote}
          onChange={(e) => onRevisionNoteChange(submissionId, e.target.value)}
          className="h-8 rounded-sm border border-zinc-200 px-2 text-xs outline-none focus:border-zinc-400"
        />
        <button
          onClick={() => onRequestRevision(submissionId)}
          disabled={isPending || !canGrade || !revisionNote.trim()}
          title={blockedTitle}
          className="h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          Request revision
        </button>
      </div>
    </div>
  );
}

type ReviewQueueDetailProps = {
  submission: ReviewSubmission;
  readiness: GradingReadiness | null;
  currentStaffId: string;
  currentStaffRole: ReviewStaffRole;
  staffOptions: ReviewStaffOption[];
  assigneeLabel: AssigneeLabel;
  assignmentValue: string;
  onAssignmentValueChange: (value: string) => void;
  revisionNotes: Record<number, string>;
  onRevisionNoteChange: (submissionId: number, note: string) => void;
  actions: ReviewSubmissionActions;
};

/** The selected submission: who and what, assignment, readiness, the work and grading. */
export function ReviewQueueDetail({
  submission,
  readiness,
  revisionNotes,
  onRevisionNoteChange,
  actions,
  ...assignment
}: ReviewQueueDetailProps) {
  return (
    <div className="grid gap-3">
      <SubmissionHeader submission={submission} />

      <AssignmentPanel
        submission={submission}
        isPending={actions.isPending}
        onAssign={actions.handleAssignmentUpdate}
        {...assignment}
      />

      {readiness ? (
        <ReadinessNotice readiness={readiness} status={submission.status} />
      ) : null}

      <SubmissionContent submission={submission} />

      {submission.reviewerNote ? (
        <div className="rounded-sm border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-700">
          <RotateCcw className="mr-1 inline size-3" />
          {submission.reviewerNote}
        </div>
      ) : null}

      {submission.status === "pending_review" ? (
        <GradingActions
          submissionId={submission.id}
          canGrade={readiness?.canGrade ?? false}
          isPending={actions.isPending}
          revisionNote={revisionNotes[submission.id] ?? ""}
          onRevisionNoteChange={onRevisionNoteChange}
          onApprove={actions.handleApprove}
          onRequestRevision={actions.handleRevision}
        />
      ) : null}
    </div>
  );
}
