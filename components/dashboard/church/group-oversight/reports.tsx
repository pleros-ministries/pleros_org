"use client";

import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import { CrumbLabel } from "@/components/dashboard/shell/breadcrumbs";
import type { GroupOversightData, GroupOversightPerson } from "@/lib/db/queries/group-oversight";

import { GroupList } from "./group-list";
import { OTHER_REPORTS_PATH, OVERSIGHT_REPORTS_PATH, acrossTitle, dayChip, first, groupsOf, missingFirst, otherGroupsTitle, plural, reportHref, reported, withUnder } from "./model";
import { AcrossPanel, EmptyPanel, Header, ReportLine, SectionTitle, Trail } from "./parts";

function DayChips({ path, days, today, data }: { path: string; days: string[]; today: string; data: GroupOversightData }) {
  return <div className="flex gap-1.5 overflow-x-auto pb-0.5" aria-label="Report day">
    {days.map((day, index) => <Link key={day} href={withUnder(path, data.under?.userId, day === today ? "" : `day=${day}`)} scroll={false}
      aria-current={day === data.day ? "date" : undefined} className={`${styles.btn} ${styles.mini} shrink-0 no-underline`} data-primary={day === data.day ? "" : undefined}>{dayChip(day, index)}</Link>)}
  </div>;
}

function ReportStrip({ members, missing, groups, who }: { members: number; missing: number; groups: number; who: string | null }) {
  return <div className={styles.strip}>
    <div><span>Reported</span><strong>{members - missing}/{members}</strong></div>
    <div><span>Need a report</span><strong style={{ color: missing ? "#92400e" : undefined }}>{missing}</strong></div>
    <div><span>{who ? "Groups" : "Your groups"}</span><strong>{groups}</strong></div>
  </div>;
}

function MemberReport({ person, day, dayQuery }: { person: GroupOversightPerson; day: string; dayQuery: string }) {
  return <li><div className={styles.row}>
    <Initials name={person.name} />
    <Link href={reportHref(person.userId, day)} className={`${styles.rowCopy} gap-1 text-inherit no-underline`}>
      <span className={styles.rowTitle}>{person.name}</span>
      <ReportLine person={person} />
    </Link>
    {person.leadsMembers
      ? <Link href={withUnder(OVERSIGHT_REPORTS_PATH, person.userId, dayQuery)} className={`${styles.btn} ${styles.mini}`} aria-label={`Open ${person.name}’s groups`}>Their groups<ChevronRightIcon className="-mr-1 size-3.5" strokeWidth={2.2} aria-hidden="true" /></Link>
      : null}
  </div></li>;
}

function MemberReports({ members, day, dayQuery, who }: { members: GroupOversightPerson[]; day: string; dayQuery: string; who: string | null }) {
  if (!members.length) return <EmptyPanel>No one in {who ? `${who}’s` : "your"} groups yet. Invite people from {who ? "their" : "your"} group’s page.</EmptyPanel>;
  return <div className={styles.panel}><ul className={styles.list}>
    {members.map(person => <MemberReport key={person.userId} person={person} day={day} dayQuery={dayQuery} />)}
  </ul></div>;
}

/**
 * Reports (Pastor, 21 October; option A of two mockups): no groups to open.
 * The members of your groups in one list with the day's report, the ones
 * still to report first; leaders carry "Their groups".
 * Every other group is one panel opening its own page.
 */
export function OversightReports({ data, updates, days, today }: { data: GroupOversightData; updates: number; days: string[]; today: string }) {
  const { own, other } = groupsOf(data);
  const who = data.under ? first(data.under.name) : null;
  const members = data.people.filter(person => person.depth === 1).sort(missingFirst);
  const missing = members.filter(person => !reported(person)).length;
  const otherPeople = other.flatMap(group => group.members);
  const dayQuery = data.day === today ? "" : `day=${data.day}`;
  return <div className={styles.page}>
    <Header data={data} updates={updates} />
    <Trail data={data} tab={OVERSIGHT_REPORTS_PATH} extra={dayQuery} />
    <DayChips path={OVERSIGHT_REPORTS_PATH} days={days} today={today} data={data} />
    <ReportStrip members={members.length} missing={missing} groups={own.length} who={who} />
    <SectionTitle title={who ? `${who}’s members` : "Your members"} meta={plural(members.length, "person")} />
    <MemberReports members={members} day={data.day} dayQuery={dayQuery} who={who} />
    {!who && other.length
      ? <AcrossPanel heading={acrossTitle(data)} title={otherGroupsTitle(data)} href={`${OTHER_REPORTS_PATH}${dayQuery ? `?${dayQuery}` : ""}`} groups={other.length} people={otherPeople.length} rateOf={otherPeople} />
      : null}
  </div>;
}

/** The day's reports for every other group: its own page, so Reports stays short. Groups open to their members' reports. */
export function OversightOtherReports({ data, days, today }: { data: GroupOversightData; days: string[]; today: string }) {
  const { other } = groupsOf(data);
  const people = other.flatMap(group => group.members);
  return <div className={styles.page}>
    <CrumbLabel href={OTHER_REPORTS_PATH} label={otherGroupsTitle(data)} />
    <div className={styles.heading}><div><h1>{otherGroupsTitle(data)}</h1><p className={styles.sub}>{people.filter(reported).length} of {plural(people.length, "person")} reported · by leader</p></div></div>
    <DayChips path={OTHER_REPORTS_PATH} days={days} today={today} data={data} />
    {other.length ? <GroupList key={data.day} groups={other} mode="reports" day={data.day} tab={OVERSIGHT_REPORTS_PATH} />
      : <EmptyPanel>No other groups yet. Groups appear here once their leaders invite people.</EmptyPanel>}
  </div>;
}
