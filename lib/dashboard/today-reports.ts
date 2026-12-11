import "server-only";
import { activityLines } from "@/lib/community/ministry-report";
import { getOwnDailyDeclarations } from "@/lib/db/queries/daily-report-declarations";
import { getDayActivity, listActivitiesForDay } from "@/lib/db/queries/ministry-activities";
import { lagosToday } from "@/lib/sogp/daily-date";
import { homeReportRows } from "./home";

/**
 * A day's three report parts, today's unless another day is given (the past-day page); null when they
 * can't be read, so the row hides rather than misleads.
 */
export async function getTodayReports(userId: string, day = lagosToday()) {
  try {
    const [activities, devotional, declarations] = await Promise.all([listActivitiesForDay(userId, day), getDayActivity(userId, day), getOwnDailyDeclarations(userId, day)]);
    return {
      day,
      // Evangelism and discipleship apart, for You Home (Pastor, 11 December 2026).
      kinds: { evangelism: activities.filter(activity => activity.kind === "outreach").length, discipleship: activities.filter(activity => activity.kind === "follow_up").length },
      rows: homeReportRows({
        devotionalCount: activityLines(devotional).filter(line => line.detail !== null).length,
        ministryCount: activities.filter(activity => activity.kind === "outreach" || activity.kind === "follow_up").length,
        meetingCount: activities.filter(activity => activity.kind !== "outreach" && activity.kind !== "follow_up").length,
        declarations,
      }),
    };
  } catch {
    return null;
  }
}
