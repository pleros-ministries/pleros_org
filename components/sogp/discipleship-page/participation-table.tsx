"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { getDiscipleParticipationAction } from "@/app/(site)/dashboard/sogp/discipleship/_actions";
import { getDiscipleMinistryAction } from "@/app/(site)/dashboard/community/_actions/report-actions";
import { StatusPill } from "@/components/dashboard/v3/primitives";
import { Mark } from "@/components/ppc/admin-sogp-daily-by-pastor";
import { DetailGrid, ExpandButton } from "@/components/ppc/expandable-table-row";
import type { DiscipleMinistryDay } from "@/lib/db/queries/ministry-activities";
import type {
  DiscipleDayParticipation,
  DiscipleSummary,
  DiscipleshipDashboardData,
} from "@/lib/db/queries/sogp-discipleship";
import { clampDate, lagosToday, shiftDate } from "@/lib/sogp/daily-date";

import { DiscipleDetails } from "./disciple-details";
import {
  STATUS_DISPLAY,
  previewParticipation,
  stepButtonClass,
  summariseDay,
  type GroupPrompts,
  type LeaderEpisodeQuestion,
} from "./shared";

type TableProps = {
  groupId: number;
  groupName: string;
  paused: boolean;
  prompts: GroupPrompts;
  episodeQuestions: LeaderEpisodeQuestion[];
  disciples: DiscipleSummary[];
  range: DiscipleshipDashboardData["participationRange"];
  preview: boolean;
};

/** The day's activities, in column order. */
const DAY_COLUMNS = [
  { field: "prayerWatch", label: "Prayer watch", key: "prayer" },
  { field: "listened", label: "Teaching", key: "teaching" },
  { field: "quizAttempted", label: "Quiz", key: "quiz" },
  { field: "writtenSubmitted", label: "Response", key: "response" },
  { field: "reviewAttended", label: "Review", key: "review" },
] as const;
const DESKTOP_COLUMNS = ["Status", ...DAY_COLUMNS.map((column) => column.label)];

