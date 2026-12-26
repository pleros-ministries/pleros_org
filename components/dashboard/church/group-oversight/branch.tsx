"use client";

import Link from "next/link";
import { LockIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import { MessageButton } from "@/components/community/messages/message-button";
import { groupQuestionsHref, longDay, type OwnWaitingQuestions } from "@/lib/community/oversight-updates";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";

import { PersonRow } from "./group-list";
import { OVERSIGHT_REPORTS_PATH, plural } from "./model";
import { EmptyPanel, GroupIcon, RowChevron, SectionTitle } from "./parts";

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

/**
 * Questions waiting for an answer: the viewer's own open where they can answer
 * them; the leaders they oversee show by name and count only. The names are the
 * leaders who owe an answer, never the people who asked (user, 26 December 2026:
 * a leader's name here read as the asker's).
 */
export function GroupQuestionsWaiting({ data, own }: { data: GroupOversightData; own: OwnWaitingQuestions[] }) {
  return <div className={styles.page}>
    <div className={styles.heading}><div><h1>Questions waiting</h1><p className={styles.sub}>Asked after a teaching, not answered yet</p></div></div>
    {own.length ? <>
      <SectionTitle title="For you to answer" />
      <div className={styles.panel}><ul className={styles.list}>
        {own.map((row, index) => <li key={row.groupId}><Link href={groupQuestionsHref(row.groupId)} className={styles.row}>
          <GroupIcon index={index} />
          <span className={styles.rowCopy}><span className={styles.rowTitle}>{plural(row.waiting, "question")} from {row.groupName}</span><span className={styles.rowMeta}>{row.waiting === 1 ? "Asked" : "Oldest asked"} {longDay(row.oldestAt)}</span></span>
          <RowChevron />
        </Link></li>)}
      </ul></div>
    </> : null}
    {data.waiting.length ? <>
      <SectionTitle title="Leaders yet to answer" meta="Over 3 days" />
      <div className={styles.panel}><ul className={styles.list}>
        {data.waiting.map(row => <li key={row.userId} className={styles.row}>
          <Initials name={row.name} />
          <span className={styles.rowCopy}><span className={styles.rowTitle}>{row.name}</span><span className={styles.rowMeta} style={{ whiteSpace: "normal" }}>Has {plural(row.waiting, "question")} to answer · {row.waiting === 1 ? "asked" : "oldest"} {row.oldestDays} days ago</span></span>
          {row.messageUserId ? <MessageButton userId={row.messageUserId} /> : null}
        </li>)}
      </ul></div>
      <p className={styles.note}><LockIcon className="mr-1 inline size-3 -translate-y-px" strokeWidth={2.2} aria-hidden />These are leaders, not the people who asked. Only the leader can open their questions.</p>
    </> : null}
    {!own.length && !data.waiting.length ? <EmptyPanel>No questions are waiting.</EmptyPanel> : null}
  </div>;
}
