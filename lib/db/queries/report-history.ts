import "server-only";

import { and, eq, gt, gte, isNotNull, lt, lte, min, type AnyColumn } from "drizzle-orm";

import { partLine } from "@/components/community/report/daily-report-sections/model";
import { daysInRange } from "@/lib/community/ministry-report";
import { cardRows, type PeriodFacts } from "@/lib/community/report-card";
import type { ReportDay } from "@/lib/community/report-history";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";
import { enumerateDateKeys, lagosRange, toLagosDateKey } from "@/lib/sogp/daily-participation";

import { dailyReportingEnabled } from "./daily-report-declarations";
import { listActivitiesForUser, type MemberActivity } from "./ministry-activities";
import { getOwnReportWeek } from "./own-report-week";
import { loadFinishedByDay } from "./oversight-reports";

/** The first day someone reported anything on, where their history starts; null before their first report. */
export async function getFirstReportDay(userId: string): Promise<string | null> {
  const [[activity], [declaration]] = await Promise.all([
    db.select({ first: min(s.ministryActivities.activityDate) }).from(s.ministryActivities).where(eq(s.ministryActivities.userId, userId)),
    dailyReportingEnabled() ? db.select({ first: min(s.dailyReportDeclarations.reportDate) }).from(s.dailyReportDeclarations).where(eq(s.dailyReportDeclarations.userId, userId)) : [undefined],
  ]);
  return [activity?.first, declaration?.first].filter((day): day is string => Boolean(day)).sort()[0] ?? null;
}

const SHARE = { complete: 1, partial: .5, missing: 0 } as const;

/** Each day's ring and when its report was finished: My reports' and Oversight's own answers, so all three agree. */
export async function getReportDays(userId: string, from: string, to: string): Promise<ReportDay[]> {
  const keys = enumerateDateKeys(from, to);
  const [states, finished] = await Promise.all([getOwnReportWeek(userId, keys), loadFinishedByDay([userId], keys)]);
  return keys.map(key => ({ key, share: SHARE[states[key] ?? "missing"], at: finished.get(key)?.get(userId) ?? null }));
}

/** Online ministry joined the report on 11 December 2026; earlier days never counted against anyone. */
const ONLINE_SINCE = "2026-12-11";
const WATCHES = new Set(["morning", "afternoon", "evening"]);
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** Everything someone recorded between two days, each with its Lagos day: History's totals and the week's card both read it. */
async function readPeriod(userId: string, from: string, to: string): Promise<Omit<PeriodFacts, "activities"> & { activities: MemberActivity[] }> {
  const { start, end } = lagosRange(from, to);
  const during = (column: AnyColumn) => and(gte(column, start), lt(column, end));
  const between = (column: AnyColumn) => and(gte(column, from), lte(column, to));
  const [activities, prayer, bible, lessons, episodes, teachings, online] = await Promise.all([
    listActivitiesForUser(userId, from, to),
    db.selectDistinct({ day: s.prayerWatchAttendance.attendedDate, session: s.prayerWatchAttendance.session }).from(s.prayerWatchAttendance)
      .where(and(eq(s.prayerWatchAttendance.userId, userId), between(s.prayerWatchAttendance.attendedDate))),
    db.select({ day: s.bibleReadingLogs.readingDate, chapters: s.bibleReadingLogs.chaptersRead }).from(s.bibleReadingLogs)
      .where(and(eq(s.bibleReadingLogs.userId, userId), gt(s.bibleReadingLogs.chaptersRead, 0), between(s.bibleReadingLogs.readingDate))),
    db.select({ at: s.studentProgress.audioListenedAt }).from(s.studentProgress)
      .where(and(eq(s.studentProgress.userId, userId), eq(s.studentProgress.audioListened, true), isNotNull(s.studentProgress.audioListenedAt), during(s.studentProgress.audioListenedAt))),
    db.select({ at: s.podcastListens.listenedAt }).from(s.podcastListens)
      .where(and(eq(s.podcastListens.userId, userId), during(s.podcastListens.listenedAt))),
    // A teaching heard elsewhere; unreadable (migration 0068 missing) leaves it out.
    db.select({ day: s.dailyTeachingReports.reportDate }).from(s.dailyTeachingReports)
      .where(and(eq(s.dailyTeachingReports.userId, userId), between(s.dailyTeachingReports.reportDate))).catch(() => []),
    db.select({ day: s.onlineMinistryShares.shareDate }).from(s.onlineMinistryShares)
      .where(and(eq(s.onlineMinistryShares.userId, userId), between(s.onlineMinistryShares.shareDate))).catch(() => []),
  ]);

  // Shares filled in for just before the report asked for them still show.
  const onlineDays = [...new Set(online.map(row => row.day))].sort();
  return {
    activities, online: onlineDays, onlineSince: [ONLINE_SINCE, ...onlineDays].sort()[0]!,
    prayer: prayer.map(row => ({ day: row.day, watch: WATCHES.has(row.session) })), bible,
    heard: [...new Set([...[...lessons, ...episodes].flatMap(row => row.at ? [toLagosDateKey(row.at)] : []), ...teachings.map(row => row.day)])],
  };
}

/** A week's card: every part of the report against its seven days (Pastor, 29 December 2026). */
export async function getReportCardRows(userId: string, week: { from: string }, counted: { from: string; to: string }) {
  return cardRows(week, counted, await readPeriod(userId, counted.from, counted.to));
}

/** What someone did between two days, a line for each part of the report. */
export async function getReportTotals(userId: string, from: string, to: string): Promise<[string, string][]> {
  const { activities, prayer, bible, heard, online, onlineSince: since } = await readPeriod(userId, from, to);
  const count = daysInRange(from, to);
  const ofDays = (days: number, of = count) => `${days} of ${plural(of, "day")}`;
  const onlineSince = from > since ? from : since;
  const onlineCount = onlineSince > to ? 0 : daysInRange(onlineSince, to);
  const evangelism = activities.filter(row => row.kind === "outreach"), discipleship = activities.filter(row => row.kind === "follow_up");
  const meetings = activities.length - evangelism.length - discipleship.length;
  const chapters = bible.reduce((total, row) => total + row.chapters, 0);
  return [
    ["Prayer Watch", `${prayer.filter(row => row.watch).length} of ${count * 3} watches`],
    ["Bible reading", `${ofDays(new Set(bible.map(row => row.day)).size)}${chapters ? ` · ${plural(chapters, "chapter")}` : ""}`],
    ["Hearing the word", ofDays(heard.length)],
    ...(onlineCount ? [["Online ministry", ofDays(online.length, onlineCount)] as [string, string]] : []),
    ["Evangelism", evangelism.length ? partLine("evangelism", evangelism) : "No one reached"],
    ["Discipleship", discipleship.length ? partLine("discipleship", discipleship) : "No one followed up"],
    ["Meetings", meetings ? plural(meetings, "meeting") : "No meetings"],
  ];
}
