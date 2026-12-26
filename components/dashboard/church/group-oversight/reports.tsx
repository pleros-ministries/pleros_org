"use client";

import Link from "next/link";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { CrumbLabel } from "@/components/dashboard/shell/breadcrumbs";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";

import { GroupList } from "./group-list";
import { OTHER_GROUPS_TITLE, OTHER_REPORTS_PATH, OVERSIGHT_REPORTS_PATH, dayChip, groupsOf, plural, reported, withUnder } from "./model";
import { EmptyPanel } from "./parts";

function DayChips({ path, days, today, data }: { path: string; days: string[]; today: string; data: GroupOversightData }) {
  return <div className="flex gap-1.5 overflow-x-auto pb-0.5" aria-label="Report day">
    {days.map((day, index) => <Link key={day} href={withUnder(path, data.under?.userId, day === today ? "" : `day=${day}`)} scroll={false}
      aria-current={day === data.day ? "date" : undefined} className={`${styles.btn} ${styles.mini} shrink-0 no-underline`} data-primary={day === data.day ? "" : undefined}>{dayChip(day, index)}</Link>)}
  </div>;
}

/** The day's reports for the other groups in a branch pastor's branches: its own page, so Reports stays short. Groups open to their members' reports. */
export function OversightOtherReports({ data, days, today }: { data: GroupOversightData; days: string[]; today: string }) {
  const { other } = groupsOf(data);
  const people = other.flatMap(group => group.members);
  return <div className={styles.page}>
    <CrumbLabel href={OTHER_REPORTS_PATH} label={OTHER_GROUPS_TITLE} />
    <div className={styles.heading}><div><h1>{OTHER_GROUPS_TITLE}</h1><p className={styles.sub}>{people.filter(reported).length} of {plural(people.length, "person")} reported · by leader</p></div></div>
    <DayChips path={OTHER_REPORTS_PATH} days={days} today={today} data={data} />
    {other.length ? <GroupList key={data.day} groups={other} mode="reports" day={data.day} tab={OVERSIGHT_REPORTS_PATH} />
      : <EmptyPanel>No other groups yet. Groups appear here once their leaders invite people.</EmptyPanel>}
  </div>;
}
