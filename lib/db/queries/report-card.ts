import "server-only";

import { and, eq, isNull, sql } from "drizzle-orm";

import { lastWeek, type ReportCardPrompt } from "@/lib/community/report-card";
import { countedDays, reportedIn } from "@/lib/community/report-history";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

import { getFirstReportDay, getReportDays } from "./report-history";

const own = (userId: string, weekStart: string) => and(eq(s.reportCardViews.userId, userId), eq(s.reportCardViews.weekStart, weekStart));

/** Last week's card for You Home: null once it's been opened, or when nothing was reported that week. */
export async function getReportCardPrompt(userId: string): Promise<ReportCardPrompt | null> {
  const today = lagosToday(), week = lastWeek(today);
  const [[view], first] = await Promise.all([
    db.select({ openedAt: s.reportCardViews.openedAt }).from(s.reportCardViews).where(own(userId, week.from)),
    getFirstReportDay(userId),
  ]);
  const counted = view?.openedAt || !first ? null : countedDays(week, first, today);
  if (!counted) return null;
  const days = await getReportDays(userId, counted.from, counted.to);
  if (!days.some(day => day.share > 0)) return null;
  const done = new Map(days.map(day => [day.key, Boolean(day.at)]));
  return { ...week, ...reportedIn(days, counted.from, counted.to), popup: !view, days: Array.from({ length: 7 }, (_, index) => done.get(shiftDate(week.from, index)) ?? null) };
}

/** Closing the pop-up keeps it from coming back on any device; opening the card also takes its row off Home. */
export async function saveReportCardView(userId: string, opened: boolean) {
  const weekStart = lastWeek(lagosToday()).from;
  await db.insert(s.reportCardViews).values({ userId, weekStart, openedAt: opened ? new Date() : null }).onConflictDoNothing();
  if (opened) await db.update(s.reportCardViews).set({ openedAt: sql`now()` }).where(and(own(userId, weekStart), isNull(s.reportCardViews.openedAt)));
}
