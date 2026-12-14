"use client";

import Link from "next/link";
import { useState } from "react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import { Initials } from "@/components/community/discipleship/shared";
import { CrumbLabel } from "@/components/dashboard/shell/breadcrumbs";
import type { GroupOversightData } from "@/lib/db/queries/group-oversight";

import { GroupList } from "./group-list";
import { OTHER_GROUPS_PATH, OVERSIGHT_PATH, acrossTitle, byLeader, first, groupHref, groupsOf, otherGroupsTitle, plural, reported, withUnder, type ViewGroup } from "./model";
import { AcrossPanel, BackLink, DropRow, EmptyPanel, GroupIcon, Header, MemberReportRow, QuietLink, Rate, RowChevron, SectionTitle, Trail } from "./parts";
import { INDENT, LINE_TOP, WRAP } from "./row-styles";

/**
 * A group your members lead opens in place, a drop-down of its members and
 * their day (Pastor, 22 October), never straight to a page. Only "Groups its
 * members lead" goes a level deeper.
 */
function MemberLedGroup({ group, index, pageHref }: { group: ViewGroup; index: number; /** Your own group: its page, where you run it. */ pageHref?: string }) {
  const [open, setOpen] = useState(false);
  // Whether any member leads a group of their own; the group's own view lists them.
  const below = group.members.some(person => person.leadsMembers > 0);
  return <li>
    <DropRow open={open} onToggle={() => setOpen(value => !value)} members={group.members}>
      <GroupIcon index={index} />
      <span className={`${styles.rowCopy} gap-0.5`}>
        <span className={styles.rowTitle} style={WRAP}>{group.name}</span>
        <span className={styles.rowMeta} style={WRAP}>{group.leaderName ? `Led by ${group.leaderName} · ` : ""}{plural(group.members.length, "member")}</span>
      </span>
    </DropRow>
    {open ? <div style={LINE_TOP}>
      {group.members.length ? <ul className={styles.list}>
        {group.members.map(person => <MemberReportRow key={person.userId} person={person} groupId={group.id} indent />)}
      </ul> : <p className={styles.empty}>No one in this group yet.</p>}
      {below || pageHref ? <span className="flex flex-wrap gap-x-4 gap-y-1 px-4 pb-3" style={INDENT}>
        {pageHref ? <QuietLink href={pageHref}>Open the group page</QuietLink> : null}
        {below ? <QuietLink href={groupHref(group)}>Groups its members lead</QuietLink> : null}
      </span> : null}
    </div> : null}
  </li>;
}

/**
 * The people you lead who lead groups (user, 24 October): their names first;
 * a name drops down to the groups they lead, and a group opens to its members.
 */
function LeadersOfGroups({ groups, offset = 0 }: { groups: ViewGroup[]; offset?: number }) {
  return <div className={styles.panel}><ul className={styles.list}>
    {byLeader(groups).map((led, index) => <LeaderRow key={led[0]!.leaderId ?? led[0]!.id} groups={led} offset={offset + index} />)}
  </ul></div>;
}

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
      {groups.map((group, index) => <li key={group.id}><Link href={groupHref(group)} prefetch={false} className={styles.row} style={INDENT}>
        <GroupIcon index={offset + index} />
        <span className={`${styles.rowCopy} gap-0.5`}><span className={styles.rowTitle} style={WRAP}>{group.name}</span><span className={styles.rowMeta}>{plural(group.members.length, "member")}</span></span>
        <Rate members={group.members} />
        <RowChevron />
      </Link></li>)}
    </ul> : null}
  </li>;
}

function OwnGroups({ own, who }: { own: ViewGroup[]; who: string | null }) {
  if (!own.length) return null;
  return <>
    <SectionTitle title={who ? `Groups ${who} leads` : "Groups you lead"} meta={plural(own.length, "group")} />
    <div className={styles.panel}><ul className={styles.list}>
      {/* Every group drops down to its members (user, 23 October); your own also link to their page. */}
      {own.map((group, index) => <MemberLedGroup key={group.id} group={group} index={index} pageHref={who ? undefined : `/dashboard/community/discipleship/${group.id}`} />)}
    </ul></div>
  </>;
}

