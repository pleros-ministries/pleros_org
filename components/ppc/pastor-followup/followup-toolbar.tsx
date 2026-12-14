"use client";

import type { PastorCohortWindow } from "@/lib/db/queries/pastor-followups";
import { COHORT_MOVE_FILTER_OPTIONS, type CohortMoveFilter } from "@/lib/sogp/cohort-move";
import { FULLNESS_FILTER_OPTIONS, type FullnessFilter } from "@/lib/sogp/fullness";

import {
  plural,
  SORT_OPTIONS,
  STATUS_FILTER_OPTIONS,
  type EnrolleeFilters,
  type SelectOption,
  type SortKey,
  type StatusFilter,
} from "./pastor-followup-model";

const controlClass = "h-8 rounded-sm border border-zinc-200 bg-white px-2";

function LabelledSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | number;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-1.5">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={controlClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FollowupFilters({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  cohorts,
  showMoveFilter,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  filters: EnrolleeFilters;
  onFiltersChange: (change: Partial<EnrolleeFilters>) => void;
  cohorts: PastorCohortWindow[];
  showMoveFilter: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        aria-label="Search name, email or phone"
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search name, email, phone…"
        className="h-8 rounded-sm border border-zinc-200 px-2.5"
      />
      <LabelledSelect
        label="Fullness"
        value={filters.fullness}
        options={FULLNESS_FILTER_OPTIONS}
        onChange={(value) => onFiltersChange({ fullness: value as FullnessFilter })}
      />
      {cohorts.length > 1 ? (
        <LabelledSelect
          label="Cohort"
          value={filters.cohort}
          options={[
            { value: "all", label: "All" },
            ...cohorts.map((cohort) => ({ value: cohort.id, label: cohort.title })),
          ]}
          onChange={(value) => onFiltersChange({ cohort: value === "all" ? "all" : Number(value) })}
        />
      ) : null}
      <LabelledSelect
        label="Status"
        value={filters.status}
        options={STATUS_FILTER_OPTIONS}
        onChange={(value) => onFiltersChange({ status: value as StatusFilter })}
      />
      {showMoveFilter ? (
        <LabelledSelect
          label="Cohort move"
          value={filters.move}
          options={COHORT_MOVE_FILTER_OPTIONS}
          onChange={(value) => onFiltersChange({ move: value as CohortMoveFilter })}
        />
      ) : null}
    </div>
  );
}

export function FollowupListActions({
  count,
  sortKey,
  onSortChange,
  onExport,
}: {
  count: number;
  sortKey: SortKey;
  onSortChange: (value: SortKey) => void;
  onExport: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-zinc-500">{plural(count, "enrollee")}</span>
      <LabelledSelect
        label="Sort by"
        value={sortKey}
        options={SORT_OPTIONS}
        onChange={(value) => onSortChange(value as SortKey)}
      />
      <button
        type="button"
        onClick={onExport}
        disabled={count === 0}
        className="h-8 rounded-sm border border-zinc-200 bg-white px-3 font-medium text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Export CSV
      </button>
    </div>
  );
}
