import { useState } from "react";
import Link from "next/link";

import { sumMinistryNumbers, totalReached } from "@/lib/community/ministry-report";
import { dateKeyLabel } from "@/lib/community/time";

import {
  columns,
  hrefFor,
  linkClass,
  rangeActivity,
  type AdminMinistryMember,
  type PageParams,
} from "./helpers";
import {
  CountCells,
  ExpandableActivityRow,
  NumberHeaders,
  SectionHeading,
} from "./table-parts";

type MemberDay = AdminMinistryMember["days"][number];

function MemberDayRow({
  day,
  open,
  onToggle,
}: {
  day: MemberDay;
  open: boolean;
  onToggle: () => void;
}) {
  const totals = day.activities.length > 0 ? sumMinistryNumbers(day.activities) : null;
  return (
    <ExpandableActivityRow
      logged={totals !== null}
      open={open}
      detailId={`member-day-${day.dateKey}`}
      label={`activities on ${dateKeyLabel(day.dateKey)}`}
      onToggle={onToggle}
      colSpan={columns + 5}
      activities={day.activities}
    >
      <td className="whitespace-nowrap px-3 py-2 font-medium">{dateKeyLabel(day.dateKey)}</td>
      <CountCells
        activities={totals ? day.activities.length : "–"}
        reached={totals ? totalReached(totals) : "–"}
        numbers={totals}
      />
      <td className="whitespace-nowrap px-3 py-2 text-zinc-600">
        {rangeActivity(day.activity)}
      </td>
    </ExpandableActivityRow>
  );
}

/** One member's own days across the range, each opening to its activities. */
export function MemberDaysPanel({
  member,
  params,
}: {
  member: AdminMinistryMember;
  params: PageParams;
}) {
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  return (
    <section className="grid gap-2 rounded-sm border border-zinc-200 bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <SectionHeading note={`${member.unitName ? ` · ${member.unitName}` : ""} · day by day`}>
          {member.name}
        </SectionHeading>
        <Link href={hrefFor(params)} scroll={false} className={`${linkClass} text-xs`}>
          Close
        </Link>
      </div>
      <div className="max-h-[28rem] overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-zinc-50 text-zinc-500">
            <tr>
              <th className="px-3 py-2 font-medium">Day</th>
              <th className="px-2 py-2 text-right font-medium">Activities</th>
              <th className="px-2 py-2 text-right font-medium">Reached</th>
              <NumberHeaders />
              <th className="px-3 py-2 font-medium">On Pleros</th>
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {member.days.map((day) => {
              const open = expandedDay === day.dateKey;
              return (
                <MemberDayRow
                  key={day.dateKey}
                  day={day}
                  open={open}
                  onToggle={() => setExpandedDay(open ? null : day.dateKey)}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
