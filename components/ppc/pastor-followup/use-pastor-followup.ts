"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  moveEnrolleesToCohort,
  setCohortMoveResponse,
  setEnrolleeFullness,
} from "@/app/admin/(app)/(pastor-only)/_actions/pastor-followup-actions";
import type { PastorEnrollee } from "@/lib/db/queries/pastor-followups";
import type { CohortMoveTarget } from "@/lib/sogp/cohort-move";
import type { FullnessMembership } from "@/lib/sogp/fullness";

import type { Notice } from "./followup-notices";
import {
  filterEnrollees,
  moveResultText,
  searchEnrollees,
  sortEnrollees,
  type CohortMoveStates,
  type EnrolleeFilters,
  type SortKey,
} from "./pastor-followup-model";

const DAILY_QUERY_KEY = ["pastor", "sogp", "daily"];

/** Which enrollees are ticked for bulk actions. */
export function useEnrolleeSelection() {
  const [selected, setSelected] = useState<Set<number>>(() => new Set());

  function clear() {
    setSelected(new Set());
  }

  function toggle(enrollmentId: number, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(enrollmentId);
      else next.delete(enrollmentId);
      return next;
    });
  }

  function selectAll(ids: number[], checked: boolean) {
    setSelected(checked ? new Set(ids) : new Set());
  }

  return { selected, clear, toggle, selectAll };
}

/** Filters (which also clear the selection), search and sort for the list. */
export function useFollowupList({
  enrollees,
  moveStates,
  moveTarget,
  onNarrow,
}: {
  enrollees: PastorEnrollee[];
  moveStates: CohortMoveStates;
  moveTarget: CohortMoveTarget | null;
  /** Called whenever the shown set narrows or widens, so the selection resets. */
  onNarrow: () => void;
}) {
  const [search, setSearchValue] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("recent");
  const [filters, setFilters] = useState<EnrolleeFilters>({
    fullness: "all",
    cohort: "all",
    status: "all",
    move: "all",
  });

  const filtered = useMemo(
    () => filterEnrollees(enrollees, filters, moveStates, moveTarget),
    [enrollees, filters, moveStates, moveTarget],
  );

  const visible = useMemo(
    () => sortEnrollees(searchEnrollees(filtered, search), sortKey),
    [filtered, search, sortKey],
  );

  function setSearch(value: string) {
    setSearchValue(value);
    onNarrow();
  }

  function changeFilters(change: Partial<EnrolleeFilters>) {
    setFilters((current) => ({ ...current, ...change }));
    onNarrow();
  }

  return { search, setSearch, sortKey, setSortKey, filters, changeFilters, filtered, visible };
}

/** Fullness tags show at once; a failed save rolls back with a message. */
export function useFullnessTags(enrollees: PastorEnrollee[], onSaved: () => void) {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Tags show immediately; the server action's revalidation then replaces
  // `enrollees` with the saved values.
  const [shownEnrollees, applyFullness] = useOptimistic(
    enrollees,
    (state, update: { ids: Set<number>; value: FullnessMembership | null }) =>
      state.map((enrollee) =>
        update.ids.has(enrollee.enrollmentId) ? { ...enrollee, fullness: update.value } : enrollee,
      ),
  );

  function setFullness(ids: number[], value: FullnessMembership | null) {
    if (!ids.length) return;
    setError(null);
    startTransition(async () => {
      applyFullness({ ids: new Set(ids), value });
      const result = await setEnrolleeFullness({ enrollmentIds: ids, value });
      if (result.error) {
        setError(result.error);
        return;
      }
      onSaved();
      await queryClient.invalidateQueries({ queryKey: DAILY_QUERY_KEY });
    });
  }

  return { shownEnrollees, setFullness, pending, error };
}

/** Asking and moving the selected people into the cohort getting ready. */
export function useBulkCohortMove({
  moveTarget,
  movableIds,
  onDone,
}: {
  moveTarget: CohortMoveTarget | null;
  movableIds: number[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function markAsked() {
    const target = moveTarget;
    if (!target || !movableIds.length) return;
    setNotice(null);
    startTransition(async () => {
      const result = await setCohortMoveResponse({
        enrollmentIds: movableIds,
        targetCohortId: target.id,
        response: "asked",
      });
      if (result.error) {
        setNotice({ isError: true, text: result.error });
        return;
      }
      onDone();
    });
  }

  function move() {
    const target = moveTarget;
    if (!target || !movableIds.length) return;
    setNotice(null);
    startTransition(async () => {
      const result = await moveEnrolleesToCohort({
        enrollmentIds: movableIds,
        targetCohortId: target.id,
      });
      setConfirmOpen(false);
      if (result.error) {
        setNotice({ isError: true, text: result.error });
        return;
      }
      setNotice({
        isError: result.skipped.length > 0,
        text: moveResultText(target.title, result.moved, result.skipped),
      });
      onDone();
      await queryClient.invalidateQueries({ queryKey: DAILY_QUERY_KEY });
    });
  }

  return { pending, notice, confirmOpen, setConfirmOpen, markAsked, move };
}
