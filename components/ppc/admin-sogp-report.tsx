"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getAdminSogpReportData } from "@/app/admin/_actions/read-actions";
import { ADMIN_QUERY_KEYS, UNASSIGNED_PASTOR_FILTER, type AdminSogpData, type AdminSogpReportData } from "@/lib/admin-query";
import { DailyByPastorSection } from "@/components/ppc/admin-sogp-daily-by-pastor";

import type { CohortSelection } from "./admin-sogp-report/format";
import { PastorBreakdownSection } from "./admin-sogp-report/pastor-breakdown-section";
import { PrayerWatchSection } from "./admin-sogp-report/prayer-watch-section";
import { PastorFilterBanner, ReportFilters } from "./admin-sogp-report/report-filters";
import {
  CohortMetrics,
  LeftBehindSection,
  OverviewCharts,
  SignupGrowthSection,
} from "./admin-sogp-report/report-sections";
import { deriveReportView } from "./admin-sogp-report/report-view";
import { ReviewsSection, TeachingSection } from "./admin-sogp-report/schedule-sections";

type ReportProps = {
  tracks: AdminSogpData["tracks"];
  liveClasses: AdminSogpData["liveClasses"];
};

function ReportMessage({ tone = "muted", children }: { tone?: "muted" | "error"; children: string }) {
  return (
    <p className={`px-4 py-10 text-center text-xs ${tone === "error" ? "text-rose-700" : "text-zinc-500"}`}>{children}</p>
  );
}

function ReportBody({
  data,
  tracks,
  liveClasses,
  selection,
  setSelection,
  pastorFilter,
  setPastorFilter,
}: ReportProps & {
  data: AdminSogpReportData;
  selection: CohortSelection | null;
  setSelection: (selection: CohortSelection) => void;
  pastorFilter: string;
  setPastorFilter: (pastorFilter: string) => void;
}) {
  const pastorId = pastorFilter === "all" ? undefined : pastorFilter;
  const view = deriveReportView(data, selection, pastorFilter);
  const { selectedCohort } = view;

  return (
    <div className="grid gap-4">
      <ReportFilters
        data={data}
        selection={view.activeSelection}
        onSelectCohort={setSelection}
        pastorFilter={pastorFilter}
        onPastorFilter={setPastorFilter}
      />
      {view.pastorLabel ? <PastorFilterBanner label={view.pastorLabel} onClear={() => setPastorFilter("all")} /> : null}

      {selectedCohort ? <CohortMetrics cohort={selectedCohort} leftBehindCount={view.leftBehindEntries.length} /> : null}

      {selectedCohort ? <DailyByPastorSection cohort={selectedCohort} /> : null}

      <OverviewCharts selectedCohort={selectedCohort} cohorts={data.cohorts} />

      {selectedCohort ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <TeachingSection cohortId={selectedCohort.id} pastorId={pastorId} tracks={tracks} />
          <ReviewsSection cohortId={selectedCohort.id} pastorId={pastorId} liveClasses={liveClasses} />
        </div>
      ) : null}

      {/* Keyed by cohort so a new cohort starts its date again inside its own dates (14 December 2026). */}
      {selectedCohort ? <PrayerWatchSection key={selectedCohort.id} cohort={selectedCohort} pastorId={pastorId} /> : null}

      <SignupGrowthSection points={view.signupPoints} label={selectedCohort ? selectedCohort.title : "all cohorts"} />

      {selectedCohort ? (
        <PastorBreakdownSection
          rows={view.pastorBreakdownRows}
          onSelectPastor={(id) => setPastorFilter(id ?? UNASSIGNED_PASTOR_FILTER)}
        />
      ) : null}

      <LeftBehindSection entries={view.leftBehindEntries} />
    </div>
  );
}

export function AdminSogpReport({ tracks, liveClasses }: ReportProps) {
  const [pastorFilter, setPastorFilter] = useState<string>("all");
  const pastorId = pastorFilter === "all" ? undefined : pastorFilter;
  const { data, isLoading, error } = useQuery({
    queryKey: [...ADMIN_QUERY_KEYS.sogpReport, pastorFilter],
    queryFn: () => getAdminSogpReportData({ pastorId }),
    placeholderData: keepPreviousData,
  });
  const [selection, setSelection] = useState<CohortSelection | null>(null);

  if (!data) {
    return error ? (
      <ReportMessage tone="error">Could not load the report.</ReportMessage>
    ) : (
      <ReportMessage>{isLoading ? "Loading report…" : ""}</ReportMessage>
    );
  }

  if (!data.cohorts.length) {
    return <ReportMessage>No cohorts to report on yet.</ReportMessage>;
  }

  return (
    <ReportBody
      data={data}
      tracks={tracks}
      liveClasses={liveClasses}
      selection={selection}
      setSelection={setSelection}
      pastorFilter={pastorFilter}
      setPastorFilter={setPastorFilter}
    />
  );
}
