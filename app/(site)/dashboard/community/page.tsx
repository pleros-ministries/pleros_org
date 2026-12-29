import { redirect } from "next/navigation";

import { CommunityHomeV3 } from "@/components/community/community-home-v3";
import { getAppSession } from "@/lib/app-session";
import {
  canAccessCommunity,
  getCommunityContext,
} from "@/lib/community/context";
import { getCommunityHome } from "@/lib/db/queries/community-home";
import { listPrivateMinistryContacts } from "@/lib/db/queries/private-ministry-contacts";
import { reportingV3SchemaReady } from "@/lib/db/queries/reporting-v3-gate";
import { listOwnEnrollees } from "@/lib/db/queries/sogp-follow-up-routes";
import { getTodayReports } from "@/lib/dashboard/today-reports";
import { firstNameOf } from "@/lib/community/visibility";
import { summariseGroupsToday } from "@/lib/community/groups-today";
import { catchUpItems } from "@/lib/community/catch-up";
import { countGroupUpdates, countRecentFeedActivity } from "@/lib/db/queries/community-posts";
import { countUnreadConversations } from "@/lib/db/queries/community-messages";
import { getGroupsToday } from "@/lib/db/queries/groups-today";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";
import { latestSeen } from "@/lib/community/report-seen";
import { getSeenBy } from "@/lib/db/queries/report-seen";
import { getPendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import { getOnlineMinistry } from "@/lib/db/queries/online-ministry";
import { getOwnNoReasons } from "@/lib/db/queries/report-answers";

// Reads the session on every request (Cache Components).
export const instant = false;

export default async function CommunityRoute() {
  // Session and context load together: the context resolves its own session,
  // so awaiting one after the other costs a full roundtrip for nothing.
  const [session, ctx] = await Promise.all([getAppSession(), getCommunityContext()]);
  if (!session) redirect("/login?returnTo=/dashboard/community");

  if (!ctx || !canAccessCommunity(ctx)) redirect("/sogp/enrol");

  // Groups left the bottom bar, so Home also carries Saved contacts and My enrollees.
  const day = lagosToday();
  const [data, contacts, enrollees, reports, groupPeople, feed, unread, updates, online, groupInvite, seen] = await Promise.all([
    getCommunityHome(),
    reportingV3SchemaReady() ? listPrivateMinistryContacts(ctx.userId).then(rows => rows.length).catch(() => null) : Promise.resolve(null),
    ctx.enrollmentId != null ? listOwnEnrollees(ctx.userId).catch(() => null) : Promise.resolve(null),
    getTodayReports(ctx.userId),
    // Your groups today loads with the page (user, 2 December 2026): a light read, never Oversight's.
    getGroupsToday(ctx.userId).catch(() => []),
    // The catch-up's feed and inbox counts (Pastor, 6 December 2026); each hides on its own if unreadable.
    countRecentFeedActivity(ctx).catch(() => null),
    countUnreadConversations(ctx.userId).catch(() => null),
    // Updates from your groups (Pastor, 11 December 2026).
    countGroupUpdates(ctx.userId).catch(() => null),
    // Online ministry answered Yes or No today (user, 16 December 2026); unreadable, it isn't asked about.
    Promise.all([getOnlineMinistry(ctx.userId, day), getOwnNoReasons(ctx.userId, day)]).then(([shared, reasons]) => shared.length > 0 || Boolean(reasons.online)).catch(() => null),
    getPendingGroupInvite(ctx.userId),
    // Who has seen today's report, or yesterday's (Pastor, 29 December 2026).
    getSeenBy(ctx.userId, [day, shiftDate(day, -1)]).then(byDay => latestSeen(byDay, day, shiftDate(day, -1))).catch(() => null),
  ]);
  // Only the people in the groups you lead (user, 9 December 2026), not everyone further down your tree.
  const groupsSummary = summariseGroupsToday(groupPeople.filter(person => (person.depth ?? 1) === 1));
  if (!data) redirect("/sogp/enrol");
  const catchUp = catchUpItems({ day, reports: reports?.rows ?? null, online, feed, unread, groups: groupsSummary, updates, seen });
  return <CommunityHomeV3 data={data} groupInvite={groupInvite} catchUp={catchUp} firstName={session.user.name?.trim() ? firstNameOf(session.user.name) : null} people={{ contacts, enrollees: enrollees ? { total: enrollees.length, free: enrollees.filter(row => !row.group).length } : null }} />;
}

