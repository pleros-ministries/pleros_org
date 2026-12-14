"use client";

import { AlertTriangle, CalendarDays, CheckCircle2, Users } from "lucide-react";

import { Metric } from "@/components/ppc/admin-sogp-page";
import type {
  AdminSogpReportCohort,
  AdminSogpReportData,
  AdminSogpReportLeftBehindEntry,
  AdminSogpReportSignupPoint,
} from "@/lib/admin-query";

import {
  CohortComparisonChart,
  SignupGrowthChart,
  StatusBreakdownChart,
  WeeklyParticipationChart,
} from "./charts";
import { pct } from "./format";
import { LeftBehindTable } from "./left-behind-table";
import { ChartPanel, SectionHeader } from "./panels";

export function CohortMetrics({ cohort, leftBehindCount }: { cohort: AdminSogpReportCohort; leftBehindCount: number }) {
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Metric label="Enrolled" value={cohort.totalEnrollments} hint={cohort.status.replaceAll("_", " ")} Icon={Users} />
      <Metric
        label="Average completion"
        value={pct(cohort.averageCompletionPercent)}
        hint="Required tracks"
        Icon={CheckCircle2}
      />
      <Metric
        label="Prayer watch"
        value={pct(cohort.prayerWatchParticipationRate)}
        hint="Morning prayer participation"
        Icon={CalendarDays}
      />
      <Metric label="Left behind" value={leftBehindCount} hint="Behind pace or inactive" Icon={AlertTriangle} />
    </section>
  );
}

/** Weekly participation and status for one cohort; a comparison and certificates for all. */
export function OverviewCharts({
  selectedCohort,
  cohorts,
}: {
  selectedCohort: AdminSogpReportCohort | null;
  cohorts: AdminSogpReportData["cohorts"];
}) {
  if (selectedCohort) {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title={<>Weekly participation — {selectedCohort.title}</>}>
          <WeeklyParticipationChart cohort={selectedCohort} />
        </ChartPanel>
        <ChartPanel title="Status breakdown">
          <StatusBreakdownChart cohort={selectedCohort} />
        </ChartPanel>
      </div>
    );
  }
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartPanel title="Cohort comparison">
        <CohortComparisonChart cohorts={cohorts} />
      </ChartPanel>
      <ChartPanel title="Certificates issued" bodyClassName="mt-3 grid gap-2 text-xs">
        {cohorts.map((cohort) => (
          <div key={cohort.id} className="flex items-center justify-between border-b border-zinc-100 pb-2 last:border-0">
            <span className="text-zinc-700">{cohort.title}</span>
            <span className="font-medium text-zinc-900">{cohort.certificatesIssued}</span>
          </div>
        ))}
      </ChartPanel>
    </div>
  );
}

export function SignupGrowthSection({ points, label }: { points: AdminSogpReportSignupPoint[]; label: string }) {
  return (
    <section className="rounded-sm border border-zinc-200 bg-white p-4">
      <h3 className="ppc-heading text-sm font-semibold text-zinc-900">Sign-up growth — {label}</h3>
      <p className="mt-0.5 text-xs text-zinc-500">New enrolments per week (Mon start) and running total.</p>
      {points.length ? (
        <div className="mt-3 h-64 w-full">
          <SignupGrowthChart points={points} />
        </div>
      ) : (
        <p className="mt-3 text-xs text-zinc-500">No sign-ups yet.</p>
      )}
    </section>
  );
}

export function LeftBehindSection({ entries }: { entries: AdminSogpReportLeftBehindEntry[] }) {
  return (
    <section className="overflow-x-auto rounded-sm border border-zinc-200 bg-white">
      <SectionHeader title="Left behind" description="Behind expected pace, or no recorded activity in the last 7 days." />
      <LeftBehindTable entries={entries} />
    </section>
  );
}
