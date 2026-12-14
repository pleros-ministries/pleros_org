"use client";

import { useMemo } from "react";

import type { PastorEnrollee } from "@/lib/db/queries/pastor-followups";

import { summariseProgress, type ProgressCounts } from "./pastor-followup-model";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="grid gap-0.5 rounded-sm border border-zinc-200 bg-white p-3">
      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.08em] text-zinc-400">
        {label}
      </span>
      <span className="ppc-heading text-base font-semibold text-zinc-900">{value}</span>
    </div>
  );
}

const STATS: Array<{ key: keyof ProgressCounts; label: string }> = [
  { key: "prepDone", label: "Prep complete" },
  { key: "prepStarted", label: "Prep started" },
  { key: "morningPrayerActive", label: "Morning prayer active" },
  { key: "quizzesDone", label: "Quizzes passed" },
  { key: "responsesApproved", label: "Responses approved" },
  { key: "certified", label: "Certified" },
  { key: "referring", label: "Referring" },
  { key: "notContacted", label: "Not yet contacted" },
  { key: "completed", label: "Completed SOGP" },
];

export function ProgressSummary({
  enrollees,
  totalLabel,
}: {
  enrollees: PastorEnrollee[];
  totalLabel: string;
}) {
  const counts = useMemo(() => summariseProgress(enrollees), [enrollees]);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      <Stat label={totalLabel} value={enrollees.length} />
      {STATS.map((stat) => (
        <Stat key={stat.key} label={stat.label} value={counts[stat.key]} />
      ))}
    </div>
  );
}
