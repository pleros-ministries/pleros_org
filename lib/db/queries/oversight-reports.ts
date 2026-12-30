import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { partLine } from "@/components/community/report/daily-report-sections/model";
import { headerSub } from "@/components/dashboard/church/group-oversight/model";
import { activityKindLabel } from "@/lib/community/ministry-activities";
import { dayShare, isComplete, missedDays, sortByStatus, type ReportPerson } from "@/lib/community/oversight-reports";
import { CommunityError } from "@/lib/community/errors";
import { notify } from "@/lib/community/notify";
import type { HeldMeeting } from "@/lib/community/oversight-meetings";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

import { loadDailyReportingFacts } from "./church-reports";
import { dailyReportingEnabled } from "./daily-report-declarations";
import { getGroupOversight, loadNames, type GroupOversightData, type GroupOversightPerson } from "./group-oversight";
import { loadHeldMeetings } from "./oversight-meetings";
import { listSeenByViewer } from "./report-seen";
import { getOversightUpdates } from "./oversight-updates";
import { requireReportAccess } from "./oversight-tree";

const MINISTRY_KINDS = new Set(["outreach", "follow_up"]);
/** The last seven days, oldest first: the rings. */
const weekTo = (today: string) => Array.from({ length: 7 }, (_, index) => shiftDate(today, index - 6));
/** The seven days before a day, newest first: for counting days missed. */
const before = (day: string) => Array.from({ length: 7 }, (_, index) => shiftDate(day, -1 - index));

/**
 * Who finished each day's report (every part answered, by a report or a "none"), and when: the latest of
 * their answers that day. Two reads for every day at once; it never needs the heavy devotion read, because
 * devotion counts once it's confirmed.
 */
export async function loadFinishedByDay(ids: string[], days: string[]): Promise<Map<string, Map<string, string>>> {
  const byDay = new Map(days.map(day => [day, new Map<string, string>()]));
  if (!ids.length || !days.length || !dailyReportingEnabled()) return byDay;
  const [activities, declarations] = await Promise.all([
    db.select({ userId: s.ministryActivities.userId, day: s.ministryActivities.activityDate, kind: s.ministryActivities.kind, at: s.ministryActivities.createdAt })
      .from(s.ministryActivities).where(and(inArray(s.ministryActivities.userId, ids), inArray(s.ministryActivities.activityDate, days))),
    db.select({ userId: s.dailyReportDeclarations.userId, day: s.dailyReportDeclarations.reportDate, category: s.dailyReportDeclarations.category, declaration: s.dailyReportDeclarations.declaration, at: s.dailyReportDeclarations.updatedAt })
      .from(s.dailyReportDeclarations).where(and(inArray(s.dailyReportDeclarations.userId, ids), inArray(s.dailyReportDeclarations.reportDate, days))),
  ]);
  type Day = { devotional: boolean; ministry: boolean; meetings: boolean; at: number };
  const state = new Map<string, Day>();
  const of = (userId: string, day: string) => {
    const key = `${day}|${userId}`;
    const found = state.get(key) ?? { devotional: false, ministry: false, meetings: false, at: 0 };
    state.set(key, found);
    return found;
  };
  for (const row of activities) {
    const entry = of(row.userId, String(row.day));
    if (MINISTRY_KINDS.has(row.kind)) entry.ministry = true; else entry.meetings = true;
    entry.at = Math.max(entry.at, new Date(row.at).getTime());
  }
  for (const row of declarations) {
    const entry = of(row.userId, String(row.day));
    if (row.category === "devotional" && row.declaration === "confirmed") entry.devotional = true;
    if (row.category === "ministry" && row.declaration === "nil") entry.ministry = true;
    if (row.category === "meetings" && row.declaration === "nil") entry.meetings = true;
    entry.at = Math.max(entry.at, new Date(row.at).getTime());
  }
  for (const [key, entry] of state) {
    if (!(entry.devotional && entry.ministry && entry.meetings)) continue;
    const [day, userId] = key.split("|") as [string, string];
    byDay.get(day)?.set(userId, new Date(entry.at).toISOString());
  }
  return byDay;
}

/** `leader` names who leads a group your member leads, so two groups of one name tell apart. */
export type ReportsGroup = { id: number; name: string; left: number; total: number; leader?: string | null };
export type OversightReportsView = {
  role: GroupOversightData["role"];
  today: string; day: string;
  /** The last seven days, oldest first, each with the share who finished. */
  days: Array<{ key: string; share: number }>;
  people: ReportPerson[];
  /** Home: the groups you lead. A group: the groups its members lead. */
  groups: ReportsGroup[];
  group: { id: number; name: string; leader: string | null; yours: boolean } | null;
  /** The Pastor's and branch pastors' groups beyond their own tree. */
  others: number;
  /** Home only: the header's line and Updates' count. */
  sub: string; updates: number;
  /** Home only: meetings led by people under you in the last seven days, and on the day on show; null when unreadable. */
  meetings?: HeldMeeting[] | null;
};

