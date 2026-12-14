import { ChevronDown, ChevronRight } from "lucide-react";

import { StatusBadge } from "@/components/ppc/status-badge";

import { DetailSection } from "./detail-section";
import { submissionVariant, type StudentSubmission } from "./student-detail-model";
import type { StudentDetailActions } from "./use-student-detail-actions";

type ReviewFormProps = {
  submissionId: number;
  actions: StudentDetailActions;
};

function SubmissionReviewForm({ submissionId, actions }: ReviewFormProps) {
  const { isPending, revisionNotes, setRevisionNote, approve, requestRevision } = actions;
  return (
    <div className="mt-2 flex flex-wrap items-end gap-2">
      <button
        onClick={() => approve(submissionId)}
        disabled={isPending}
        className="h-7 rounded-sm bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {isPending ? "…" : "Approve"}
      </button>
      <div className="flex flex-1 items-center gap-1.5 min-w-[200px]">
        <input
          aria-label="Revision note"
          type="text"
          placeholder="Revision note…"
          value={revisionNotes[submissionId] ?? ""}
          onChange={(e) => setRevisionNote(submissionId, e.target.value)}
          className="h-7 flex-1 rounded-sm border border-zinc-200 px-2 text-xs outline-none focus:border-zinc-400"
        />
        <button
          onClick={() => requestRevision(submissionId)}
          disabled={isPending || !revisionNotes[submissionId]?.trim()}
          className="h-7 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          Request revision
        </button>
      </div>
    </div>
  );
}

type SubmissionItemProps = {
  submission: StudentSubmission;
  isExpanded: boolean;
  onToggle: () => void;
  actions: StudentDetailActions;
};

function SubmissionItem({ submission: sub, isExpanded, onToggle, actions }: SubmissionItemProps) {
  const Chevron = isExpanded ? ChevronDown : ChevronRight;
  return (
    <div className="border border-zinc-100 rounded-sm">
      <button onClick={onToggle} className="flex w-full items-center gap-2 px-2 py-1.5 text-left">
        <Chevron className="size-3 text-zinc-400" />
        <span className="flex-1 text-xs text-zinc-700 truncate">{sub.lessonTitle}</span>
        <StatusBadge status={sub.status} variant={submissionVariant(sub.status)} />
      </button>
      {isExpanded && (
        <div className="border-t border-zinc-100 px-3 py-2">
          <p className="whitespace-pre-wrap text-xs text-zinc-600 leading-relaxed">{sub.content}</p>
          {sub.reviewerNote && (
            <div className="mt-2 rounded bg-amber-50 px-2 py-1.5 text-[10px] text-amber-700">
              Reviewer note: {sub.reviewerNote}
            </div>
          )}
          {sub.status === "pending_review" && (
            <SubmissionReviewForm submissionId={sub.id} actions={actions} />
          )}
        </div>
      )}
    </div>
  );
}

type SubmissionListProps = {
  submissions: StudentSubmission[];
  expandedId: number | null;
  onExpand: (id: number | null) => void;
  actions: StudentDetailActions;
};

export function SubmissionList({ submissions, expandedId, onExpand, actions }: SubmissionListProps) {
  return (
    <DetailSection label="Written submissions">
      {actions.reviewError && <p className="mb-2 text-xs text-rose-700">{actions.reviewError}</p>}
      <div className="grid gap-1">
        {submissions.map((sub) => {
          const isExpanded = expandedId === sub.id;
          return (
            <SubmissionItem
              key={sub.id}
              submission={sub}
              isExpanded={isExpanded}
              onToggle={() => onExpand(isExpanded ? null : sub.id)}
              actions={actions}
            />
          );
        })}
      </div>
    </DetailSection>
  );
}
