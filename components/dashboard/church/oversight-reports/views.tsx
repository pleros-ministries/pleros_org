import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import groupStyles from "@/components/community/discipleship/discipleship-group.module.css";
import { CrumbLabel } from "@/components/dashboard/shell/breadcrumbs";
import type { OversightReportsView } from "@/lib/db/queries/oversight-reports";

import { OversightHeader } from "../oversight-nav";
import { OTHER_GROUPS_TITLE, OTHER_REPORTS_PATH } from "../group-oversight/model";
import { GroupRows, REPORTS_PATH, ReportDays, groupPath, withDay } from "./parts";
import { MeetingsHeld } from "./meetings-held";
import { ReportPeople } from "./report-people";
import styles from "./oversight-reports.module.css";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/**
 * Oversight opens on Reports (Pastor's voice note, 14 December 2026; mockup /preview/dashboard-v3/oversight-reports):
 * the week as rings, then only the groups you lead, each one tap into its page. The counts strip and the
 * days-missed line went (user, 16 December 2026): the rings and each group's chip already say it.
 */
export function ReportsHome({ view }: { view: OversightReportsView }) {
  const { day, today } = view;
  return <div className={groupStyles.page}>
    <OversightHeader sub={view.sub} updates={view.updates} />
    <ReportDays days={view.days} day={day} today={today} path={REPORTS_PATH} />
    <div className={groupStyles.sectionTitle}><h2>Groups you lead</h2></div>
    {view.groups.length ? <GroupRows groups={view.groups} day={day} today={today} />
      : <p className={`${styles.panel} px-4 py-3.5 text-[13px] leading-5 text-(--color-text-muted)`}>No groups yet. Start one from Structure.</p>}
    {view.others && view.role === "branch_pastor" ? <ul className={styles.panel}><li><Link href={withDay(OTHER_REPORTS_PATH, day, today)} className={styles.row}>
      <span className={styles.words}><b>{OTHER_GROUPS_TITLE}</b><small>{people(view.others)}</small></span>
      <ChevronRightIcon className={styles.go} aria-hidden="true" />
    </Link></li></ul> : null}
    {view.meetings ? <MeetingsHeld meetings={view.meetings} day={day} today={today} week={view.days.map(item => item.key)} /> : null}
  </div>;
}


/** One group: everyone in it with the day's report, filtered and searchable; then the groups its members lead. */
export function GroupReportsView({ view }: { view: OversightReportsView }) {
  const { day, today, group } = view;
  if (!group) return null;
  return <div className={groupStyles.page}>
    <CrumbLabel href={groupPath(group.id)} label={group.name} />
    <div className={groupStyles.heading}><div><h1>{group.name}</h1><p className={groupStyles.sub}>{group.yours ? "You lead this group" : group.leader ? `Led by ${group.leader}` : "Group"} · {people(view.people.length).replace(/people|person/, view.people.length === 1 ? "member" : "members")}</p></div></div>
    <ReportDays days={view.days} day={day} today={today} path={groupPath(group.id)} />
    <ReportPeople key={day} people={view.people} day={day} today={today} filterable empty="No one in this group yet." />
    {view.groups.length ? <>
      <div className={groupStyles.sectionTitle}><h2>Groups your members lead</h2></div>
      <GroupRows groups={view.groups} day={day} today={today} />
    </> : null}
  </div>;
}