const groupRows = (groups: Map<number, { name: string; leader: string | null; members: Set<string> }>, finished: Map<string, string>) =>
  [...groups].map(([id, group]) => ({ id, name: group.name, leader: group.leader, total: group.members.size, left: [...group.members].filter(userId => !finished.has(userId)).length }))
    .sort((a, b) => b.left - a.left || a.name.localeCompare(b.name));

/**
 * Oversight's Reports (Pastor, 14 December 2026): everyone in your tree with the day's report, or, with
 * `groupId`, one group in it. Null when the viewer has no oversight, or the group isn't theirs to see.
 */
export async function getOversightReports(viewerId: string, options: { day?: string | null; groupId?: number | null } = {}): Promise<OversightReportsView | null> {
  const data = await getGroupOversight(viewerId, { day: options.day });
  if (!data) return null;
  const today = lagosToday();
  const tree = data.people.filter(person => person.depth !== null);
  const groupId = options.groupId ?? null;
  const inGroup = (person: GroupOversightPerson) => person.memberships.some(item => item.groupId === groupId);
  const scope = groupId === null ? tree : tree.filter(inGroup);
  const own = data.groups.find(group => group.id === groupId);
  if (groupId !== null && !scope.length && !own) return null;

  const week = weekTo(today), missedWindow = before(data.day);
  const [finished, updates, seen, meetings] = await Promise.all([
    loadFinishedByDay(scope.map(person => person.userId), [...new Set([...week, ...missedWindow, data.day])]),
    groupId === null ? getOversightUpdates(viewerId, data).then(rows => rows.filter(row => !row.done).length).catch(() => 0) : 0,
    listSeenByViewer(viewerId, scope.map(person => person.userId), data.day),
    groupId === null ? loadHeldMeetings(viewerId, tree, [...new Set([...week, data.day])]).catch(() => null) : null,
  ]);
  const doneSets = new Map([...finished].map(([day, users]) => [day, new Set(users.keys())]));
  const onDay = finished.get(data.day) ?? new Map<string, string>();
  const ids = scope.map(person => person.userId);
  const people = scope.map(person => ({
    userId: person.userId, name: person.name,
    reported: onDay.has(person.userId), at: onDay.get(person.userId) ?? null,
    missed: missedDays(person.userId, missedWindow, doneSets),
    groupName: groupId === null ? person.groupName : null,
    seen: seen.has(person.userId),
  })).sort(sortByStatus);

  // Home lists the groups you lead; a group lists the groups its members lead.
  const leaders = groupId === null ? new Set([viewerId]) : new Set(ids);
  const groups = new Map<number, { name: string; leader: string | null; members: Set<string> }>();
  if (groupId === null) for (const group of data.groups) groups.set(group.id, { name: group.name, leader: null, members: new Set() });
  for (const person of tree) for (const item of person.memberships) {
    if (!leaders.has(item.overseerId) || item.groupId === groupId) continue;
    const entry = groups.get(item.groupId) ?? { name: item.groupName ?? "Group", leader: item.overseerId === viewerId ? null : item.overseerName, members: new Set<string>() };
    entry.members.add(person.userId);
    groups.set(item.groupId, entry);
  }
  // A member-led group's counts need its people's day, which only the home scope read; read the rest.
  const extra = groupId === null ? [] : [...new Set([...groups.values()].flatMap(group => [...group.members]))].filter(id => !onDay.has(id) && !ids.includes(id));
  const extraDay = extra.length ? (await loadFinishedByDay(extra, [data.day])).get(data.day)! : new Map<string, string>();

  const membership = groupId === null ? null : scope.flatMap(person => person.memberships).find(item => item.groupId === groupId) ?? null;
  return {
    role: data.role, today, day: data.day,
    days: week.map(key => ({ key, share: dayShare(ids, doneSets.get(key)) })),
    people,
    groups: groupRows(groups, new Map([...onDay, ...extraDay])),
    group: groupId === null ? null : {
      id: groupId,
      name: own?.name ?? membership?.groupName ?? "Group",
      leader: own ? null : membership?.overseerName ?? null,
      yours: Boolean(own) || membership?.overseerId === viewerId,
    },
    others: groupId === null ? data.people.filter(person => person.depth === null).length : 0,
    sub: headerSub(data), updates, meetings,
  };
}

