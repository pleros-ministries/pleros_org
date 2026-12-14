"use client";

import type { KeyboardEvent } from "react";

import type { AdminSogpReportPastorBreakdown } from "@/lib/admin-query";

import { CompletionBarChart } from "./charts";
import { formatDate, pct } from "./format";
import { SectionHeader } from "./panels";

const HEADINGS = [
  "Pastor",
  "Enrollees",
  "Avg completion",
  "Reviews",
  "Prayer watch",
  "Left behind",
  "Contact attempted",
  "Last attempt",
];

function ContactAttempted({ row }: { row: AdminSogpReportPastorBreakdown }) {
  if (!row.pastorId) return <span className="text-zinc-400">n/a</span>;
  return (
    <>
      {row.contactedCount}/{row.enrollees}
      {row.neverContactedCount ? (
        <span className="ml-1 text-[10px] text-amber-700">({row.neverContactedCount} never)</span>
      ) : null}
    </>
  );
}

function PastorBreakdownRow({
  row,
  onSelectPastor,
}: {
  row: AdminSogpReportPastorBreakdown;
  onSelectPastor: (pastorId: string | null) => void;
}) {
  function handleKeyDown(event: KeyboardEvent<HTMLTableRowElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectPastor(row.pastorId);
    }
  }

  return (
    <tr
      tabIndex={0}
      onClick={() => onSelectPastor(row.pastorId)}
      onKeyDown={handleKeyDown}
      className="cursor-pointer hover:bg-zinc-50"
    >
      <td className="px-4 py-3 font-medium text-zinc-900">{row.pastorName}</td>
      <td className="px-4 py-3">{row.enrollees}</td>
      <td className="px-4 py-3">{pct(row.averageCompletionPercent)}</td>
      <td className="px-4 py-3">{pct(row.liveClassAttendanceRate)}</td>
      <td className="px-4 py-3">{pct(row.prayerWatchParticipationRate)}</td>
      <td className="px-4 py-3">{row.leftBehindCount}</td>
      <td className="px-4 py-3">
        <ContactAttempted row={row} />
      </td>
      <td className="px-4 py-3">
        {row.lastContactAttemptAt ? formatDate(row.lastContactAttemptAt) : <span className="text-zinc-400">—</span>}
      </td>
    </tr>
  );
}

export function PastorBreakdownSection({
  rows,
  onSelectPastor,
}: {
  rows: AdminSogpReportPastorBreakdown[];
  onSelectPastor: (pastorId: string | null) => void;
}) {
  if (!rows.length) return null;

  return (
    <section className="rounded-sm border border-zinc-200 bg-white">
      <SectionHeader
        title="By pastor — enrollee participation"
        description={
          <>
            Click a pastor to filter the whole report. Contact attempts are clicks on WhatsApp/Call/Email, not confirmed
            conversations.
          </>
        }
      />
      <div className="h-64 w-full p-4">
        <CompletionBarChart
          rows={rows.map((row) => ({ name: row.pastorName, averageCompletionPercent: row.averageCompletionPercent }))}
          marginTop={4}
        />
      </div>
      <div className="overflow-x-auto">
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
            {rows.map((row) => (
              <PastorBreakdownRow key={row.pastorId ?? "unassigned"} row={row} onSelectPastor={onSelectPastor} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
