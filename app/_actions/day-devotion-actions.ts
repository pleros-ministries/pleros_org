"use server";

import { getCommunityContext } from "@/lib/community/context";
import { canReportFor } from "@/lib/community/ministry-report";
import { canAccessReporting } from "@/lib/community/reporting-access";
import { getDashboardActionSession } from "@/lib/dashboard-action-session";
import { readDayDevotion, type DayDevotion } from "@/lib/dashboard/day-devotion";
import { isValidPrayerWatchDateKey, toDateKey } from "@/lib/prayer-watch";
import { lagosToday } from "@/lib/sogp/daily-date";

/**
 * One day's Prayer Watch and Bible reading, your own only, so Home's calendar
 * can open the same sheets My reports uses (user, 2 December 2026).
 */
export async function getDayDevotionAction(dateKey: string): Promise<DayDevotion | null> {
  const session = await getDashboardActionSession();
  if (!session || !isValidPrayerWatchDateKey(dateKey, toDateKey(new Date()))) return null;
  const ctx = await getCommunityContext().catch(() => null);
  const reports = Boolean(ctx && await canAccessReporting(ctx).catch(() => false));
  return readDayDevotion(session.user.id, dateKey, { plan: reports && canReportFor(dateKey, lagosToday()) });
}
