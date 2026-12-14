"use client";

import type { CohortMoveTarget } from "@/lib/sogp/cohort-move";
import type { FullnessMembership } from "@/lib/sogp/fullness";

const secondaryButton =
  "h-8 rounded-sm border border-zinc-200 bg-white px-3 font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60";

const FULLNESS_ACTIONS: Array<{ value: FullnessMembership | null; label: string; className: string }> = [
  {
    value: "fullness",
    label: "Mark as Fullness",
    className: "h-8 rounded-sm bg-[var(--color-brand-blue)] px-3 font-medium text-white disabled:opacity-60",
  },
  { value: "non_fullness", label: "Mark as Non-Fullness", className: secondaryButton },
  { value: null, label: "Clear tag", className: secondaryButton },
];

export function BulkActionsBar({
  selectedCount,
  fullnessPending,
  onSetFullness,
  moveTarget,
  movableCount,
  movePending,
  onMarkAsked,
  onMove,
  onCancel,
}: {
  selectedCount: number;
  fullnessPending: boolean;
  onSetFullness: (value: FullnessMembership | null) => void;
  moveTarget: CohortMoveTarget | null;
  movableCount: number;
  movePending: boolean;
  onMarkAsked: () => void;
  onMove: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-sm border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md"
    >
      <span className="font-medium text-zinc-900">{selectedCount} selected</span>
      {FULLNESS_ACTIONS.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={fullnessPending}
          onClick={() => onSetFullness(action.value)}
          className={action.className}
        >
          {action.label}
        </button>
      ))}
      {moveTarget && movableCount > 0 ? (
        <>
          <button
            type="button"
            disabled={movePending}
            onClick={onMarkAsked}
            className={secondaryButton}
          >
            Mark {movableCount} as asked
          </button>
          <button
            type="button"
            disabled={movePending}
            onClick={onMove}
            className="h-8 rounded-sm border border-[var(--color-brand-blue)] bg-white px-3 font-medium text-[var(--color-brand-blue)] hover:bg-sky-50 disabled:opacity-60"
          >
            Move {movableCount} to {moveTarget.title}
          </button>
        </>
      ) : null}
      <button
        type="button"
        onClick={onCancel}
        className="ml-auto h-8 px-2 font-medium text-zinc-500 hover:text-zinc-800"
      >
        Cancel
      </button>
    </div>
  );
}
