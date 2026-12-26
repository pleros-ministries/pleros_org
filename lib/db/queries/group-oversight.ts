import "server-only";

import { and, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";

import { churchBranchIds } from "@/lib/church/permissions";
import { getCommunityContext } from "@/lib/community/context";
import { evaluateCanMessage } from "@/lib/community/messaging";
import { db } from "@/lib/db";
import { fullestName } from "@/lib/db/name-search";
import * as s from "@/lib/db/schema";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

import { getChurchAssignment } from "./church-organisation";
import { loadReportedUsersByDay, loadReportStatusesForUsers, type ReportStatuses } from "./church-reports";
import { canOversee, listDescendants, listGroupPeople, type TreeEdge } from "./oversight-tree";

/**
 * Oversight on the group tree (Pastor, 19 October): a leader sees everyone
 * under them to any depth; the Pastor sees every group person; a branch pastor
 * sees group people placed in their branches plus their own tree. Questions
 * stay names and counts only.
 */

export const QUESTION_WAIT_DAYS = 3;
const DAY_MS = 86_400_000;
/** Bounds one page's reads; a church this size pages by branch or `under`. */
const PEOPLE_LIMIT = 2000;

export type GroupOversightPerson = {
  userId: string;
  name: string;
  /** Their nearest group in view; `memberships` holds every group they're in (multi-group membership, 29 October). */
  overseerId: string | null;
  overseerName: string | null;
  groupId: number | null;
  groupName: string | null;
  memberships: Array<{ groupId: number; groupName: string | null; overseerId: string; overseerName: string | null; depth: number | null }>;
  /** Steps below the focus person; null in the Pastor's and branch pastor's wider view. */
  depth: number | null;
  branchId: number | null;
  /** Members in the groups this person leads; above 0 means their row opens their tree. */
  leadsMembers: number;
  atRisk: boolean;
  /** The selected day's report (`day`); `reportedToday` stays on today. */
  statuses: ReportStatuses;
  reportedToday: boolean;
  silentDays: number;
  /** Present only when the viewer may message them. */
  messageUserId: string | null;
};

export type GroupOversightGroup = { id: number; name: string; members: number; reportedToday: number };
export type GroupOversightBranch = { id: number; name: string; pastors: string[]; people: number; reportedToday: number; learners: number };
export type GroupOversightWaiting = { userId: string; name: string; waiting: number; oldestDays: number; oldestAt: string; /** The newest waiting question: a later one is a new update. */ latestId: number; messageUserId: string | null };

export type GroupOversightData = {
  role: "pastor" | "branch_pastor" | "leader";
  scopeLabel: string;
  /** Set when the page is scoped to one person's tree (`?under=`); `backTo` is their overseer when that isn't the viewer. */
  under: { userId: string; name: string; backTo: { userId: string; name: string } | null } | null;
  /** The day the statuses describe: today or one of the previous seven Lagos days. */
  day: string;
  people: GroupOversightPerson[];
  /** The focus person's own groups. */
  groups: GroupOversightGroup[];
  /** The group the viewer is in and who leads it (their overseer); only on their own Oversight. */
  memberOf: { groupId: number; groupName: string; leaderName: string } | null;
  branches: GroupOversightBranch[];
  waiting: GroupOversightWaiting[];
  totals: { people: number; reportedToday: number; atRisk: number; waiting: number; silent: number };
};

const reported = (statuses: ReportStatuses | undefined) => Boolean(statuses && Object.values(statuses).some(status => status !== "missing"));

export async function loadNames(ids: string[]) {
  if (!ids.length) return new Map<string, { name: string }>();
  const [users, enrolments] = await Promise.all([
    db.select({ id: s.users.id, name: s.users.name }).from(s.users).where(inArray(s.users.id, ids)),
    db.select({ userId: s.sogpEnrollments.userId, name: s.sogpEnrollments.name })
      .from(s.sogpEnrollments).where(inArray(s.sogpEnrollments.userId, ids)).orderBy(desc(s.sogpEnrollments.createdAt)),
  ]);
  const latest = new Map<string, { name: string }>();
  for (const row of enrolments) if (!latest.has(row.userId)) latest.set(row.userId, { name: row.name });
  return new Map(users.map(user => [user.id, { name: fullestName(user.name, latest.get(user.id)?.name) || "Member" }]));
}

/** Each person's branch: their latest enrolment's placement, else their church membership. */
async function loadBranches(ids: string[]) {
  if (!ids.length) return new Map<string, number>();
  const [viaEnrolment, viaMembership] = await Promise.all([
    db.select({ userId: s.sogpEnrollments.userId, branchId: s.sogpEnrollmentBranches.branchId })
      .from(s.sogpEnrollmentBranches)
      .innerJoin(s.sogpEnrollments, eq(s.sogpEnrollments.id, s.sogpEnrollmentBranches.enrollmentId))
      .where(inArray(s.sogpEnrollments.userId, ids)).orderBy(desc(s.sogpEnrollments.createdAt)),
    db.select({ userId: s.churchBranchMemberships.userId, branchId: s.churchBranchMemberships.branchId })
      .from(s.churchBranchMemberships).where(inArray(s.churchBranchMemberships.userId, ids)),
  ]);
  const map = new Map<string, number>();
  for (const row of [...viaEnrolment, ...viaMembership]) if (!map.has(row.userId)) map.set(row.userId, row.branchId);
  return map;
}

/**
 * The viewer's Oversight, or null when they oversee no one. `under` scopes it
 * to one person in the viewer's oversight and the people below them.
 */
export async function getGroupOversight(viewerId: string, options: { under?: string | null; day?: string | null } = {}): Promise<GroupOversightData | null> {
  const under = options.under && options.under !== viewerId ? options.under : null;
  const focus = under ?? viewerId;
  // The first reads start together (speed, 22 October): the viewer's role, the
  // permission check, the focus tree and, on their own view, everyone's groups
  // (used only by the Pastor and branch pastors; one read either way).
  const [church, allowed, descendants, everyonePeople] = await Promise.all([
    getChurchAssignment(viewerId),
    under ? canOversee(viewerId, under) : true,
    listDescendants(focus),
    under ? null : listGroupPeople(),
  ]);
  const role = church?.role === "pastor" ? "pastor" : church?.role === "branch_pastor" ? "branch_pastor" : "leader";
  const viewerBranches = role === "branch_pastor" ? churchBranchIds(church) : [];
  if (!allowed) return null;

  // Who is in view: the focus person's tree, widened for the Pastor and branch pastors.
  let edges: TreeEdge[] = descendants;
  let extraIds: string[] = [];
  if (!under && role !== "leader" && everyonePeople) {
    const everyone = everyonePeople;
    const own = new Set(descendants.map(edge => edge.userId));
    const wider = everyone.edges.filter(edge => !own.has(edge.userId)).map(edge => ({ ...edge, depth: -1 }));
    edges = [...descendants, ...wider];
    extraIds = everyone.roots.filter(id => id !== viewerId && !own.has(id));
  }
  let ids = [...new Set([...edges.map(edge => edge.userId), ...extraIds])].filter(id => id !== viewerId);
  // Only a branch pastor's view needs branches before choosing who's in it; everyone else
  // reads them alongside the rest (speed, 2 December 2026).
  const branchRead = loadBranches([...new Set([...ids, ...edges.map(edge => edge.overseerId)])]);
  branchRead.catch(() => undefined); // awaited below; this only stops an early failure being reported as unhandled
  const branchOf = role === "branch_pastor" && !under ? await branchRead : null;
  if (branchOf && role === "branch_pastor" && !under) {
    // A branch pastor's wider view is their branches; their own tree stays whole.
    const own = new Set(descendants.map(edge => edge.userId)), branches = new Set(viewerBranches);
    ids = ids.filter(id => own.has(id) || branches.has(branchOf.get(id) ?? -1));
  }
  ids = ids.slice(0, PEOPLE_LIMIT);
  if (!ids.length && role === "leader") {
    // A leader whose groups are still empty gets Oversight's empty state; someone who leads nothing gets none.
    const [led] = await db.select({ id: s.discipleshipGroups.id }).from(s.discipleshipGroups)
      .where(and(eq(s.discipleshipGroups.leaderUserId, focus), inArray(s.discipleshipGroups.status, ["active", "archived"]))).limit(1);
    if (!led) return null;
  }

  // A person can sit in several groups: keep every edge, and their nearest as the main one.
  const edgesOf = new Map<string, TreeEdge[]>();
  for (const edge of edges) edgesOf.set(edge.userId, [...(edgesOf.get(edge.userId) ?? []), edge]);
  const nearest = (list: TreeEdge[]) => [...list].sort((a, b) => (a.depth > 0 ? a.depth : 99) - (b.depth > 0 ? b.depth : 99))[0];
  const edgeOf = new Map([...edgesOf].map(([userId, list]) => [userId, nearest(list)!]));
  const today = lagosToday();
  const day = options.day && /^\d{4}-\d{2}-\d{2}$/.test(options.day) && options.day <= today && options.day >= shiftDate(today, -7) ? options.day : today;
  const waitCutoff = new Date(Date.now() - QUESTION_WAIT_DAYS * DAY_MS);
  const overseerIds = [...new Set(ids.flatMap(id => (edgesOf.get(id) ?? []).map(edge => edge.overseerId)).filter((id): id is string => Boolean(id)))];
  const groupIds = [...new Set(ids.flatMap(id => (edgesOf.get(id) ?? []).map(edge => edge.groupId)).filter((id): id is number => id != null))];

  const [names, groupRows, leadRows, riskRows, days, focusGroups, waitingRows, branchRows, learnerRows, ctx, dayStatuses, underEdge, memberOfRows] = await Promise.all([
    loadNames([...new Set([...ids, ...overseerIds, focus])]),
    groupIds.length ? db.select({ id: s.discipleshipGroups.id, name: s.discipleshipGroups.name }).from(s.discipleshipGroups).where(inArray(s.discipleshipGroups.id, groupIds)) : [],
    ids.length ? db.select({ leaderId: s.discipleshipGroups.leaderUserId, n: sql<number>`count(*)::int` })
      .from(s.discipleshipMemberships).innerJoin(s.discipleshipGroups, eq(s.discipleshipGroups.id, s.discipleshipMemberships.groupId))
      .where(and(inArray(s.discipleshipGroups.leaderUserId, ids), eq(s.discipleshipMemberships.status, "active"), inArray(s.discipleshipGroups.status, ["active", "archived"])))
      .groupBy(s.discipleshipGroups.leaderUserId) : [],
    ids.length ? db.select({ userId: s.discipleshipMemberships.memberUserId })
      .from(s.discipleshipMemberships)
      .where(and(inArray(s.discipleshipMemberships.memberUserId, ids), eq(s.discipleshipMemberships.status, "active"), inArray(s.discipleshipMemberships.lastKnownStatus, ["at_risk", "unresponsive"]))) : [],
    // Today in full; the two days before only as who reported, which is far cheaper (speed, 2 December 2026).
    Promise.all([loadReportStatusesForUsers(ids, today), loadReportedUsersByDay(ids, [shiftDate(today, -1), shiftDate(today, -2)])]),
    db.select({ id: s.discipleshipGroups.id, name: s.discipleshipGroups.name, isDefault: s.discipleshipGroups.isDefault })
      .from(s.discipleshipGroups).where(and(eq(s.discipleshipGroups.leaderUserId, focus), inArray(s.discipleshipGroups.status, ["active", "archived"])))
      .orderBy(desc(s.discipleshipGroups.isDefault), s.discipleshipGroups.createdAt),
    // Questions to anyone in view who leads, waiting past the limit: counts only, never text.
    // The viewer's own come from `listOwnWaitingQuestions`, since those they can open.
    db.select({ leaderId: s.discipleshipGroups.leaderUserId, n: sql<number>`count(*)::int`, oldest: sql<Date>`min(${s.discipleshipEpisodeQuestions.createdAt})`, latestId: sql<number>`max(${s.discipleshipEpisodeQuestions.id})::int` })
      .from(s.discipleshipEpisodeQuestions).innerJoin(s.discipleshipGroups, eq(s.discipleshipGroups.id, s.discipleshipEpisodeQuestions.groupId))
      // Only ones the leader can still answer: the group is open and the asker is still in it.
      .innerJoin(s.discipleshipMemberships, and(eq(s.discipleshipMemberships.groupId, s.discipleshipEpisodeQuestions.groupId), eq(s.discipleshipMemberships.discipleEnrollmentId, s.discipleshipEpisodeQuestions.askerEnrollmentId), eq(s.discipleshipMemberships.status, "active")))
      .where(and(eq(s.discipleshipGroups.status, "active"), isNull(s.discipleshipEpisodeQuestions.repliedAt), lt(s.discipleshipEpisodeQuestions.createdAt, waitCutoff), inArray(s.discipleshipGroups.leaderUserId, [...new Set(under ? [...ids, focus] : ids)])))
      .groupBy(s.discipleshipGroups.leaderUserId),
    role !== "leader" && !under ? db.select({ id: s.churchBranches.id, name: s.churchBranches.name }).from(s.churchBranches)
      .where(role === "branch_pastor" ? inArray(s.churchBranches.id, viewerBranches.length ? viewerBranches : [-1]) : undefined).orderBy(s.churchBranches.name) : [],
    role !== "leader" && !under ? db.select({ branchId: s.sogpEnrollmentBranches.branchId, n: sql<number>`count(*)::int` }).from(s.sogpEnrollmentBranches).groupBy(s.sogpEnrollmentBranches.branchId) : [],
    getCommunityContext().catch(() => null),
    day === today ? null : loadReportStatusesForUsers(ids, day),
    // Whose groups to step back to from someone's groups: the person who leads them.
    under ? db.select({ overseerId: s.discipleshipGroups.leaderUserId })
      .from(s.discipleshipMemberships).innerJoin(s.discipleshipGroups, eq(s.discipleshipGroups.id, s.discipleshipMemberships.groupId))
      .where(and(eq(s.discipleshipMemberships.memberUserId, under), eq(s.discipleshipMemberships.status, "active"), inArray(s.discipleshipGroups.status, ["active", "archived"])))
      .limit(1).then(rows => rows[0]?.overseerId ?? null) : null,
    // The group the viewer is in and its leader, read alongside the rest.
    under ? [] : db
      .select({
        groupId: s.discipleshipGroups.id, groupName: s.discipleshipGroups.name, leaderUserId: s.discipleshipGroups.leaderUserId, leaderName: s.users.name,
        // The leader's latest enrolment name, so fullestName picks as loadNames does.
        leaderEnrolledName: sql<string | null>`(select e.name from ${s.sogpEnrollments} e where e.user_id = ${s.discipleshipGroups.leaderUserId} order by e.created_at desc limit 1)`,
      })
      .from(s.discipleshipMemberships)
      .innerJoin(s.discipleshipGroups, eq(s.discipleshipGroups.id, s.discipleshipMemberships.groupId))
      .leftJoin(s.users, eq(s.users.id, s.discipleshipGroups.leaderUserId))
      .where(and(eq(s.discipleshipMemberships.memberUserId, viewerId), eq(s.discipleshipMemberships.status, "active"), inArray(s.discipleshipGroups.status, ["active", "archived"])))
      .limit(1),
  ]);
  const backId = underEdge && underEdge !== viewerId && await canOversee(viewerId, underEdge) ? underEdge : null;
  const backName = backId ? names.get(backId)?.name ?? (await loadNames([backId])).get(backId)?.name ?? "Member" : null;
  const [memberOf] = memberOfRows;
  const overseerName = memberOf?.leaderUserId ? fullestName(memberOf.leaderName ?? "", memberOf.leaderEnrolledName ?? undefined) || "Member" : null;

  const canMessage = (userId: string) => {
    if (!ctx || userId === viewerId) return null;
    return evaluateCanMessage(
      { userId: ctx.userId, inCommunity: true, messagingBlocked: ctx.messagingBlocked },
      { userId, inCommunity: true, messagingBlocked: false },
      { blockedEitherWay: false },
    ).ok ? userId : null;
  };
  const groupName = new Map(groupRows.map(row => [row.id, row.name]));
  const leads = new Map(leadRows.flatMap(row => row.leaderId ? [[row.leaderId, row.n] as const] : []));
  const risky = new Set(riskRows.map(row => row.userId));
  const [todayStatuses, earlierDays] = days;
  const earlier = [shiftDate(today, -1), shiftDate(today, -2)].map(key => earlierDays.get(key) ?? new Set<string>());

  const branchMap = branchOf ?? await branchRead;
  const people: GroupOversightPerson[] = ids.map(userId => {
    const edge = edgeOf.get(userId);
    const history = [reported(todayStatuses.get(userId)), ...earlier.map(day => day.has(userId))];
    const silent = history.findIndex(Boolean);
    return {
      userId,
      name: names.get(userId)?.name ?? "Member",
      overseerId: edge?.overseerId ?? null,
      overseerName: edge ? names.get(edge.overseerId)?.name ?? null : null,
      groupId: edge?.groupId ?? null,
      groupName: edge ? groupName.get(edge.groupId) ?? null : null,
      memberships: [...new Map((edgesOf.get(userId) ?? []).map(item => [`${item.groupId}:${item.overseerId}`, item])).values()].map(item => ({
        groupId: item.groupId, groupName: groupName.get(item.groupId) ?? null, overseerId: item.overseerId, overseerName: names.get(item.overseerId)?.name ?? null, depth: item.depth > 0 ? item.depth : null,
      })),
      depth: edge && edge.depth > 0 ? edge.depth : null,
      branchId: branchMap.get(userId) ?? null,
      leadsMembers: leads.get(userId) ?? 0,
      atRisk: risky.has(userId),
      statuses: (dayStatuses ?? todayStatuses).get(userId)!,
      reportedToday: reported(todayStatuses.get(userId)),
      silentDays: silent === -1 ? history.length : silent,
      messageUserId: canMessage(userId),
    };
  }).sort((a, b) => (a.depth ?? 99) - (b.depth ?? 99) || a.name.localeCompare(b.name));

  const groups = focusGroups.map(group => {
    const members = people.filter(person => person.memberships.some(item => item.groupId === group.id && item.overseerId === focus));
    return { id: group.id, name: group.name, members: members.length, reportedToday: members.filter(person => person.reportedToday).length };
  });
  const waiting = waitingRows.flatMap(row => row.leaderId ? [{
    userId: row.leaderId,
    name: names.get(row.leaderId)?.name ?? "Member",
    waiting: row.n,
    oldestDays: Math.floor((Date.now() - new Date(row.oldest).getTime()) / DAY_MS),
    oldestAt: new Date(row.oldest).toISOString(),
    latestId: row.latestId,
    messageUserId: canMessage(row.leaderId),
  }] : []).sort((a, b) => b.waiting - a.waiting);

  const pastorRows = branchRows.length ? await db.select({ branchId: s.churchBranchPastors.branchId, name: s.users.name })
    .from(s.churchBranchPastors).innerJoin(s.users, eq(s.users.id, s.churchBranchPastors.userId))
    .where(inArray(s.churchBranchPastors.branchId, branchRows.map(row => row.id))) : [];
  const learners = new Map(learnerRows.map(row => [row.branchId, row.n]));
  const branches = branchRows.map(branch => {
    const inBranch = people.filter(person => person.branchId === branch.id);
    return { id: branch.id, name: branch.name, pastors: pastorRows.filter(row => row.branchId === branch.id).map(row => row.name), people: inBranch.length, reportedToday: inBranch.filter(person => person.reportedToday).length, learners: learners.get(branch.id) ?? 0 };
  });

  const scopeLabel = under ? `${names.get(under)?.name ?? "Member"}’s groups`
    // No church branding in Oversight (Pastor, 20 October: Pleros is not FCC's app).
    : role === "pastor" ? "Everyone in groups"
    : role === "branch_pastor" ? branches.map(branch => branch.name).join(", ") || "Your branch"
    : groups.length === 1 ? groups[0]!.name : `${groups.length} groups`;
  return {
    role,
    scopeLabel,
    under: under ? { userId: under, name: names.get(under)?.name ?? "Member", backTo: backId ? { userId: backId, name: backName! } : null } : null,
    day,
    people,
    groups,
    memberOf: memberOf ? { groupId: memberOf.groupId, groupName: memberOf.groupName, leaderName: overseerName ?? "Member" } : null,
    branches,
    waiting,
    totals: {
      people: people.length,
      reportedToday: people.filter(person => person.reportedToday).length,
      atRisk: people.filter(person => person.atRisk).length,
      waiting: waiting.reduce((sum, row) => sum + row.waiting, 0),
      silent: people.filter(person => person.silentDays >= 3).length,
    },
  };
}
