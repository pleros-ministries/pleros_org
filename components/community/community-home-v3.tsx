import Link from "next/link";
import { DashboardIcon } from "@/components/dashboard/v3/primitives";
import type { CatchUpItem } from "@/lib/community/catch-up";
import { CatchUpList } from "./catch-up-list";
import { FinishJoiningRow } from "@/components/sogp/finish-joining-row";
import type { PendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import type { CommunityHomeData } from "@/lib/db/queries/community-home";
import styles from "./community-home-v3.module.css";
import { GroupCard } from "./community-home-cards";
import { LedGroupCards } from "./community-home-parts";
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
      <div className={styles.blockHeading}><h2 id="community-your-group">Groups you’re in</h2><Link href="/dashboard/community/groups">See all</Link></div>
      <div className={styles.groupGrid}>
        {/* Every group you're in (multi-group membership, 29 October). */}
        {data.joinedGroups.map(group => <GroupCard key={`joined-${group.groupId}`} href={`/dashboard/community/discipleship/${group.groupId}`} prefetch={false} art="discipleship" tag="Your group" title={group.groupName} meta={`Led by ${group.leaderFirstName}`} />)}
        {data.locationGroup ? <GroupCard href={`/dashboard/community/unit/${data.locationGroup.id}`} art="location" title={data.locationGroup.name} meta="Your location group" /> : null}
      </div>
    </section> : null}
    <section className={styles.block} aria-labelledby="community-led-groups">
      <div className={styles.blockHeading}><h2 id="community-led-groups">Groups you lead</h2>{data.joinedGroups.length || data.locationGroup ? null : <Link href="/dashboard/community/groups">See all</Link>}</div>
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

const NO_CATCH_UP: CatchUpItem[] = [];

export function CommunityHomeV3({ data, people = null, catchUp = NO_CATCH_UP, firstName = null, groupInvite = null }: { data: CommunityHomeData; people?: PeopleToBringIn | null; catchUp?: CatchUpItem[]; firstName?: string | null; groupInvite?: PendingGroupInvite | null }) {
  const firstInvitation = data.invitations[0];
  return <div className={styles.home} data-community-home-v3>
    {/* What to catch up on, numbered, reports first (Pastor, 6 December 2026). */}
    <CatchUpList items={catchUp} firstName={firstName} />


    {groupInvite ? <FinishJoiningRow invite={groupInvite} className="mt-3" /> : null}

    {/* With Invitations off the counts, a waiting invitation shows here only when there is one. */}
    {firstInvitation ? <Link href={`/dashboard/sogp/invitations/${firstInvitation.id}`} prefetch={false} className={`${styles.oversightRow} mt-3`}>
      <span className={styles.oversightIcon} data-tone="blue"><DashboardIcon name="mail" size={16} strokeWidth={2} /></span>
      <span className={styles.copy}><span className={styles.oversightTitle}>{data.invitations.length === 1 ? "You’re invited to a group" : `${data.invitations.length} group invitations`}</span><span className={styles.meta}>Open to accept or decline</span></span>
      <DashboardIcon name="right" size={16} />
    </Link> : null}

    <OversightGroups data={data} />

    {people ? <PeopleToBringInPanel people={people} id="community-people" /> : null}

  </div>;
}