function GroupsMembersLead({ under, offset, who }: { under: ViewGroup[]; offset: number; who: string | null }) {
  if (!under.length) return null;
  const leaders = new Set(under.map(group => group.leaderId)).size;
  return <>
    <SectionTitle title={who ? `Groups ${who}’s members lead` : "Groups your members lead"} meta={`${plural(leaders, "leader")} · ${plural(under.length, "group")}`} />
    <LeadersOfGroups groups={under} offset={offset} />
  </>;
}

/**
 * Structure (Pastor, 21 October; groups, not people, 22 October): "we are not
 * dealing with people, except in reports". The groups you lead, then the
 * groups under you, each named with its leader and opening to its members and
 * the groups under it, one level at a time. Every other group is one panel
 * opening its own page. People's reports stay on Reports.
 */
export function OversightStructure({ data, updates, groupId = null }: { data: GroupOversightData; updates: number; groupId?: number | null }) {
  const { own, under, other } = groupsOf(data);
  const who = data.under ? first(data.under.name) : null;
  const opened = groupId != null ? own.find(group => group.id === groupId) ?? null : null;
  if (opened) return <OversightGroup data={data} group={opened} under={under} />;
  const otherPeople = other.reduce((n, group) => n + group.members.length, 0);
  const nothing = !own.length && !under.length && !other.length;
  return <div className={styles.page}>
    <Header data={data} updates={updates} />
    <Trail data={data} tab={OVERSIGHT_PATH} />
    <OwnGroups own={own} who={who} />
    <GroupsMembersLead under={under} offset={own.length} who={who} />
    {!who && other.length ? <AcrossPanel heading={acrossTitle(data)} title={otherGroupsTitle(data)} href={OTHER_GROUPS_PATH} groups={other.length} people={otherPeople} /> : null}
    {nothing ? <EmptyPanel>No groups yet.</EmptyPanel> : null}
    {!who && data.role === "pastor" ? <Link href={`${OVERSIGHT_PATH}/branches`} className={`${styles.quiet} -mt-1 ml-0.5`}>Branch setup</Link> : null}
  </div>;
}

/** One group under you, opened from Structure: its members with the day's report, then the groups under it. */
function OversightGroup({ data, group, under }: { data: GroupOversightData; group: ViewGroup; under: ViewGroup[] }) {
  const memberIds = new Set(group.members.map(person => person.userId));
  const below = under.filter(item => item.leaderId && memberIds.has(item.leaderId));
  const done = group.members.filter(reported).length;
  const back = data.under?.backTo;
  return <div className={styles.page}>
    <BackLink href={withUnder(OVERSIGHT_PATH, back?.userId)}>{back ? `Back to ${first(back.name)}’s groups` : "Back to Structure"}</BackLink>
    <div className={styles.heading}><div>
      <h1>{group.name}</h1>
      <p className={styles.sub}>{data.under ? `Led by ${data.under.name} · ` : ""}{plural(group.members.length, "member")}{group.members.length ? ` · ${done} of ${group.members.length} reported` : ""}</p>
    </div></div>
    <SectionTitle title="Members" />
    {group.members.length ? <div className={styles.panel}><ul className={styles.list}>
      {group.members.map(person => <MemberReportRow key={person.userId} person={person} groupId={group.id} />)}
    </ul></div> : <EmptyPanel>No one in this group yet.</EmptyPanel>}
    {below.length ? <>
      <SectionTitle title="Groups its members lead" meta={plural(below.length, "group")} />
      <LeadersOfGroups groups={below} offset={1} />
    </> : null}
  </div>;
}

/** Every other group (Pastor) or the other groups in your branches: its own page, so Structure stays short. */
export function OversightOtherGroups({ data }: { data: GroupOversightData }) {
  const { other } = groupsOf(data);
  const people = other.reduce((n, group) => n + group.members.length, 0);
  return <div className={styles.page}>
    <CrumbLabel href={OTHER_GROUPS_PATH} label={otherGroupsTitle(data)} />
    <div className={styles.heading}><div><h1>{otherGroupsTitle(data)}</h1><p className={styles.sub}>{plural(other.length, "group")} · {plural(people, "person")} · by leader</p></div></div>
    {other.length ? <GroupList groups={other} mode="structure" day={data.day} tab={OVERSIGHT_PATH} />
      : <EmptyPanel>No other groups yet. Groups appear here once their leaders invite people.</EmptyPanel>}
  </div>;
}
