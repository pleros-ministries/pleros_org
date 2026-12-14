"use client";

import { ReviewQueueDetail, ReviewQueueNoSelection } from "@/components/ppc/review-queue/review-queue-detail";
import {
  ReviewQueueEmpty,
  ReviewQueueSubmissionList,
} from "@/components/ppc/review-queue/review-queue-list";
import type { ReviewQueueClientProps } from "@/components/ppc/review-queue/review-queue-model";
import {
  ReviewQueueFilters,
  ReviewQueueTabs,
} from "@/components/ppc/review-queue/review-queue-toolbar";
import { useReviewQueue } from "@/components/ppc/review-queue/use-review-queue";

/** The PPC staff review queue: filters, the submission list and the selected submission. */
export function ReviewQueueClient({
  submissions,
  currentStaffId,
  currentStaffRole,
  staffOptions,
}: ReviewQueueClientProps) {
  const queue = useReviewQueue({ submissions, currentStaffId, staffOptions });
  const { filters, selection, selectedSubmission, actions } = queue;

  return (
    <div className="grid gap-3">
      {actions.actionError && <p className="text-xs text-rose-700">{actions.actionError}</p>}
      <ReviewQueueTabs
        activeTab={filters.activeTab}
        counts={filters.counts}
        onSelect={filters.setActiveTab}
      />

      <ReviewQueueFilters
        searchQuery={filters.searchQuery}
        onSearchChange={filters.setSearchQuery}
        levelFilter={filters.levelFilter}
        levelOptions={filters.levelOptions}
        onLevelChange={filters.setLevelFilter}
        assignmentScope={filters.assignmentScope}
        onAssignmentScopeChange={filters.setAssignmentScope}
      />

      {filters.filtered.length === 0 ? (
        <ReviewQueueEmpty />
      ) : (
        <div className="grid gap-3 lg:grid-cols-[minmax(320px,1.1fr)_minmax(0,1fr)]">
          <ReviewQueueSubmissionList
            submissions={filters.filtered}
            selectedId={selection.selectedId}
            onSelect={selection.setSelectedId}
            assigneeLabel={queue.assigneeLabel}
          />

          <div className="rounded-sm border border-zinc-200 bg-white p-3">
            {selectedSubmission == null ? (
              <ReviewQueueNoSelection />
            ) : (
              <ReviewQueueDetail
                submission={selectedSubmission}
                readiness={queue.readiness}
                currentStaffId={currentStaffId}
                currentStaffRole={currentStaffRole}
                staffOptions={staffOptions}
                assigneeLabel={queue.assigneeLabel}
                assignmentValue={queue.assignmentValue}
                onAssignmentValueChange={queue.setAssignmentValue}
                revisionNotes={queue.revisionNotes}
                onRevisionNoteChange={queue.setRevisionNote}
                actions={actions}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
