"use client";

import { useRouter } from "next/navigation";

import type {
  MinistryDayTotals,
  MinistryMemberTotals,
  StaffMinistryRow,
} from "@/lib/db/queries/ministry-activities";
import type { StaffOutreachContact } from "@/lib/db/queries/outreach-contacts";

import { hrefFor, type AdminMinistryMember, type PageParams } from "./admin-ministry-page/helpers";
import { MemberDaysPanel } from "./admin-ministry-page/member-days-panel";
import { OneDaySection } from "./admin-ministry-page/one-day-section";
import { PeopleMetSection } from "./admin-ministry-page/people-met-section";
import { RangeSection } from "./admin-ministry-page/range-section";
import { DayTotalsTable, MemberTotalsTable } from "./admin-ministry-page/totals-tables";
import type { ContactViewer } from "./report/contact-detail";

export type { AdminMinistryMember } from "./admin-ministry-page/helpers";

/**
 * Ministry activities for admins: a date range with sortable totals per
 * member and per day and the people met in it, one day across every member,
 * and one member's own days. Numbers are shown as entered.
 */
export function AdminMinistryPage({
  today,
  dateKey,
  range,
  unitId,
  units,
  rows,
  totalsByDay,
  totalsByMember,
  contacts,
  contactLimitReached,
  member,
  viewer,
}: {
  today: string;
  /** The single day shown in the day table. */
  dateKey: string;
  range: { from: string; to: string };
  unitId: number | null;
  units: Array<{ id: number; name: string }>;
  rows: StaffMinistryRow[];
  totalsByDay: MinistryDayTotals[];
  totalsByMember: MinistryMemberTotals[];
  contacts: StaffOutreachContact[];
  /** True when the range holds more people than were loaded. */
  contactLimitReached: boolean;
  member: AdminMinistryMember | null;
  viewer: ContactViewer;
}) {
  const router = useRouter();
  const params: PageParams = { date: dateKey, ...range, unitId };
  const go = (next: Partial<PageParams>) => router.push(hrefFor({ ...params, ...next }));

  return (
    <div className="grid gap-5">
      <header className="grid gap-1">
        <h1 className="ppc-heading text-lg font-semibold text-zinc-900">
          Ministry reports
        </h1>
        <p className="text-xs text-zinc-500">
          What members log each day, beside what they did on Pleros. The
          numbers are as each person entered them. Reached counts people
          reached online, reached offline and present at meetings.
        </p>
      </header>

      <RangeSection today={today} params={params} units={units} totalsByDay={totalsByDay} go={go} />
      {member ? <MemberDaysPanel member={member} params={params} /> : null}
      <MemberTotalsTable totalsByMember={totalsByMember} params={params} />
      <DayTotalsTable totalsByDay={totalsByDay} params={params} />
      <PeopleMetSection
        contacts={contacts}
        contactLimitReached={contactLimitReached}
        memberName={member?.name ?? null}
        today={today}
        viewer={viewer}
      />
      <OneDaySection today={today} params={params} rows={rows} go={go} />
    </div>
  );
}
