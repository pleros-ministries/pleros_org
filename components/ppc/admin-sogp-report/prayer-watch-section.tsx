"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  getAdminSogpPrayerWatchRoster,
  type AdminSogpPrayerWatchRosterEntry,
} from "@/app/admin/_actions/sogp-report-actions";
import type { AdminSogpReportCohort } from "@/lib/admin-query";

import { clampToCohort } from "./format";
import { QueryStatus } from "./panels";
import { AttendanceLists } from "./rosters";

export function PrayerWatchSection({ cohort, pastorId }: { cohort: AdminSogpReportCohort; pastorId?: string }) {
  const minDate = cohort.startsAt.slice(0, 10);
  const maxDate = cohort.endsAt.slice(0, 10);
  const [date, setDate] = useState(() => clampToCohort(new Date().toISOString().slice(0, 10), minDate, maxDate));

  const { data, isLoading, error } = useQuery<AdminSogpPrayerWatchRosterEntry[]>({
    queryKey: ["admin", "sogp", "report", "prayer-watch-roster", cohort.id, pastorId ?? "all", date],
    queryFn: () => getAdminSogpPrayerWatchRoster(cohort.id, date, pastorId),
  });

  return (
    <section className="rounded-sm border border-zinc-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="ppc-heading text-sm font-semibold text-zinc-900">Prayer watch — who attended</h3>
        <label className="grid gap-1 text-xs font-medium text-zinc-700">
          Date
          <input
            type="date"
            value={date}
            min={minDate}
            max={maxDate}
            onChange={(event) => setDate(event.target.value)}
            className="h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs"
          />
        </label>
      </div>
      <div className="mt-3">
        <QueryStatus isLoading={isLoading} error={error} loadingText="Loading…" errorText="Could not load attendance." />
        {data ? <AttendanceLists rows={data} /> : null}
      </div>
    </section>
  );
}
