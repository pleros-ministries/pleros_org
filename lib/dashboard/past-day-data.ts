import "server-only";

import { MINISTRY_LATE_DAYS } from "@/lib/community/ministry-report";
import { getNaturalAssignmentSummary } from "@/lib/db/queries/natural-assignment";
import { getOnlineMinistry } from "@/lib/db/queries/online-ministry";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getActiveSogpJourney } from "@/lib/db/queries/sogp-journey";
import { getOwnSogpLearning } from "@/lib/db/queries/sogp-learning";
import { lagosToday } from "@/lib/sogp/daily-date";
import { readDayDevotion } from "./day-devotion";
import { getMonthCalendarData } from "./month-data";
import { pastDayEdit, pastDayTasks, type PastDayInput } from "./past-day";
import { getTodayReports } from "./today-reports";
import type { getDashboardViewer } from "./viewer";

/**
 * Everything one earlier day held, for its own page (Pastor, 11 December 2026). Each read degrades on
 * its own: what can't be read is left out rather than shown as missed.
 */
export async function getPastDay(viewer: NonNullable<Awaited<ReturnType<typeof getDashboardViewer>>>, dateKey: string) {
  const userId = viewer.session.user.id;
  const todayKey = lagosToday();
  const enrolled = viewer.capabilities.sogpEnrolled;
  const reporting = Boolean(viewer.capabilities.reporting);

  const [devotion, course, state, journey, reports, online, assignment] = await Promise.all([
    readDayDevotion(userId, dateKey, { plan: false }).catch(() => null),
    enrolled ? getSogpDashboardData(userId).catch(() => null) : Promise.resolve(null),
    enrolled ? getOwnSogpLearning(userId).catch(() => null) : Promise.resolve(null),
    enrolled ? getActiveSogpJourney(userId).catch(() => null) : Promise.resolve(null),
    reporting ? getTodayReports(userId, dateKey) : Promise.resolve(null),
    reporting ? getOnlineMinistry(userId, dateKey).catch(() => null) : Promise.resolve(null),
    reporting ? getNaturalAssignmentSummary(userId, dateKey).catch(() => null) : Promise.resolve(null),
  ]);
  // The day's teaching: the Doctrinal day from the cohort's journey, or the plan's day from the month.
  const track = journey?.days.find(day => day.dateKey === dateKey)?.track ?? null;
  const month = enrolled && !track ? await getMonthCalendarData(userId, { state, course, monthKey: dateKey.slice(0, 7) }).catch(() => null) : null;
  const learning = month?.days[dateKey]?.learning ?? null;

  const input: PastDayInput = {
    prayer: devotion ? { watches: devotion.prayerWatch, otherTimes: devotion.prayerTimes.length } : null,
    bible: devotion ? devotion.bibleDay.logged ? { book: devotion.bibleDay.logged.book, chapter: devotion.bibleDay.logged.chapter } : false : null,
    teaching: track ? { title: track.title, heard: track.audioListened } : learning ? { title: learning.title, heard: learning.done } : null,
    assessment: track ? { done: track.assessmentComplete } : null,
    reports: reports ? { rows: reports.rows, kinds: reports.kinds } : null,
    online,
    assignment: assignment ? { goals: assignment.goals } : null,
  };
  return { dateKey, todayKey, ...pastDayTasks(input), ...pastDayEdit(dateKey, todayKey, MINISTRY_LATE_DAYS), reporting };
}
