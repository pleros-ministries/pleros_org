"use client";

import { LevelBadge } from "@/components/ppc/level-badge";
import { StatusBadge } from "@/components/ppc/status-badge";
import { cn } from "@/lib/utils";

import {
  formatShortSubmittedDate,
  formatSubmittedDate,
  statusBadgeVariant,
  submissionTableColumns,
  type AssigneeLabel,
  type ReviewSubmission,
} from "./review-queue-model";

type SubmissionListProps = {
  submissions: ReviewSubmission[];
  selectedId: number | null;
  onSelect: (submissionId: number) => void;
  assigneeLabel: AssigneeLabel;
};

type SubmissionItemProps = {
  submission: ReviewSubmission;
  isSelected: boolean;
  onSelect: (submissionId: number) => void;
  assigneeLabel: AssigneeLabel;
};

function SubmissionStatusBadge({ status }: { status: string }) {
  return <StatusBadge status={status} variant={statusBadgeVariant(status)} />;
}

function SubmissionCard({
  submission,
  isSelected,
  onSelect,
  assigneeLabel,
}: SubmissionItemProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(submission.id)}
      className={cn(
        "rounded-sm border px-3 py-2 text-left",
        isSelected ? "border-zinc-400 bg-zinc-50" : "border-zinc-200 bg-white",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-xs font-medium text-zinc-900">
              {submission.studentName}
            </p>
            <LevelBadge level={submission.levelId} />
          </div>
          <p className="mt-1 truncate text-[11px] text-zinc-500">
            L{submission.lessonNumber} · {submission.lessonTitle}
          </p>
          <p className="mt-2 text-[10px] text-zinc-400">
            Submitted {formatSubmittedDate(submission.submittedAt)}
          </p>
          <p className="mt-1 text-[10px] text-zinc-400">
            {assigneeLabel(submission.assignedToId)}
          </p>
        </div>
        <SubmissionStatusBadge status={submission.status} />
      </div>
    </button>
  );
}

function SubmissionRow({
  submission,
  isSelected,
  onSelect,
  assigneeLabel,
}: SubmissionItemProps) {
  return (
    <tr
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => onSelect(submission.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(submission.id);
        }
      }}
      className={cn(
        "cursor-pointer border-b border-zinc-50 last:border-0 hover:bg-zinc-50",
        isSelected && "bg-zinc-50",
      )}
    >
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-zinc-900">
            {submission.studentName}
          </span>
          <LevelBadge level={submission.levelId} />
        </div>
      </td>
      <td className="px-3 py-2 text-xs text-zinc-600">
        L{submission.lessonNumber} · {submission.lessonTitle}
      </td>
      <td className="px-3 py-2">
        <SubmissionStatusBadge status={submission.status} />
      </td>
      <td className="px-3 py-2 text-xs text-zinc-500">
        {assigneeLabel(submission.assignedToId)}
      </td>
      <td className="px-3 py-2 text-xs text-zinc-500">
        {formatShortSubmittedDate(submission.submittedAt)}
      </td>
    </tr>
  );
}

function SubmissionTable({
  submissions,
  selectedId,
  onSelect,
  assigneeLabel,
}: SubmissionListProps) {
  return (
    <div className="hidden overflow-x-auto rounded-sm border border-zinc-200 bg-white md:block">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-zinc-100">
            {submissionTableColumns.map((column) => (
              <th
                key={column}
                className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {submissions.map((submission) => (
            <SubmissionRow
              key={submission.id}
              submission={submission}
              isSelected={selectedId === submission.id}
              onSelect={onSelect}
              assigneeLabel={assigneeLabel}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The phone cards and the wider table; CSS shows one or the other. */
export function ReviewQueueSubmissionList(props: SubmissionListProps) {
  const { submissions, selectedId, onSelect, assigneeLabel } = props;

  return (
    <div className="grid gap-2">
      <div className="grid gap-2 md:hidden">
        {submissions.map((submission) => (
          <SubmissionCard
            key={submission.id}
            submission={submission}
            isSelected={selectedId === submission.id}
            onSelect={onSelect}
            assigneeLabel={assigneeLabel}
          />
        ))}
      </div>

      <SubmissionTable {...props} />
    </div>
  );
}

export function ReviewQueueEmpty() {
  return (
    <div className="rounded-sm border border-zinc-200 bg-white px-4 py-8 text-center text-xs text-zinc-400">
      No submissions match this queue view
    </div>
  );
}
