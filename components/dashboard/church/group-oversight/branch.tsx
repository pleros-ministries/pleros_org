"use client";

import Link from "next/link";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { groupQuestionsHref, longDay, type OwnWaitingQuestions } from "@/lib/community/oversight-updates";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";

import { PersonRow } from "./group-list";
import { OVERSIGHT_REPORTS_PATH, plural } from "./model";
import { EmptyPanel, GroupIcon, RowChevron } from "./parts";

/** Everyone in view placed in one branch, the ones who haven't reported first. */
export function GroupOversightBranch({ data, branchId }: { data: GroupOversightData; branchId: number }) {
  const branch = data.branches.find(item => item.id === branchId)!;
  const people = data.people.filter(person => person.branchId === branchId)
    .sort((a, b) => Number(a.reportedToday) - Number(b.reportedToday) || b.silentDays - a.silentDays || a.name.localeCompare(b.name));
  return <div className={styles.page}>
    <div className={styles.heading}>
      <div><h1>{branch.name} branch</h1><p className={styles.sub}>{[branch.pastors.join(", ") || "No branch pastor", plural(branch.people, "person"), `${branch.learners} in SOGP`].join(" · ")}</p></div>
    </div>
    {people.length
      ? <div className={styles.panel}><ul className={styles.list}>{people.map(person => <PersonRow key={person.userId} person={person} mode="reports" day={data.day} tab={OVERSIGHT_REPORTS_PATH} />)}</ul></div>
      : <EmptyPanel>No one in this branch is in a group yet.</EmptyPanel>}
  </div>;
}

/** The viewer's own unanswered questions, by group, each opening where they answer them. Other leaders' never show (user, 26 December 2026). */
export function GroupQuestionsWaiting({ own }: { own: OwnWaitingQuestions[] }) {
  return <div className={styles.page}>
    <div className={styles.heading}><div><h1>Questions waiting</h1><p className={styles.sub}>Asked after a teaching, for you to answer</p></div></div>
    {own.length ? <div className={styles.panel}><ul className={styles.list}>
      {own.map((row, index) => <li key={row.groupId}><Link href={groupQuestionsHref(row.groupId)} className={styles.row}>
        <GroupIcon index={index} />
        <span className={styles.rowCopy}><span className={styles.rowTitle}>{plural(row.waiting, "question")} from {row.groupName}</span><span className={styles.rowMeta}>{row.waiting === 1 ? "Asked" : "Oldest asked"} {longDay(row.oldestAt)}</span></span>
        <RowChevron />
      </Link></li>)}
    </ul></div> : <EmptyPanel>No questions are waiting for you.</EmptyPanel>}
  </div>;
}