/** A person's day as their overseer reads it: each part in a line, what's left, and their last seven days. */
export type OversightPersonDay = {
  name: string; day: string; reported: boolean; at: string | null;
  parts: Array<{ label: string; detail: string; left: boolean }>;
  week: Array<{ key: string; done: boolean }>;
  /** Whether the viewer has marked it as seen. */
  seen?: boolean;
};

/**
 * Marks a submitted report as seen by an overseer (Pastor, 29 December 2026) and tells the person, once.
 * The bell carries the overseer's name and the day only, never when they looked.
 */
export async function markReportSeen(viewerId: string, subjectId: string, day: string) {
  await requireReportAccess(viewerId, subjectId);
  if (!(await loadFinishedByDay([subjectId], [day])).get(day)?.has(subjectId)) throw new CommunityError("They haven’t submitted this report yet.");
  const [added] = await db.insert(s.dailyReportSeen).values({ userId: subjectId, reportDate: day, seenByUserId: viewerId }).onConflictDoNothing().returning({ userId: s.dailyReportSeen.userId });
  if (!added) return;
  const name = (await loadNames([viewerId])).get(viewerId)?.name;
  await notify({ userIds: [subjectId], kind: "daily_report_seen", payload: { name, day }, exclude: viewerId }).catch(error => console.error("Report seen notification failed", error));
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
type ReasonPart = "evangelism" | "discipleship" | "meetings";

export async function getOversightPersonDay(viewerId: string, subjectId: string, day: string): Promise<OversightPersonDay> {
  await requireReportAccess(viewerId, subjectId);
  const today = lagosToday();
  const [names, facts, reasons, finished, seen] = await Promise.all([
    loadNames([subjectId]),
    loadDailyReportingFacts(subjectId, day),
    db.select({ part: s.dailyReportNoReasons.part, reason: s.dailyReportNoReasons.reason }).from(s.dailyReportNoReasons)
      .where(and(eq(s.dailyReportNoReasons.userId, subjectId), eq(s.dailyReportNoReasons.reportDate, day))),
    loadFinishedByDay([subjectId], [...new Set([...weekTo(today), day])]),
    listSeenByViewer(viewerId, [subjectId], day),
  ]);
  const reasonOf = (part: ReasonPart) => reasons.find(row => row.part === part)?.reason;
  const devotionLeft = facts.statuses.devotional === "missing";
  // Prayer Watch first, as on Home; the teaching under its Home name; details start with a capital.
  const order = ["prayerWatch", "bible", "sogp", "podcast", "video"] as const;
  const label = (line: (typeof facts.lines)[number]) => line.key === "sogp" ? "Hearing the word" : line.label;
  const devotion = [...facts.lines].filter(line => line.detail || line.key === "prayerWatch" || line.key === "bible")
    .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
    .map(line => ({ label: label(line), detail: line.detail ? capital(line.detail) : devotionLeft ? "Not answered yet" : "None", left: !line.detail && devotionLeft }));
  const evangelism = facts.activities.filter(row => row.kind === "outreach");
  const discipleship = facts.activities.filter(row => row.kind === "follow_up");
  const meetings = facts.activities.filter(row => !MINISTRY_KINDS.has(row.kind));
  const ministryLeft = facts.statuses.ministry === "missing";
  const part = (label: "Evangelism" | "Discipleship", rows: typeof evangelism, key: "evangelism" | "discipleship") => {
    const reason = reasonOf(key);
    if (rows.length) return { label, detail: partLine(key, rows), left: false };
    if (reason) return { label, detail: `No · ${reason}`, left: false };
    return { label, detail: ministryLeft ? "Not answered yet" : "None", left: ministryLeft };
  };
  const meetingsLeft = facts.statuses.meetings === "missing";
  const meetingReason = reasonOf("meetings");
  const at = finished.get(day)?.get(subjectId) ?? null;
  return {
    name: names.get(subjectId)?.name ?? "Member", day, reported: Boolean(at) || isComplete(facts.statuses), at, seen: seen.has(subjectId),
    parts: [
      ...devotion,
      part("Evangelism", evangelism, "evangelism"),
      part("Discipleship", discipleship, "discipleship"),
      { label: "Meetings", left: meetingsLeft && !meetings.length,
        detail: meetings.length ? meetings.map(row => row.title || activityKindLabel(row.kind)).join(" · ") : meetingReason ? `No · ${meetingReason}` : meetingsLeft ? "Not answered yet" : "No meeting" },
    ],
    week: weekTo(today).map(key => ({ key, done: finished.get(key)?.has(subjectId) ?? false })),
  };
}
