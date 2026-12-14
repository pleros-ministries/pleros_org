"use client";

import { UNASSIGNED_PASTOR_FILTER, type AdminSogpReportData } from "@/lib/admin-query";

import { ExportButton } from "./export-button";
import type { CohortSelection } from "./format";

const SELECT_CLASS = "h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs";

export function ReportFilters({
  data,
  selection,
  onSelectCohort,
  pastorFilter,
  onPastorFilter,
}: {
  data: AdminSogpReportData;
  selection: CohortSelection;
  onSelectCohort: (selection: CohortSelection) => void;
  pastorFilter: string;
  onPastorFilter: (pastorFilter: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="grid gap-1 text-xs font-medium text-zinc-700">
        Cohort
        <select
          value={selection}
          onChange={(event) => onSelectCohort(event.target.value === "all" ? "all" : Number(event.target.value))}
          className={SELECT_CLASS}
        >
          <option value="all">All cohorts</option>
          {data.cohorts.map((cohort) => (
            <option key={cohort.id} value={cohort.id}>
              {cohort.title}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-xs font-medium text-zinc-700">
        Pastor
        <select value={pastorFilter} onChange={(event) => onPastorFilter(event.target.value)} className={SELECT_CLASS}>
          <option value="all">All pastors</option>
          {data.pastors.map((pastor) => (
            <option key={pastor.id} value={pastor.id}>
              {pastor.name} ({pastor.assignedCount})
            </option>
          ))}
          <option value={UNASSIGNED_PASTOR_FILTER}>Unassigned ({data.unassignedCount})</option>
        </select>
      </label>
      <div className="ml-auto">
        <ExportButton cohortId={selection} pastorFilter={pastorFilter} />
      </div>
    </div>
  );
}

export function PastorFilterBanner({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <p className="rounded-sm bg-blue-50 px-3 py-2 text-xs text-blue-900">
      Showing only <span className="font-medium">{label}</span>&rsquo;s enrollees.{" "}
      <button type="button" onClick={onClear} className="underline underline-offset-2">
        Clear filter
      </button>
    </p>
  );
}
