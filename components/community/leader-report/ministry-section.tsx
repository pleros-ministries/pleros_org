"use client";

import { Fragment, useState } from "react";
import Link from "next/link";

import { ExpandButton } from "@/components/ppc/expandable-table-row";
import { totalReached } from "@/lib/community/ministry-report";
import { dateKeyLabel } from "@/lib/community/time";
import { shiftDate } from "@/lib/sogp/daily-date";

import { MemberActivityList } from "../report/member-activity-list";
import { leaderReportHref, type LeaderMinistryDay, type LeaderMinistryRow } from "./types";

const NUMBER_CELL =
  "px-2 py-2 text-right tabular-nums text-[var(--color-community-ink)]";
const HEADINGS = ["Activities", "Reached", "Present", "Saved", "Follow-ups"];

function DayLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      scroll={false}
      className="text-[var(--color-community-blue)] underline underline-offset-2"
    >
      {children}
    </Link>
  );
}

function MinistryRow({
  row,
  open,
  onToggle,
}: {
  row: LeaderMinistryRow;
  open: boolean;
  onToggle: () => void;
}) {
  const detailId = `leader-ministry-${row.userId}`;
  const numbers = [
    row.activities.length,
    totalReached(row.totals),
    row.totals.attendance,
    row.totals.saved,
    row.totals.followUps,
  ];
  return (
    <Fragment>
      <tr>
        <td className="whitespace-nowrap px-2 py-2 font-medium text-[var(--color-community-ink)]">
          {row.name}
        </td>
        {numbers.map((value, column) => (
          <td key={HEADINGS[column]} className={NUMBER_CELL}>
            {value}
          </td>
        ))}
        <td className="px-2 py-1 text-right">
          <ExpandButton
            expanded={open}
            controls={detailId}
            label={`activities for ${row.name}`}
            onToggle={onToggle}
          />
        </td>
      </tr>
      {open ? (
        <tr id={detailId} className="bg-[var(--color-community-canvas)]/60">
          <td colSpan={7} className="px-3 py-2.5">
            <MemberActivityList activities={row.activities} />
          </td>
        </tr>
      ) : null}
    </Fragment>
  );
}

function MinistryTable({
  rows,
  expandedMember,
  onExpand,
}: {
  rows: LeaderMinistryRow[];
  expandedMember: string | null;
  onExpand: (userId: string | null) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-[var(--color-community-canvas)] text-[var(--color-community-muted)]">
          <tr>
            <th className="px-2 py-2 font-medium">Member</th>
            {HEADINGS.map((heading) => (
              <th key={heading} className="px-2 py-2 text-right font-medium">{heading}</th>
            ))}
            <th className="px-2 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-community-edge)]">
          {rows.map((row) => {
            const open = expandedMember === row.userId;
            return (
              <MinistryRow
                key={row.userId}
                row={row}
                open={open}
                onToggle={() => onExpand(open ? null : row.userId)}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The day's ministry reports from the group's members, with a day at a time. */
export function MinistrySection({
  ministry,
  unitId,
}: {
  ministry: LeaderMinistryDay;
  unitId: number;
}) {
  // Lives here, not in the table, so an open row survives a day with no reports.
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  return (
    <section className="grid gap-2 rounded-sm border border-[var(--color-community-edge)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
          Ministry reports · {dateKeyLabel(ministry.dateKey)}
        </h2>
        <div className="flex items-center gap-3 text-xs">
          <DayLink href={leaderReportHref(unitId, shiftDate(ministry.dateKey, -1))}>
            Previous day
          </DayLink>
          {ministry.dateKey < ministry.today ? (
            <DayLink href={leaderReportHref(unitId, shiftDate(ministry.dateKey, 1))}>
              Next day
            </DayLink>
          ) : null}
        </div>
      </div>
      <p className="text-xs text-[var(--color-community-muted)]">
        {ministry.rows.length} of {ministry.memberCount} members sent a
        report. Numbers are as each person entered them; open a row for
        each activity and its note.
      </p>
      {ministry.rows.length > 0 ? (
        <MinistryTable
          rows={ministry.rows}
          expandedMember={expandedMember}
          onExpand={setExpandedMember}
        />
      ) : null}
    </section>
  );
}
