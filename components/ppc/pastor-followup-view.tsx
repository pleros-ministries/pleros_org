"use client";

import { useRouter } from "next/navigation";

import { CohortMoveConfirmDialog } from "@/components/ppc/cohort-move-controls";
import { PastorDailyParticipationSection } from "@/components/ppc/pastor-daily-participation";
import type { PastorCohortWindow, PastorEnrollee } from "@/lib/db/queries/pastor-followups";
import type { CohortMoveTarget } from "@/lib/sogp/cohort-move";
import { ALL_PASTORS } from "@/lib/sogp/daily-participation";

import { BulkActionsBar } from "./pastor-followup/bulk-actions-bar";
import { EnrolleeRow } from "./pastor-followup/enrollee-row";
import { AdminFollowupLinks, FollowupHeader } from "./pastor-followup/followup-header";
import { FollowupNotices } from "./pastor-followup/followup-notices";
import { FollowupFilters, FollowupListActions } from "./pastor-followup/followup-toolbar";
import {
  canMoveTo,
  downloadEnrolleesCsv,
  emptyListMessage,
  plural,
  type CohortMoveStates,
} from "./pastor-followup/pastor-followup-model";
import { ProgressSummary } from "./pastor-followup/progress-summary";
import {
  useBulkCohortMove,
  useEnrolleeSelection,
  useFollowupList,
  useFullnessTags,
} from "./pastor-followup/use-pastor-followup";

export { FullnessSelect } from "./pastor-followup/fullness-controls";

export function PastorFollowupView({
  enrollees,
  cohorts,
  isAdmin,
  pastorOptions,
  selectedPastorId,
  moveTarget,
  moveStates,
}: {
  enrollees: PastorEnrollee[];
  cohorts: PastorCohortWindow[];
  isAdmin: boolean;
  pastorOptions: Array<{ id: string; name: string }>;
  selectedPastorId: string | null;
  /** The cohort enrollees can be moved into right now, if one is getting ready. */
  moveTarget: CohortMoveTarget | null;
  moveStates: CohortMoveStates;
}) {
  const router = useRouter();
  const showAll = isAdmin && selectedPastorId === ALL_PASTORS;
  const selection = useEnrolleeSelection();
  const { selected } = selection;
  const fullness = useFullnessTags(enrollees, selection.clear);
  const list = useFollowupList({
    enrollees: fullness.shownEnrollees,
    moveStates,
    moveTarget,
    onNarrow: selection.clear,
  });
  const { visible } = list;

  const canMove = (enrollee: PastorEnrollee) => canMoveTo(enrollee, moveTarget);

  // Only people who can actually move count towards the bulk move actions.
  const selectedMovable = fullness.shownEnrollees
    .filter((item) => selected.has(item.enrollmentId) && canMove(item))
    .map((item) => item.enrollmentId);
  const bulkMove = useBulkCohortMove({
    moveTarget,
    movableIds: selectedMovable,
    onDone: selection.clear,
  });

  const allVisibleSelected =
    visible.length > 0 && visible.every((item) => selected.has(item.enrollmentId));

  return (
    <div className="grid gap-4">
      <FollowupHeader
        showAll={showAll}
        isAdmin={isAdmin}
        pastorOptions={pastorOptions}
        selectedPastorId={selectedPastorId}
        onPastorChange={(pastorId) => {
          selection.clear();
          router.push(`/admin/my-enrollees?pastorId=${pastorId}`);
        }}
      />

      <ProgressSummary enrollees={list.filtered} totalLabel={showAll ? "Enrollees" : "Assigned"} />

      {isAdmin ? <AdminFollowupLinks /> : null}

      {selectedPastorId && cohorts.length > 0 ? (
        <PastorDailyParticipationSection
          cohorts={cohorts}
          pastorId={selectedPastorId}
          fullnessFilter={list.filters.fullness}
        />
      ) : null}

      <section className="overflow-hidden rounded-sm border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3 text-xs">
          <FollowupFilters
            search={list.search}
            onSearchChange={list.setSearch}
            filters={list.filters}
            onFiltersChange={list.changeFilters}
            cohorts={cohorts}
            showMoveFilter={moveTarget !== null}
          />
          <FollowupListActions
            count={visible.length}
            sortKey={list.sortKey}
            onSortChange={list.setSortKey}
            onExport={() => downloadEnrolleesCsv(visible, moveStates)}
          />
        </div>

        {isAdmin && visible.length > 0 ? (
          <label className="flex items-center gap-2 border-b border-zinc-100 bg-zinc-50/60 px-4 py-2 text-xs text-zinc-600">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={(event) =>
                selection.selectAll(
                  visible.map((item) => item.enrollmentId),
                  event.target.checked,
                )
              }
              className="size-4 accent-[var(--color-brand-blue)]"
            />
            Select all shown ({visible.length})
          </label>
        ) : null}

        <FollowupNotices fullnessError={fullness.error} moveNotice={bulkMove.notice} />

        {visible.length === 0 ? (
          <p className="px-4 py-10 text-center text-xs text-zinc-500">
            {emptyListMessage(enrollees.length > 0, showAll)}
          </p>
        ) : (
          visible.map((enrollee) => (
            <EnrolleeRow
              key={enrollee.enrollmentId}
              enrollee={enrollee}
              isAdmin={isAdmin}
              showPastor={showAll}
              selected={selected.has(enrollee.enrollmentId)}
              onSelectedChange={(checked) => selection.toggle(enrollee.enrollmentId, checked)}
              onSetFullness={(value) => fullness.setFullness([enrollee.enrollmentId], value)}
              fullnessPending={fullness.pending}
              moveTarget={canMove(enrollee) ? moveTarget : null}
              moveState={moveStates[enrollee.enrollmentId]}
            />
          ))
        )}
      </section>

      {isAdmin && selected.size > 0 ? (
        <BulkActionsBar
          selectedCount={selected.size}
          fullnessPending={fullness.pending}
          onSetFullness={(value) => fullness.setFullness([...selected], value)}
          moveTarget={moveTarget}
          movableCount={selectedMovable.length}
          movePending={bulkMove.pending}
          onMarkAsked={bulkMove.markAsked}
          onMove={() => bulkMove.setConfirmOpen(true)}
          onCancel={selection.clear}
        />
      ) : null}

      {moveTarget ? (
        <CohortMoveConfirmDialog
          open={bulkMove.confirmOpen}
          onOpenChange={bulkMove.setConfirmOpen}
          who={plural(selectedMovable.length, "enrollee")}
          target={moveTarget}
          pending={bulkMove.pending}
          onConfirm={bulkMove.move}
        />
      ) : null}
    </div>
  );
}
