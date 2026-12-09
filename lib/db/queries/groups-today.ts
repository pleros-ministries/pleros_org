import "server-only";

import { inArray } from "drizzle-orm";

import type { GroupsTodayPerson } from "@/lib/community/groups-today";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

import { loadReportedUsersByDay } from "./church-reports";
import { loadNames } from "./group-oversight";
import { listDescendants } from "./oversight-tree";

/**
 * Community Home's "Your groups today" (speed, user 2 December 2026): everyone
 * under you and whether they reported today and on the two days before. Light
 * enough to load with the page: the tree, then names, group names and who
 * reported, side by side, never the devotional activity Oversight reads.
 */
export async function getGroupsToday(userId: string): Promise<GroupsTodayPerson[]> {
  const edges = await listDescendants(userId);
  const nearest = new Map<string, { groupId: number; depth: number }>();
  for (const edge of edges) {
    if (edge.userId === userId) continue;
    const seen = nearest.get(edge.userId);
    if (!seen || edge.depth < seen.depth) nearest.set(edge.userId, { groupId: edge.groupId, depth: edge.depth });
  }
  const ids = [...nearest.keys()];
  if (!ids.length) return [];
  const today = lagosToday();
  const days = [today, shiftDate(today, -1), shiftDate(today, -2)];
  const groupIds = [...new Set([...nearest.values()].map(edge => edge.groupId))];
  const [names, groups, reported] = await Promise.all([
    loadNames(ids),
    db.select({ id: s.discipleshipGroups.id, name: s.discipleshipGroups.name }).from(s.discipleshipGroups).where(inArray(s.discipleshipGroups.id, groupIds)),
    loadReportedUsersByDay(ids, days),
  ]);
  const groupName = new Map(groups.map(group => [group.id, group.name]));
  return ids.map(id => {
    const history = days.map(day => reported.get(day)?.has(id) ?? false);
    const silent = history.findIndex(Boolean);
    return {
      userId: id,
      name: names.get(id)?.name ?? "Member",
      groupName: groupName.get(nearest.get(id)!.groupId) ?? null,
      reportedToday: history[0]!,
      silentDays: silent === -1 ? days.length : silent,
      depth: nearest.get(id)!.depth,
    };
  });
}
