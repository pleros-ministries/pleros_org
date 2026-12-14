import { UNASSIGNED_PASTOR_FILTER, type AdminSogpReportData } from "@/lib/admin-query";

import { mergeSignupTrends, type CohortSelection } from "./format";

/** The active cohort, else the first; null when there are none. */
export function defaultCohortIdOf(data: AdminSogpReportData | undefined) {
  const active = data?.cohorts.find((cohort) => cohort.status === "active");
  return active?.id ?? data?.cohorts[0]?.id ?? null;
}

function pastorLabelOf(data: AdminSogpReportData, pastorFilter: string) {
  if (pastorFilter === "all") return null;
  if (pastorFilter === UNASSIGNED_PASTOR_FILTER) return "Unassigned";
  return data.pastors.find((pastor) => pastor.id === pastorFilter)?.name ?? "Selected pastor";
}

/** What the report shows for the chosen cohort (or all) and pastor filter. */
export function deriveReportView(
  data: AdminSogpReportData,
  selection: CohortSelection | null,
  pastorFilter: string,
) {
  const activeSelection: CohortSelection = selection ?? defaultCohortIdOf(data) ?? "all";
  const selectedCohort =
    activeSelection === "all" ? null : (data.cohorts.find((cohort) => cohort.id === activeSelection) ?? null);
  const leftBehindEntries =
    activeSelection === "all"
      ? data.leftBehind
      : data.leftBehind.filter((entry) => entry.cohortId === activeSelection);
  const pastorBreakdownRows = selectedCohort
    ? data.pastorBreakdown.filter((row) => row.cohortId === selectedCohort.id)
    : [];
  const signupPoints = selectedCohort ? selectedCohort.signupTrend : mergeSignupTrends(data.cohorts);

  return {
    activeSelection,
    selectedCohort,
    leftBehindEntries,
    pastorBreakdownRows,
    signupPoints,
    pastorLabel: pastorLabelOf(data, pastorFilter),
  };
}
