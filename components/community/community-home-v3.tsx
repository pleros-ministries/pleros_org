import Link from "next/link";
import { DashboardIcon } from "@/components/dashboard/v3/primitives";
import { ReportsToday, reportsCompleted } from "@/components/dashboard/v3/reports-today";
import type { HomeReport } from "@/lib/dashboard/home";
import type { CommunityHomeData } from "@/lib/db/queries/community-home";
import styles from "./community-home-v3.module.css";
import { GroupCard } from "./community-home-cards";
import { LedGroupCards } from "./community-home-parts";
import type { ReactNode } from "react";
import { PeopleToBringInPanel, type PeopleToBringIn } from "./people/people-to-bring-in";

export { GroupCard, leadColourways, type GroupArt } from "./community-home-cards";


/**
 * Groups as oversight (Pastor, 19 October): the group you're in, whose leader
 * looks after you, then the groups you lead with "+ New group". Location and
 * interest groups stay as they are.
 */
function OversightGroups({ data }: { data: CommunityHomeData }) {
  const newGroupHref = data.ledGroups.length ? "/dashboard/community/groups/new" : "/dashboard/sogp/discipleship";
  return <>
    {data.joinedGroups.length || data.locationGroup ? <section className={styles.block} aria-labelledby="community-your-group">
      <div className={styles.blockHeading}><h2 id="community-your-group">Who looks after you</h2><Link href="/dashboard/community/groups">See all</Link></div>
      <div className={styles.groupGrid}>
        {/* Every group you're in (multi-group membership, 29 October). */}
        {data.joinedGroups.map(group => <GroupCard key={`joined-${group.groupId}`} href={`/dashboard/community/discipleship/${group.groupId}`} prefetch={false} art="discipleship" tag="Your group" title={group.groupName} meta={`Led by ${group.leaderFirstName}`} />)}
        {data.locationGroup ? <GroupCard href={`/dashboard/community/unit/${data.locationGroup.id}`} art="location" title={data.locationGroup.name} meta="Your location group" /> : null}
      </div>
    </section> : null}
    <section className={styles.block} aria-labelledby="community-led-groups">
      <div className={styles.blockHeading}><h2 id="community-led-groups">The groups you look after</h2>{data.joinedGroups.length || data.locationGroup ? null : <Link href="/dashboard/community/groups">See all</Link>}</div>
      <LedGroupCards groups={data.ledGroups} newGroupHref={newGroupHref}
        extra={data.managedLocations.map(unit => <GroupCard key={`unit-${unit.id}`} href={`/dashboard/community/unit/${unit.id}`} art="location" tag="You look after" title={unit.name} meta="Location group" />)} />
    </section>
    {data.memberGroups.length ? <section className={styles.block} aria-labelledby="community-other-groups">
      <div className={styles.blockHeading}><h2 id="community-other-groups">Other groups you’re part of</h2><Link href="/dashboard/community/groups">See all</Link></div>
      <div className={styles.groupGrid}>
        {data.memberGroups.map(group => <GroupCard key={`member-${group.id}`} href={`/dashboard/community/groups/${group.id}`} art={group.privacy === "private" ? "private" : "public"} title={group.name} meta={group.viewerRole === "owner" ? "You own this group" : group.viewerRole === "moderator" ? "You moderate" : "Member"} />)}
      </div>
    </section> : null}
  </>;
}

/** The reports heading follows how far today's report has got (user, 2 December 2026). */
export function reportsHeading(rows: HomeReport[]) {
  const filled = reportsCompleted(rows);
  // One short line under the page's question, never a second title (user, 2 December 2026).
  if (!filled) return "Fill in today’s reports";
  if (filled < rows.length) return "Finish the rest of today’s reports";
  return "Your reports are in for today";
}

export function CommunityHomeV3({ data, people = null, reports = null, firstName = null, groupsToday = null }: { data: CommunityHomeData; people?: PeopleToBringIn | null; reports?: { day: string; rows: HomeReport[] } | null; firstName?: string | null; groupsToday?: ReactNode }) {
  const firstInvitation = data.invitations[0];
  return <div className={styles.home} data-community-home-v3>
    {/* The page opens on a question (Pastor, 2 December 2026). */}
    <header className={styles.heading}>
      <h1>{firstName ? `${firstName}, how` : "How"} is your day in God’s purpose going?</h1>
    </header>


    {/* With Invitations off the counts, a waiting invitation shows here only when there is one. */}
    {firstInvitation ? <Link href={`/dashboard/sogp/invitations/${firstInvitation.id}`} prefetch={false} className={`${styles.oversightRow} mt-3`}>
      <span className={styles.oversightIcon} data-tone="blue"><DashboardIcon name="mail" size={16} strokeWidth={2} /></span>
      <span className={styles.copy}><span className={styles.oversightTitle}>{data.invitations.length === 1 ? "You’re invited to a group" : `${data.invitations.length} group invitations`}</span><span className={styles.meta}>Open to accept or decline</span></span>
      <DashboardIcon name="right" size={16} />
    </Link> : null}

    {/* My reports moved here from You Home (Pastor, 2 December 2026): reports belong with church life. */}
    {reports ? <section className={styles.block} aria-labelledby="community-reports">
      <div className={styles.blockHeading}><h2 id="community-reports">{reportsHeading(reports.rows)}</h2></div>
      <ReportsToday day={reports.day} rows={reports.rows} />
    </section> : null}

    {groupsToday}

    <OversightGroups data={data} />

    {people ? <PeopleToBringInPanel people={people} id="community-people" /> : null}

  </div>;
}
