import { useState } from "react";
import Link from "next/link";

import { sumMinistryNumbers, totalReached } from "@/lib/community/ministry-report";
import { dateKeyLabel } from "@/lib/community/time";
import type { StaffMinistryRow } from "@/lib/db/queries/ministry-activities";
import { shiftDate } from "@/lib/sogp/daily-date";

import {
  activitySummary,
  columns,
  activityTitle,
  controlClass,
  countKinds,
  exportUnitParam,
  hrefFor,
  kindSummary,
  type GoTo,
  type PageParams,
} from "./helpers";
import {
  CountCells,
  EmptyRow,
  ExpandableActivityRow,
  LinkCell,
  NumberHeaders,
  SectionHeading,
  Tiles,
} from "./table-parts";

const dayLinkClass = `${controlClass} inline-flex items-center`;

function DayNavigation({
  today,
  params,
  go,
}: {
  today: string;
  params: PageParams;
  go: GoTo;
}) {
  const dateKey = params.date;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={hrefFor({ ...params, date: shiftDate(dateKey, -1) })}
        scroll={false}
        className={dayLinkClass}
      >
        Previous day
      </Link>
      <input
        type="date"
        aria-label="Day"
        value={dateKey}
        max={today}
        onChange={(event) => event.target.value && go({ date: event.target.value })}
        className={controlClass}
      />
      {dateKey < today ? (
        <Link
          href={hrefFor({ ...params, date: shiftDate(dateKey, 1) })}
          scroll={false}
          className={dayLinkClass}
        >
          Next day
        </Link>
      ) : null}
      <a
        href={`/api/admin/ministry/export?date=${dateKey}${exportUnitParam(params.unitId)}`}
        className={`${controlClass} inline-flex items-center font-medium`}
      >
        Export this day
      </a>
    </div>
  );
}

function DayMemberRow({
  row,
  params,
  open,
  onToggle,
}: {
  row: StaffMinistryRow;
  params: PageParams;
  open: boolean;
  onToggle: () => void;
}) {
  const { totals } = row;
  return (
    <ExpandableActivityRow
      logged={totals !== null}
      open={open}
      detailId={`day-member-${row.userId}`}
      label={`activities for ${row.name}`}
      onToggle={onToggle}
      colSpan={columns + 6}
      activities={row.activities}
    >
      <LinkCell href={hrefFor({ ...params, member: row.userId })} className="px-3">
        {row.name}
      </LinkCell>
      <td className="whitespace-nowrap px-3 py-2">{row.unitName ?? "—"}</td>
      <CountCells
        activities={totals ? row.activities.length : "–"}
        reached={totals ? totalReached(totals) : "–"}
        numbers={totals}
      />
      <td
        className="whitespace-nowrap px-3 py-2 text-zinc-600"
        title={activityTitle(row.activity)}
      >
        {activitySummary(row.activity)}
      </td>
    </ExpandableActivityRow>
  );
}

function DayMembersTable({
  rows,
  visible,
  params,
}: {
  rows: StaffMinistryRow[];
  visible: StaffMinistryRow[];
  params: PageParams;
}) {
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  return (
    <div className="overflow-x-auto rounded-sm border border-zinc-200 bg-white">
      <table className="w-full text-left text-xs">
        <thead className="bg-zinc-50 text-zinc-500">
          <tr>
            <th className="px-3 py-2 font-medium">Member</th>
            <th className="px-3 py-2 font-medium">Group</th>
            <th className="px-2 py-2 text-right font-medium">Activities</th>
            <th className="px-2 py-2 text-right font-medium">Reached</th>
            <NumberHeaders />
            <th className="px-3 py-2 font-medium">On Pleros</th>
            <th className="px-2 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {visible.length === 0 ? (
            <EmptyRow colSpan={columns + 6}>
              {rows.length === 0 ? "No members in this group." : "No activities for this day yet."}
            </EmptyRow>
          ) : (
            visible.map((row) => {
              const open = expandedMember === row.userId;
              return (
                <DayMemberRow
                  key={row.userId}
                  row={row}
                  params={params}
                  open={open}
                  onToggle={() => setExpandedMember(open ? null : row.userId)}
                />
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

/** One day across every member, with who reported and the day's totals. */
export function OneDaySection({
  today,
  params,
  rows,
  go,
}: {
  today: string;
  params: PageParams;
  rows: StaffMinistryRow[];
  go: GoTo;
}) {
  const [everyone, setEveryone] = useState(false);
  const reported = rows.filter((row) => row.totals !== null);
  const dayActivities = reported.flatMap((row) => row.activities);
  return (
    <section className="grid gap-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <SectionHeading>
          One day: {dateKeyLabel(params.date)}
          {params.date === today ? " (today)" : ""}
        </SectionHeading>
        <DayNavigation today={today} params={params} go={go} />
      </div>

      <Tiles
        leading={[
          { label: "Reported", value: reported.length, sub: `of ${rows.length}` },
          { label: "Activities", value: dayActivities.length },
        ]}
        totals={sumMinistryNumbers(dayActivities)}
      />
      <p className="text-xs text-zinc-500">By kind: {kindSummary(countKinds(dayActivities))}</p>

      <label className="flex items-center gap-1.5 text-xs text-zinc-600">
        <input
          type="checkbox"
          checked={everyone}
          onChange={(event) => setEveryone(event.target.checked)}
          className="size-3.5 accent-[var(--color-brand-blue)]"
        />
        Show members who logged nothing
      </label>
      <DayMembersTable rows={rows} visible={everyone ? rows : reported} params={params} />
    </section>
  );
}
