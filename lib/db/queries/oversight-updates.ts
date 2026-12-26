import "server-only";

import { and, eq, gt, sql } from "drizzle-orm";

import { CommunityError } from "@/lib/community/errors";
import { LEFT_DAYS, OWN_QUESTION_WAIT_DAYS, QUIET_LOOKBACK_DAYS, buildOversightUpdates, isOversightUpdateKey, type OversightUpdate } from "@/lib/community/oversight-updates";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

import { loadReportedUsersByDay } from "./church-reports";
import { loadNames, type GroupOversightData } from "./group-oversight";
import { listOwnWaitingQuestions } from "./sogp-episode-questions";

export type { OversightUpdate };

/**
 * Oversight's Updates: what changed for the people you lead directly, oldest
 * first, ticked off with Done. The rules are in `lib/community/oversight-updates.ts`;
 * this reads the facts. `oversight_update_dones` (migration 0072) remembers what
 * this viewer marked Done. Names and counts only, never question, answer,
 * check-in or prayer text.
 */

const DAY_MS = 86_400_000;

/** A missing table (migration 0072 not yet applied) reads as nothing marked done. */
async function loadDones(viewerId: string) {
  try {
    return await db.select({ key: s.oversightUpdateDones.updateKey })
      .from(s.oversightUpdateDones).where(eq(s.oversightUpdateDones.userId, viewerId));
  } catch (error) {
    if (String((error as { cause?: { code?: string } })?.cause?.code ?? (error as { code?: string })?.code) === "42P01") return [];
    throw error;
  }
}

export async function getOversightUpdates(viewerId: string, data: GroupOversightData): Promise<OversightUpdate[]> {
  const underId = data.under?.userId ?? null;
  const focus = underId ?? viewerId;
  // Step by step (Pastor, 21 October): only the people you lead directly, named
  // one by one. Anything further down is their leader's to follow up.
  const direct = data.people.filter(person => person.overseerId === focus);
  const ids = direct.map(person => person.userId), directIds = new Set(ids);
  const today = lagosToday();
  const [dones, days, own, left] = await Promise.all([
    loadDones(viewerId),
    loadReportedUsersByDay(ids, Array.from({ length: QUIET_LOOKBACK_DAYS }, (_, index) => shiftDate(today, -index))),
    // Questions to someone else show as theirs to answer, on their leader's Updates.
    underId ? [] : listOwnWaitingQuestions(viewerId, new Date(Date.now() - OWN_QUESTION_WAIT_DAYS * DAY_MS)),
    db.select({ membershipId: s.discipleshipMemberships.id, userId: s.discipleshipMemberships.memberUserId, groupId: s.discipleshipGroups.id, groupName: s.discipleshipGroups.name, endedAt: s.discipleshipMemberships.endedAt })
      .from(s.discipleshipMemberships).innerJoin(s.discipleshipGroups, eq(s.discipleshipGroups.id, s.discipleshipMemberships.groupId))
      // Only people who chose to leave: a removal or a closed group is the leader's own doing.
      .where(and(eq(s.discipleshipGroups.leaderUserId, focus), eq(s.discipleshipGroups.status, "active"), eq(s.discipleshipMemberships.status, "left"), gt(s.discipleshipMemberships.endedAt, new Date(Date.now() - LEFT_DAYS * DAY_MS)))),
  ]);
  const back = new Set(data.people.flatMap(person => person.memberships.map(item => `${person.userId}:${item.groupId}`)));
  const gone = left.flatMap(({ userId, endedAt, ...row }) => userId && endedAt && !back.has(`${userId}:${row.groupId}`) ? [{ ...row, userId, at: endedAt.toISOString() }] : []);
  const names = await loadNames([...new Set(gone.map(row => row.userId))]);
  return buildOversightUpdates({
    today,
    underId,
    people: direct.map(person => ({ userId: person.userId, name: person.name, groupName: person.groupName, reportedDays: [...days].flatMap(([day, users]) => users.has(person.userId) ? [day] : []) })),
    own,
    // Questions waiting on a leader you lead directly, never on someone further down.
    leaders: data.waiting.filter(row => directIds.has(row.userId)),
    left: gone.map(({ userId, ...row }) => ({ ...row, name: names.get(userId)?.name ?? "Member" })),
    done: new Set(dones.map(row => row.key)),
  });
}

export async function markOversightUpdateDone(viewerId: string, key: string, done: boolean) {
  if (!isOversightUpdateKey(key)) throw new CommunityError("That update can’t be ticked off.");
  try {
    if (done) {
      await db.insert(s.oversightUpdateDones).values({ userId: viewerId, updateKey: key })
        .onConflictDoUpdate({ target: [s.oversightUpdateDones.userId, s.oversightUpdateDones.updateKey], set: { doneAt: sql`now()` } });
    } else {
      await db.delete(s.oversightUpdateDones).where(and(eq(s.oversightUpdateDones.userId, viewerId), eq(s.oversightUpdateDones.updateKey, key)));
    }
  } catch (error) {
    if (String((error as { cause?: { code?: string } })?.cause?.code ?? (error as { code?: string })?.code) === "42P01") throw new CommunityError("Updates can’t be ticked off yet. Try again later.");
    throw error;
  }
}
