import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import type { SeenBy } from "@/lib/community/report-seen";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";

/** Which of these people's reports for a day the viewer has marked as seen. */
export async function listSeenByViewer(viewerId: string, userIds: string[], day: string): Promise<Set<string>> {
  if (!userIds.length) return new Set();
  const rows = await db.select({ userId: s.dailyReportSeen.userId }).from(s.dailyReportSeen)
    .where(and(eq(s.dailyReportSeen.seenByUserId, viewerId), eq(s.dailyReportSeen.reportDate, day), inArray(s.dailyReportSeen.userId, userIds)));
  return new Set(rows.map(row => row.userId));
}

/** Who has seen someone's own reports, by day, first seen first. Callers pass the signed-in person. */
export async function getSeenBy(userId: string, days: string[]): Promise<Map<string, SeenBy[]>> {
  const byDay = new Map<string, SeenBy[]>();
  if (!days.length) return byDay;
  const rows = await db.select({ day: s.dailyReportSeen.reportDate, name: s.users.name }).from(s.dailyReportSeen)
    .innerJoin(s.users, eq(s.users.id, s.dailyReportSeen.seenByUserId))
    .where(and(eq(s.dailyReportSeen.userId, userId), inArray(s.dailyReportSeen.reportDate, days))).orderBy(asc(s.dailyReportSeen.seenAt));
  for (const row of rows) byDay.set(row.day, [...(byDay.get(row.day) ?? []), { name: row.name?.trim() || "Your leader"}]);
  return byDay;
}