export function DiscipleParticipationTable({
  groupId,
  groupName,
  paused,
  prompts,
  episodeQuestions,
  disciples,
  range,
  preview,
}: TableProps) {
  const maxDate = range?.end ?? lagosToday();
  const minDate = range?.start ?? maxDate;
  const [date, setDate] = useState(maxDate);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const toggle = (id: number) => setExpandedId((current) => (current === id ? null : id));
  const { dayByMembership, ministryByMembership, isLoading, error } = useParticipationDay({
    groupId,
    date,
    disciples,
    preview,
  });

  return (
    <div className="overflow-hidden rounded-sm border border-zinc-200 bg-white">
      <DayStepper date={date} minDate={minDate} maxDate={maxDate} onChange={setDate} />

      {error ? (
        <p role="alert" className="px-3 py-2 text-xs text-red-700">
          Couldn&apos;t load this day. Try again shortly.
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-zinc-50 text-(--color-text-muted)">
            <tr>
              <th className="px-3 py-2.5 font-medium">Disciple</th>
              {DESKTOP_COLUMNS.map((column) => (
                <th key={column} className="hidden px-3 py-2.5 font-medium md:table-cell">{column}</th>
              ))}
              <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">Reached</th>
              <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">Saved</th>
              <th className="px-3 py-2.5 text-right font-medium md:hidden">Done</th>
              <th className="w-8 px-2 py-2.5">
                <span className="sr-only">Details</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {disciples.map((disciple) => (
              <DiscipleRows
                key={disciple.membershipId}
                disciple={disciple}
                day={dayByMembership.get(disciple.membershipId) ?? null}
                report={ministryByMembership.get(disciple.membershipId) ?? null}
                isLoading={isLoading}
                expanded={expandedId === disciple.membershipId}
                onToggle={() => toggle(disciple.membershipId)}
                renderDetails={() => (
                  <DiscipleDetails
                    disciple={disciple}
                    groupName={groupName}
                    paused={paused}
                    prompts={prompts}
                    episodeQuestions={episodeQuestions.filter(
                      (question) => question.askerEnrollmentId === disciple.enrollmentId,
                    )}
                    preview={preview}
                  />
                )}
              />
            ))}
          </tbody>
        </table>
      </div>

      <p className="border-t border-zinc-100 px-3 py-2 text-[0.65rem] text-(--color-text-muted)">
        <span className="md:hidden">Done counts the activities they did that day. </span>
        Highlighted disciples took no part that day; — means no teaching was released.
      </p>
    </div>
  );
}

/** The group's activity on one day, and what each disciple reported for their
 * ministry that day: numbers only. */
function useParticipationDay({
  groupId,
  date,
  disciples,
  preview,
}: {
  groupId: number;
  date: string;
  disciples: DiscipleSummary[];
  preview: boolean;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: [
      "discipleship",
      "participation",
      groupId,
      date,
      disciples.map((d) => d.membershipId).join(),
    ],
    queryFn: () =>
      preview
        ? Promise.resolve(previewParticipation(disciples, date))
        : getDiscipleParticipationAction(groupId, date),
    placeholderData: keepPreviousData,
  });
  const dayByMembership = new Map((data ?? []).map((day) => [day.membershipId, day]));

  const { data: ministry } = useQuery({
    queryKey: ["discipleship", "ministry", groupId, date],
    queryFn: () => getDiscipleMinistryAction(groupId, date),
    enabled: !preview,
    placeholderData: keepPreviousData,
  });
  const ministryByMembership = new Map(
    (ministry ?? []).map((report) => [report.membershipId, report]),
  );

  return { dayByMembership, ministryByMembership, isLoading, error };
}

function DayStepper({
  date,
  minDate,
  maxDate,
  onChange,
}: {
  date: string;
  minDate: string;
  maxDate: string;
  onChange: (date: string) => void;
}) {
  return (
    <div className="flex items-end gap-2 border-b border-zinc-100 px-3 py-2.5">
      <button
        type="button"
        aria-label="Previous day"
        disabled={date <= minDate}
        onClick={() => onChange(clampDate(shiftDate(date, -1), minDate, maxDate))}
        className={stepButtonClass}
      >
        <ChevronLeftIcon className="size-3.5" />
      </button>
      <label className="grid min-w-0 flex-1 gap-1 text-xs font-medium text-zinc-700 sm:flex-none">
        Day
        <input
          type="date"
          value={date}
          min={minDate}
          max={maxDate}
          onChange={(event) => event.target.value && onChange(event.target.value)}
          className="h-8 w-full min-w-0 rounded-sm border border-zinc-200 bg-white px-2 text-xs"
        />
      </label>
      <button
        type="button"
        aria-label="Next day"
        disabled={date >= maxDate}
        onClick={() => onChange(clampDate(shiftDate(date, 1), minDate, maxDate))}
        className={stepButtonClass}
      >
        <ChevronRightIcon className="size-3.5" />
      </button>
    </div>
  );
}

const dash = <span className="text-zinc-300">—</span>;

type RowProps = {
  disciple: DiscipleSummary;
  day: DiscipleDayParticipation | null;
  report: DiscipleMinistryDay | null;
  isLoading: boolean;
  expanded: boolean;
  onToggle: () => void;
};

/** A disciple's row in the table and, when open, the details row under it. */
function DiscipleRows({ renderDetails, ...props }: RowProps & { renderDetails: () => ReactNode }) {
  const summary = summariseDay(props.day, props.report);
  const rowTone = summary.inactive ? "bg-(--status-amber-bg)" : "";
  const detailsId = `disciple-${props.disciple.membershipId}`;

  return (
    <>
      <DiscipleRow {...props} summary={summary} rowTone={rowTone} detailsId={detailsId} />
      {props.expanded ? (
        <tr id={detailsId} className={rowTone}>
          <td colSpan={11} className="px-3 pb-3 pt-0">
            <div className="grid gap-2.5">
              {props.day ? <DayDetailGrid day={props.day} report={props.report} reached={summary.reached} /> : null}
              {renderDetails()}
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

function DiscipleRow({
  disciple,
  day,
  report,
  isLoading,
  expanded,
  onToggle,
  summary,
  rowTone,
  detailsId,
}: RowProps & { summary: ReturnType<typeof summariseDay>; rowTone: string; detailsId: string }) {
  const status = disciple.status ? STATUS_DISPLAY[disciple.status] : null;
  const statusPill = status ? <StatusPill tone={status.tone}>{status.label}</StatusPill> : null;
  const loadingMark = <span className="text-zinc-300">{isLoading ? "…" : "—"}</span>;

  return (
    <tr
      onClick={onToggle}
      className={`cursor-pointer hover:bg-zinc-50 ${rowTone} ${expanded ? "border-b-0" : ""}`}
    >
      <NameCell disciple={disciple} statusPill={statusPill} />
      <td className="hidden px-3 py-3 md:table-cell">{statusPill ?? dash}</td>
      {DAY_COLUMNS.map((column) => (
        <td key={column.key} className="hidden px-3 py-3 md:table-cell">
          {day ? <Mark value={day[column.field]} /> : loadingMark}
        </td>
      ))}
      <td className="hidden px-3 py-3 text-right tabular-nums md:table-cell">{summary.reached ?? dash}</td>
      <td className="hidden px-3 py-3 text-right tabular-nums md:table-cell">
        {report ? report.saved : dash}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-right md:hidden">
        {day ? (
          <span className={summary.inactive ? "text-red-700" : "font-medium text-(--color-text-strong)"}>
            {summary.done}/{summary.total}
          </span>
        ) : (
          loadingMark
        )}
      </td>
      <td className="px-2 py-3">
        <ExpandButton
          expanded={expanded}
          controls={detailsId}
          label={`details for ${disciple.firstName}`}
          onToggle={onToggle}
        />
      </td>
    </tr>
  );
}

function NameCell({ disciple, statusPill }: { disciple: DiscipleSummary; statusPill: ReactNode }) {
  return (
    <td className="px-3 py-3">
      <span className="block max-w-[11rem] truncate text-sm font-medium text-(--color-text-strong) sm:max-w-none">
        {disciple.name}
      </span>
      {disciple.openPrayerCount > 0 ? (
        <span className="mt-1 inline-block rounded-full bg-sky-50 px-2 py-0.5 text-[0.65rem] font-medium text-[var(--color-brand-blue)]">
          {disciple.openPrayerCount} prayer request{disciple.openPrayerCount === 1 ? "" : "s"}
        </span>
      ) : null}
      {statusPill ? <div className="mt-1 md:hidden">{statusPill}</div> : null}
    </td>
  );
}

/** The day and ministry numbers again, for phones, where the columns are hidden. */
function DayDetailGrid({
  day,
  report,
  reached,
}: {
  day: DiscipleDayParticipation;
  report: DiscipleMinistryDay | null;
  reached: number | null;
}) {
  return (
    <div className="md:hidden">
      <DetailGrid
        items={[
          ...DAY_COLUMNS.map(
            (column): [string, ReactNode] => [column.label, <Mark key={column.key} value={day[column.field]} />],
          ),
          ["Reached", reached ?? "No report"],
          ["Saved", report ? report.saved : "No report"],
        ]}
      />
    </div>
  );
}
