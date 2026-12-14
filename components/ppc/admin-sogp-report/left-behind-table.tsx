import type { AdminSogpReportLeftBehindEntry } from "@/lib/admin-query";

import { formatDate, pct } from "./format";

const HEADINGS = ["Name", "Cohort", "Pastor", "Week", "Completion", "Last activity", "Reason"];

function FlagPills({ flags }: { flags: AdminSogpReportLeftBehindEntry["flags"] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {flags.includes("behind_pace") ? (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
          Behind pace
        </span>
      ) : null}
      {flags.includes("inactive_7_days") ? (
        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-medium text-rose-800">
          Inactive 7+ days
        </span>
      ) : null}
    </div>
  );
}

function LeftBehindRow({ entry }: { entry: AdminSogpReportLeftBehindEntry }) {
  return (
    <tr>
      <td className="px-4 py-3">
        <p className="font-medium text-zinc-900">{entry.name}</p>
        <p className="mt-0.5 text-[10px] text-zinc-500">{entry.email}</p>
      </td>
      <td className="px-4 py-3">{entry.cohortTitle}</td>
      <td className="px-4 py-3">{entry.pastorName ?? <span className="text-zinc-400">Unassigned</span>}</td>
      <td className="px-4 py-3">{entry.currentWeek ?? "Cohort ended"}</td>
      <td className="px-4 py-3">
        {entry.completedTrackCount}/{entry.expectedTrackCount} ({pct(entry.completionPercent)})
      </td>
      <td className="px-4 py-3">{entry.lastActivityAt ? formatDate(entry.lastActivityAt) : "Never"}</td>
      <td className="px-4 py-3">
        <FlagPills flags={entry.flags} />
      </td>
    </tr>
  );
}

export function LeftBehindTable({ entries }: { entries: AdminSogpReportLeftBehindEntry[] }) {
  if (!entries.length) {
    return <p className="px-4 py-10 text-center text-xs text-zinc-500">No participants currently flagged.</p>;
  }
  return (
    <table className="min-w-full text-left text-xs">
      <thead className="bg-zinc-50 text-zinc-500">
        <tr>
          {HEADINGS.map((heading) => (
            <th key={heading} className="px-4 py-3">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100">
        {entries.map((entry) => (
          <LeftBehindRow key={entry.enrollmentId} entry={entry} />
        ))}
      </tbody>
    </table>
  );
}
