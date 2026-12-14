"use client";

import { useState } from "react";

import { PhoneBack, usePhoneDetail } from "@/components/ppc/phone-detail";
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

const PAGE_SIZE = 50;

/** The PPC staff review queue: filters, the submission list and the selected submission. */
export function ReviewQueueClient({
  submissions,
  currentStaffId,
  currentStaffRole,
  staffOptions,
}: ReviewQueueClientProps) {
  const queue = useReviewQueue({ submissions, currentStaffId, staffOptions });
  const { filters, selection, selectedSubmission, actions } = queue;
  const phone = usePhoneDetail();
  // 50 at a time (14 December 2026: drawing all 1,339 twice made the page slow and 174,000px tall on a
  // phone). Search and filters still cover everything; a new filter starts again at 50.
  const [shown, setShown] = useState(PAGE_SIZE);
  const [seenFiltered, setSeenFiltered] = useState(filters.filtered);
  if (seenFiltered !== filters.filtered) {
    setSeenFiltered(filters.filtered);
    setShown(PAGE_SIZE);
  }
  const visible = filters.filtered.slice(0, shown);
  const remaining = filters.filtered.length - visible.length;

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
          <div className={phone.listClass || undefined}>
            <ReviewQueueSubmissionList
              submissions={visible}
              selectedId={selection.selectedId}
              onSelect={(id) => {
                selection.setSelectedId(id);
                phone.show();
              }}
              assigneeLabel={queue.assigneeLabel}
            />
            {remaining > 0 ? (
              <button
                type="button"
                onClick={() => setShown((count) => count + PAGE_SIZE)}
                className="mt-2 min-h-9 w-full rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Show {Math.min(PAGE_SIZE, remaining)} more · {remaining.toLocaleString("en-GB")} left
              </button>
            ) : null}
          </div>

          <div className={`rounded-sm border border-zinc-200 bg-white p-3 ${phone.detailClass}`}>
            <PhoneBack label="Back to the queue" onBack={phone.back} />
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
