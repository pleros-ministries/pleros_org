import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { dailyCategoryStatus, type DailyReportDeclaration } from "@/lib/community/daily-report";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";

import { dailyReportingEnabled } from "./daily-report-declarations";

export type ReportDayState = "complete" | "partial" | "missing";

/**
 * The signed-in member's own report state for a run of days, for the week
 * strip: complete (all three categories reported or Nil), partial, missing.
 */
export async function getOwnReportWeek(userId: string, dateKeys: string[]): Promise<Record<string, ReportDayState>> {
  if (!dateKeys.length) return {};
  // Whether a part counts never depends on devotional activity (devotion counts once confirmed),
  // so the week skips the heavy day read it used to run for each of seven days (speed, 2 December 2026).
  const [activities, declarations] = await Promise.all([
    db.select({ date: s.ministryActivities.activityDate, kind: s.ministryActivities.kind })
      .from(s.ministryActivities)
      .where(and(eq(s.ministryActivities.userId, userId), inArray(s.ministryActivities.activityDate, dateKeys))),
    dailyReportingEnabled() ? db.select({ date: s.dailyReportDeclarations.reportDate, category: s.dailyReportDeclarations.category, declaration: s.dailyReportDeclarations.declaration })
      .from(s.dailyReportDeclarations)
      .where(and(eq(s.dailyReportDeclarations.userId, userId), inArray(s.dailyReportDeclarations.reportDate, dateKeys))) : [],
  ]);
  return Object.fromEntries(dateKeys.map(dateKey => {
    const day = activities.filter(row => row.date === dateKey);
    const declared = (category: string) => (declarations.find(row => row.date === dateKey && row.category === category)?.declaration ?? null) as DailyReportDeclaration | null;
    const statuses = [
      dailyCategoryStatus({ category: "devotional", declaration: declared("devotional"), activityCount: 0, hasDevotionalActivity: false }),
      dailyCategoryStatus({ category: "ministry", declaration: declared("ministry"), activityCount: day.filter(row => row.kind === "outreach" || row.kind === "follow_up").length, hasDevotionalActivity: false }),
      dailyCategoryStatus({ category: "meetings", declaration: declared("meetings"), activityCount: day.filter(row => row.kind !== "outreach" && row.kind !== "follow_up").length, hasDevotionalActivity: false }),
    ];
    const done = statuses.filter(status => status !== "missing").length;
    return [dateKey, done === 3 ? "complete" : done ? "partial" : "missing"];
  }));
}
