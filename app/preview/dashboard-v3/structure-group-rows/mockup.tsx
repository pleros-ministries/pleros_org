"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import { AcrossPanel, BackLink, DropRow, EmptyPanel, GroupIcon, Header, MemberReportRow, Rate, SectionTitle } from "@/components/dashboard/church/group-oversight/parts";
import { OTHER_GROUPS_PATH, acrossTitle, byLeader, groupsOf, otherGroupsTitle, plural, reported, type ViewGroup } from "@/components/dashboard/church/group-oversight/model";
import { INDENT, LINE_TOP, WRAP } from "@/components/dashboard/church/group-oversight/row-styles";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";

import mock from "./mockup.module.css";

/** In the preview a group's name opens a stand-in page here, not the real one. */
const openHref = (group: ViewGroup) => `?view=proposed&open=${group.id}`;

/**
 * A group row with two targets (Pastor, 15 December 2026): the name opens the
 * group's page; the chevron on the right folds its members open in place.
 */
function SplitGroupRow({ group, index, indent = false }: { group: ViewGroup; index: number; indent?: boolean }) {
  const [open, setOpen] = useState(false);
  const foldId = `fold-${group.id}`;
  return <li className={mock.item}>
    <div className={mock.split} style={indent ? INDENT : undefined}>
      <Link href={openHref(group)} scroll={false} className={mock.open}>
        <GroupIcon index={index} />
        <span className={`${styles.rowCopy} gap-0.5`}>
          <span className={mock.name} style={WRAP}>{group.name}</span>
          <span className={styles.rowMeta} style={WRAP}>{group.leaderName && !indent ? `Led by ${group.leaderName} · ` : ""}{plural(group.members.length, "member")}</span>
        </span>
        <Rate members={group.members} />
      </Link>
      <button type="button" className={mock.fold} aria-expanded={open} aria-controls={foldId} aria-label={open ? `Hide ${group.name}’s members` : `Show ${group.name}’s members`} onClick={() => setOpen(value => !value)}>
        <i><ChevronDownIcon strokeWidth={2.2} aria-hidden="true" /></i>
      </button>
    </div>
    <div id={foldId} className={mock.drawer} data-open={open || undefined}>
      <div>
        <div style={LINE_TOP}>
          {group.members.length ? <ul className={styles.list}>
            {group.members.map(person => <MemberReportRow key={person.userId} person={person} groupId={group.id} indent />)}
          </ul> : <p className={styles.empty}>No one in this group yet.</p>}
        </div>
      </div>
    </div>
  </li>;
}

/** Someone you lead who leads groups: their name still folds open to their groups, each a split row. */
function LeaderRow({ groups, offset }: { groups: ViewGroup[]; offset: number }) {
  const [open, setOpen] = useState(false);
  const name = groups[0]!.leaderName ?? "Member";
  const members = groups.flatMap(group => group.members);
  return <li>
    <DropRow open={open} onToggle={() => setOpen(value => !value)} members={members}>
      <Initials name={name} />
      <span className={`${styles.rowCopy} gap-0.5`}>
        <span className={styles.rowTitle} style={WRAP}>{name}</span>
        <span className={styles.rowMeta} style={WRAP}>Leads {plural(groups.length, "group")} · {plural(members.length, "member")}</span>
      </span>
    </DropRow>
    {open ? <ul className={styles.list} style={LINE_TOP}>
      {groups.map((group, index) => <SplitGroupRow key={group.id} group={group} index={offset + index} indent />)}
    </ul> : null}
  </li>;
}

export function StructureSplitRows({ data }: { data: GroupOversightData }) {
  const { own, under, other } = groupsOf(data);
  const leaders = new Set(under.map(group => group.leaderId)).size;
  const otherPeople = other.reduce((n, group) => n + group.members.length, 0);
  return <div className={styles.page}>
    <Header data={data} updates={3} />
    {own.length ? <>
      <SectionTitle title="Groups you lead" meta={plural(own.length, "group")} />
      <div className={styles.panel}><ul className={styles.list}>
        {own.map((group, index) => <SplitGroupRow key={group.id} group={group} index={index} />)}
      </ul></div>
    </> : null}
    {under.length ? <>
      <SectionTitle title="Groups your members lead" meta={`${plural(leaders, "leader")} · ${plural(under.length, "group")}`} />
      <div className={styles.panel}><ul className={styles.list}>
        {byLeader(under).map((led, index) => <LeaderRow key={led[0]!.leaderId ?? led[0]!.id} groups={led} offset={own.length + index} />)}
      </ul></div>
    </> : null}
    {other.length ? <AcrossPanel heading={acrossTitle(data)} title={otherGroupsTitle(data)} href={OTHER_GROUPS_PATH} groups={other.length} people={otherPeople} /> : null}
  </div>;
}

/** Stand-in for the group's page the name opens, so the demo shows where a tap goes. */
export function GroupPageStandIn({ data, groupId }: { data: GroupOversightData; groupId: number }) {
  const { own, under } = groupsOf(data);
  const group = [...own, ...under].find(item => item.id === groupId);
  if (!group) return <EmptyPanel>That group isn’t in the sample.</EmptyPanel>;
  const done = group.members.filter(reported).length;
  return <div className={styles.page}>
    <BackLink href="?view=proposed">Back to Structure</BackLink>
    <div className={styles.heading}><div>
      <h1>{group.name}</h1>
      <p className={styles.sub}>{group.leaderName ? `Led by ${group.leaderName} · ` : ""}{plural(group.members.length, "member")} · {done} of {group.members.length} reported</p>
    </div></div>
    <p className={`${styles.panel} ${styles.empty}`}>The group’s own page opens here: its members, reports and settings.</p>
  </div>;
}
