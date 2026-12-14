"use client";

import { LockIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import { MessageButton } from "@/components/community/messages/message-button";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";

import { PersonRow } from "./group-list";
import { OVERSIGHT_REPORTS_PATH, plural } from "./model";
import { EmptyPanel } from "./parts";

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

/** Leaders in view with questions unanswered past the wait, by name and count only. */
export function GroupQuestionsWaiting({ data }: { data: GroupOversightData }) {
  return <div className={styles.page}>
    <div className={styles.heading}><div><h1>Questions waiting</h1><p className={styles.sub}>Unanswered for more than 3 days</p></div></div>
    {data.waiting.length ? <div className={styles.panel}><ul className={styles.list}>
      {data.waiting.map(row => <li key={row.userId} className={styles.row}>
        <Initials name={row.name} />
        <span className={styles.rowCopy}><span className={styles.rowTitle}>{row.name}</span><span className={styles.rowMeta}>{plural(row.waiting, "question")} · oldest {row.oldestDays} days</span></span>
        {row.messageUserId ? <MessageButton userId={row.messageUserId} /> : null}
      </li>)}
    </ul></div> : <EmptyPanel>Every question has been answered within 3 days.</EmptyPanel>}
    <p className={styles.note}><LockIcon className="mr-1 inline size-3 -translate-y-px" strokeWidth={2.2} aria-hidden />You see how long questions wait, never the questions.</p>
  </div>;
}
