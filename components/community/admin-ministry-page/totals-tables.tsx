import { useState, type ReactNode } from "react";

import { totalReached } from "@/lib/community/ministry-report";
import { dateKeyLabel } from "@/lib/community/time";
import type {
  MinistryDayTotals,
  MinistryMemberTotals,
} from "@/lib/db/queries/ministry-activities";

import {
  columns,
  hrefFor,
  kindSummary,
  sortRows,
  type PageParams,
  type SortState,
} from "./helpers";
import {
  CountCells,
  EmptyRow,
  LinkCell,
  NumberSortHeaders,
  SectionHeading,
  SortHeader,
} from "./table-parts";

const EMPTY_RANGE = "No activities in this range.";

/** A titled, scrolling, sortable table of totals across the range. */
function TotalsTable({
  heading,
  note,
  headers,
  emptyColSpan,
  children,
}: {
  heading: ReactNode;
  note: string;
  headers: ReactNode;
  emptyColSpan: number;
  /** The rows, or null when the range has none. */
  children: ReactNode;
}) {
  return (
    <section className="grid gap-2">
      <SectionHeading note={note}>{heading}</SectionHeading>
      <div className="max-h-[32rem] overflow-auto rounded-sm border border-zinc-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-zinc-50 text-zinc-500">
            <tr>{headers}</tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {children ?? <EmptyRow colSpan={emptyColSpan}>{EMPTY_RANGE}</EmptyRow>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Each member's totals over the range, most reached first. */
export function MemberTotalsTable({
  totalsByMember,
  params,
}: {
  totalsByMember: MinistryMemberTotals[];
  params: PageParams;
}) {
  const [sort, setSort] = useState<SortState>({ key: "reached", descending: true });
  const sorted = sortRows(totalsByMember, sort, (row) => row.name);
  return (
    <TotalsTable
      heading={<>By member ({totalsByMember.length})</>}
      note=" · click a column to sort"
      emptyColSpan={columns + 5}
      headers={
        <>
          <SortHeader label="Member" sortKey="label" sort={sort} onSort={setSort} align="left" />
          <th className="px-2 py-2 font-medium">Group</th>
          <SortHeader label="Days" sortKey="days" sort={sort} onSort={setSort} />
          <SortHeader label="Activities" sortKey="activities" sort={sort} onSort={setSort} />
          <SortHeader label="Reached" sortKey="reached" sort={sort} onSort={setSort} />
          <NumberSortHeaders sort={sort} onSort={setSort} />
        </>
      }
    >
      {sorted.length === 0
        ? null
        : sorted.map((row) => (
            <tr key={row.userId}>
              <LinkCell href={hrefFor({ ...params, member: row.userId })}>{row.name}</LinkCell>
              <td className="whitespace-nowrap px-2 py-2">{row.unitName ?? "—"}</td>
              <td className="px-2 py-2 text-right tabular-nums">{row.days}</td>
              <CountCells
                activities={row.activities}
                reached={totalReached(row)}
                numbers={row}
                title={kindSummary(row.byKind)}
              />
            </tr>
          ))}
    </TotalsTable>
  );
}

/** Each day in the range with at least one activity, newest first. */
export function DayTotalsTable({
  totalsByDay,
  params,
}: {
  totalsByDay: MinistryDayTotals[];
  params: PageParams;
}) {
  const [sort, setSort] = useState<SortState>({ key: "label", descending: true });
  const sorted = sortRows(totalsByDay, sort, (row) => row.dateKey);
  return (
    <TotalsTable
      heading="Day by day"
      note=" · days with at least one activity"
      emptyColSpan={columns + 4}
      headers={
        <>
          <SortHeader label="Day" sortKey="label" sort={sort} onSort={setSort} align="left" />
          <SortHeader label="Members" sortKey="members" sort={sort} onSort={setSort} />
          <SortHeader label="Activities" sortKey="activities" sort={sort} onSort={setSort} />
          <SortHeader label="Reached" sortKey="reached" sort={sort} onSort={setSort} />
          <NumberSortHeaders sort={sort} onSort={setSort} />
        </>
      }
    >
      {sorted.length === 0
        ? null
        : sorted.map((day) => (
            <tr key={day.dateKey}>
              <LinkCell href={hrefFor({ ...params, date: day.dateKey })}>
                {dateKeyLabel(day.dateKey)}
              </LinkCell>
              <td className="px-2 py-2 text-right tabular-nums">{day.members}</td>
              <CountCells
                activities={day.activities}
                reached={totalReached(day)}
                numbers={day}
                title={kindSummary(day.byKind)}
              />
            </tr>
          ))}
    </TotalsTable>
  );
}
