"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRightIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import type { GroupOversightPerson } from "@/lib/db/queries/group-oversight";

import { first, plural, reportHref, reported, withUnder, type ViewGroup } from "./model";
import { Dot, DropRow, GroupIcon, ReportLine } from "./parts";
import { INDENT, LINE_TOP } from "./row-styles";

type Mode = "structure" | "reports";
type ListProps = { mode: Mode; day: string; tab: string };

/** What sits at the end of a person's row: "Their groups" for a leader, otherwise whether they've reported (Structure only). */
function PersonEnd({ person, mode, day, tab }: { person: GroupOversightPerson } & ListProps) {
  if (person.leadsMembers) {
    return <Link href={withUnder(tab, person.userId, mode === "reports" ? `day=${day}` : "")} className={`${styles.quiet} inline-flex shrink-0 items-center gap-0.5 self-center`} aria-label={`Open ${person.name}’s groups`}>Their groups<ChevronRightIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" /></Link>;
  }
  if (mode === "reports") return null;
  const done = reported(person);
  return <span className="self-center"><Dot ok={done} label={done ? "Reported" : "Not yet"} /></span>;
}

export function PersonRow({ person, ...list }: { person: GroupOversightPerson } & ListProps) {
  const { mode, day } = list;
  return <li><div className={`${styles.row} items-start`} style={INDENT}>
    <Initials name={person.name} />
    <Link href={reportHref(person.userId, mode === "reports" ? day : undefined)} className={`${styles.rowCopy} gap-1 text-inherit no-underline`}>
      <span className={styles.rowTitle}>{person.name}</span>
      {mode === "reports" ? <ReportLine person={person} />
        : person.leadsMembers ? <span className={styles.rowMeta}>Leads {plural(person.leadsMembers, "person")}</span> : null}
    </Link>
    <PersonEnd person={person} {...list} />
  </div></li>;
}

function GroupBranch({ group, index, open: startOpen, ...list }: { group: ViewGroup; index: number; open: boolean } & ListProps) {
  const [open, setOpen] = useState(startOpen);
  return <li>
    <DropRow open={open} onToggle={() => setOpen(value => !value)} members={group.members}>
      <GroupIcon index={index} />
      <span className={styles.rowCopy}><span className={styles.rowTitle}>{group.name}</span><span className={styles.rowMeta}>{group.leaderName ? `Led by ${first(group.leaderName)} · ` : ""}{plural(group.members.length, "member")}</span></span>
    </DropRow>
    {open ? group.members.length
      ? <ul className={styles.list} style={LINE_TOP}>
        {group.members.map(person => <PersonRow key={person.userId} person={person} {...list} />)}
      </ul>
      : <p className={`${styles.empty} border-t border-(--color-line)`}>No one in this group yet. Invite people from the group’s page.</p> : null}
  </li>;
}

/** Groups, each dropping down to its members with their day (Reports) or whether they've reported (Structure). */
export function GroupList({ groups, offset = 0, openFirst = false, ...list }: { groups: ViewGroup[]; offset?: number; openFirst?: boolean } & ListProps) {
  return <div className={styles.panel}><ul className={styles.list}>
    {groups.map((group, index) => <GroupBranch key={group.id} group={group} index={index + offset} open={openFirst && index === 0} {...list} />)}
  </ul></div>;
}
