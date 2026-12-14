import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import groupStyles from "@/components/community/discipleship/discipleship-group.module.css";
import { CrumbLabel } from "@/components/dashboard/shell/breadcrumbs";
import { MISSED_FROM } from "@/lib/community/oversight-reports";
import type { OversightReportsView } from "@/lib/db/queries/oversight-reports";

import { OversightHeader } from "../oversight-nav";
import { OTHER_REPORTS_PATH } from "../group-oversight/model";
import { GroupRows, NOT_YET_PATH, REPORTS_PATH, ReportDays, dayWords, groupPath, withDay } from "./parts";
import { ReportPeople } from "./report-people";
import styles from "./oversight-reports.module.css";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/**
 * Oversight opens on Reports (Pastor's voice note, 14 December 2026; mockup /preview/dashboard-v3/oversight-reports):
 * the week as rings, the day's counts (Not yet opens everyone still to report), who has missed days, then only the
 * groups you lead, each one tap into its page.
 */
export function ReportsHome({ view }: { view: OversightReportsView }) {
  const { day, today } = view;
  const reported = view.people.filter(person => person.reported).length;
  const notYet = view.people.length - reported;
  const slipping = view.people.filter(person => !person.reported && person.missed >= MISSED_FROM).length;
  return <div className={groupStyles.page}>
    <OversightHeader sub={view.sub} updates={view.updates} />
    <ReportDays days={view.days} day={day} today={today} path={REPORTS_PATH} />
    <div className={styles.strip} aria-label={`${dayWords(day, today)}: ${reported} reported, ${notYet} not yet, ${people(view.people.length)}`}>
      <div><b>{reported}</b><span>Reported</span></div>
      {notYet ? <Link href={withDay(NOT_YET_PATH, day, today)}><b>{notYet}</b><span>Not yet ›</span></Link> : <div><b>0</b><span>Not yet</span></div>}
      <div><b>{view.people.length}</b><span>People</span></div>
    </div>
    {slipping ? <Link href={withDay(NOT_YET_PATH, day, today, "missed=1")} className={styles.callout}>
      <span className={styles.chip}><i aria-hidden="true" />{people(slipping)}</span><span>no report for {MISSED_FROM} days or more</span><ChevronRightIcon aria-hidden="true" />
    </Link> : null}
    <div className={groupStyles.sectionTitle}><h2>Groups you lead</h2></div>
    {view.groups.length ? <GroupRows groups={view.groups} day={day} today={today} />
      : <p className={`${styles.panel} px-4 py-3.5 text-[13px] leading-5 text-(--color-text-muted)`}>No groups yet. Start one from Structure.</p>}
    {view.others && view.role !== "leader" ? <ul className={styles.panel}><li><Link href={withDay(OTHER_REPORTS_PATH, day, today)} className={styles.row}>
      <span className={styles.words}><b>{view.role === "pastor" ? "Every other group" : "Other groups in your branches"}</b><small>{people(view.others)}</small></span>
      <ChevronRightIcon className={styles.go} aria-hidden="true" />
    </Link></li></ul> : null}
  </div>;
}

/** Everyone still to report across your groups (the "Not yet" count), or only those who've missed days. */
export function NotYetView({ view, missed }: { view: OversightReportsView; missed: boolean }) {
  const { day, today } = view;
  const list = view.people.filter(person => !person.reported && (!missed || person.missed >= MISSED_FROM));
  const title = missed ? `No report for ${MISSED_FROM} days or more` : "Not yet reported";
  const path = withDay(NOT_YET_PATH, day, today, missed ? "missed=1" : "");
  return <div className={groupStyles.page}>
    <CrumbLabel href={NOT_YET_PATH} label={title} />
    <div className={groupStyles.heading}><div><h1>{title}</h1><p className={groupStyles.sub}>{dayWords(day, today)} · {list.length} of {people(view.people.length)}</p></div></div>
    <ReportPeople key={path} people={list} day={day} today={today} showGroup showStatus={false} empty={missed ? "No one has missed that many days." : "Everyone has reported."} />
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
