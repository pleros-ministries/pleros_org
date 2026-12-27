import "server-only";

import { and, count, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { hasAdvancedSogpInterest } from "@/lib/db/queries/advanced-sogp-interest";
import * as s from "@/lib/db/schema";
import { getAppInstalledAt } from "@/lib/db/queries/app-install";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getHomeDiscipleshipSummary } from "@/lib/db/queries/sogp-discipleship";
import { getActiveSogpJourney } from "@/lib/db/queries/sogp-journey";
import { getLearningCatalogue } from "@/lib/db/queries/learning-catalogue";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { lagosToday } from "@/lib/sogp/daily-date";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import { learningResume, type LearningEpisode } from "@/lib/sogp/learning-view";
import { isPlanPath, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { listEpisodesHeardOn } from "@/lib/db/queries/month-activity";
import { followedWeek, followingSince, minutesLabel, newEpisodeHref, newEpisodeLabel, newEpisodeToday, newTodayNote, podcastChoiceLine } from "@/lib/sogp/podcast-follow";
import { partOf, seriesOf } from "@/lib/sogp/podcast-series";
import { lagosMinutes } from "./home-tasks";
import { monthWindow } from "@/lib/leaderboard/monthly";

import { cohortWeekLabel, homeSogpToday } from "./home";
import { doctrinalOrder } from "@/lib/sogp/doctrinal-order";
import { getMonthCalendarData, monthCarryNote } from "./month-data";

const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const opensFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Africa/Lagos" });

export type LearningHubData = {
  /** null before the learner has chosen a path. */
  path: SogpLearningPath | null;
  paceLabel: string;
  /** On the podcast path, what they chose: "New episodes · Faith Stand". */
  listening?: string | null;
  /** Following new episodes: this week's, Monday to Saturday; days to come have no link. */
  newEpisodes?: Array<{ weekday: string; day: string; today: boolean; title: string; meta: string; href: string | null; heard: boolean }> | null;
  state: "start" | "preparing" | "active" | "completed" | "withdrawn";
  cohortTitle: string | null;
  weekLabel: string | null;
  card: { eyebrow: string; title: string; progress: string; done: number; total: number; href: string; action: string; level: number };
  /** Lessons from earlier days not yet done. Optional: today's lesson is never blocked by them. */
  catchUp: { count: number; days: string[]; href: string } | null;
  review: { title: string; when: string } | null;
  certificate: { available: boolean };
  discipler: { firstName: string } | null;
  doneCount: number;
  /** The four levels on the traditional path, for the SOGP page (Pastor, 21 October); empty on the podcast path. */
  levels: Array<{ level: number; title: string; done: number; total: number; state: "done" | "now" | "later"; opens: string | null }>;
  /** The learner asked to hear when Advanced SOGP opens (migration 0065). */
  advancedInterest: boolean;
  /**
   * What's next (user, 2 December 2026): `finished` once every level or a plan is done;
   * the next learning is another path, chosen on the path page.
   */
  next: { canChoose: boolean; finished: boolean };
  /** A plan path chosen but its plan not built yet: the card asks for it, and nothing else does. */
  planless: boolean;
  /**
   * The rest of this month on Learning (user, 27 November): the next few days
   * in words, no counts strip. Null before a path or while a plan is unbuilt.
   */
  month: LearningMonth | null;
  /** The learning path, Welcome Pack → Pre-SOGP → SOGP (Pastor review, 18 October). */
  journey: {
    welcomePackDone: boolean;
    preSogp: { done: number; total: number };
    /** The shared month's name, for the SOGP page's link to it (Pastor, 25 November 2026). */
    month: string;
    /** Days left in the calendar month, for the line under Learning's title. */
    daysLeft: number;
    prayerToday: boolean | null;
  };
};

export type LearningMonth = {
  /** "November" */
  name: string;
  daysLeft: number;
  /** Each day as a calendar tile: "Sat" over "28"; today is marked. */
  rows: Array<{ weekday: string; day: string; today: boolean; title: string; meta: string; href: string | null }>;
  note: string | null;
  empty: string | null;
};
/** "Fri 28 Nov" */
const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Africa/Lagos" });
const addDays = (key: string, days: number) => new Date(new Date(`${key}T12:00:00.000Z`).getTime() + days * 86_400_000);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Pre-SOGP days done and published for the learner's enrolment in this cohort. */
async function preSogpCounts(userId: string, cohortId: number) {
  const [enrollment] = await db.select({ id: s.sogpEnrollments.id }).from(s.sogpEnrollments)
    .where(and(eq(s.sogpEnrollments.userId, userId), eq(s.sogpEnrollments.cohortId, cohortId))).limit(1);
  if (!enrollment) return { done: 0, total: 0 };
  const [[done], [total]] = await Promise.all([
    db.select({ n: count() }).from(s.sogpPreparationCompletions).where(eq(s.sogpPreparationCompletions.enrollmentId, enrollment.id)),
    db.select({ n: count() }).from(s.sogpPreparationDays).where(eq(s.sogpPreparationDays.cohortId, cohortId)),
  ]);
  return { done: done?.n ?? 0, total: total?.n ?? 0 };
}

/**
 * Read-only projection for My learning, built from the same reads as the You
 * home. `state` is the learner's saved path and plan, already loaded by the
 * page: reading it again would queue behind the same per-learner lock.
 */
export async function getLearningHubData(userId: string, state: SogpLearningState | null): Promise<LearningHubData | null> {
  const day = lagosToday();
  // Reads that need nothing else start at once (speed, 2 December 2026).
  const welcomePackRead = getAppInstalledAt(userId).then(at => at !== null).catch(() => false);
  const since = followingSince(state);
  const catalogueRead = isPlanPath(state?.path) && (state?.plan || since) ? getLearningCatalogue().catch(() => []) : Promise.resolve([]);
  const heardTodayRead = since ? listEpisodesHeardOn(userId, day).catch(() => []) : Promise.resolve([]);
  // Certification facts are left to the readiness page: they repeat every read below.
  const [course, journey, group, advancedInterest] = await Promise.all([
    getSogpDashboardData(userId),
    getActiveSogpJourney(userId).catch(() => null),
    getHomeDiscipleshipSummary(userId).catch(() => ({ kind: "none" as const })),
    hasAdvancedSogpInterest(userId).catch(() => false),
  ]);
  if (!course) return null;
  // The month needs only the course and path, so it starts now, alongside the rest.
  const earlyPath = state?.revision ? state.path : course.tracks.some(track => track.completed) ? "traditional" : null;
  const monthRead = earlyPath && !(isPlanPath(earlyPath) && !state?.plan && !since) ? getMonthCalendarData(userId, { state, course }).catch(() => null) : Promise.resolve(null);
  const [welcomePackDone, preSogp] = await Promise.all([
    welcomePackRead,
    preSogpCounts(userId, course.cohort.id).catch(() => ({ done: 0, total: 0 })),
  ]);

  const podcast = Boolean(isPlanPath(state?.path) && (state?.plan || since));
  const path = state?.revision ? state.path : course.tracks.some(track => track.completed) ? "traditional" : null;
  // A plan path saved before its plan is built (user, 24 November).
  const planless = isPlanPath(path) && !state?.plan && !since;
  const paceLabel = isPlanPath(path) && !state?.plan ? "Podcast" : path === "podcast_two" ? "30 min a day · Podcast" : path === "podcast_one" ? "15 min a day · Podcast" : "1 hr a day · Doctrinal path";
  // Cohort status isn't kept current, so the cohort's own dates decide the phase.
  const now = Date.now();
  const starts = new Date(course.cohort.startsAt).getTime();
  const ends = new Date(course.cohort.endsAt).getTime();
  // No path yet asks for one first, whatever the cohort's dates (fix 1, 17 November walkthrough).
  const learnerState = course.learnerState === "withdrawn" ? "withdrawn"
    : !path ? "start"
    : course.learnerState === "completed" || now > ends ? "completed"
    : now < starts ? "preparing"
    : "active";

  const published = course.tracks.filter((track): track is typeof track & { dayNumber: number } => track.lesson.status === "published" && track.dayNumber != null);
  const doneCount = published.filter(track => track.completed).length;
  // The Doctrinal path in the order it's taken: the learner's own picks, or Level 1, 2 then 3
  // (PPC levels, 3 December 2026). The card counts that order; the certificate counts every track.
  const ordered = doctrinalOrder(published, state);
  const orderedDone = ordered.filter(track => track.completed).length;
  const next = ordered.find(track => track.accessible && !track.completed) ?? null;
  const today = journey ? homeSogpToday(journey.days, day, podcast ? null : undefined) : null;

  let card: LearningHubData["card"];
  const unit = "episode";
  const catalogue = podcast ? new Map((await catalogueRead).map(row => [row.guid, row])) : new Map<string, LearningEpisode>();
  const heardGuids = new Set(state?.progress.listenedEpisodeGuids ?? []);
  const newToday = since ? newEpisodeToday({ episodes: [...catalogue.values()], since, listened: heardGuids, heardToday: new Set(await heardTodayRead), todayKey: day, minutesNow: lagosMinutes() }) : null;
  if (planless) {
    card = { eyebrow: "Podcast", title: "Choose what to listen to", progress: "New episodes, past ones, or both", done: 0, total: 0, href: "/dashboard/sogp/path?open=podcast", action: "Choose episodes", level: 1 };
  } else if (podcast && newToday?.kind === "episode" && !newToday.heard) {
    // The new episode first, then the plan's own day (user, 27 December 2026).
    const { episode } = newToday;
    card = { eyebrow: newEpisodeLabel(newToday), title: seriesOf(episode.title) ?? episode.title, progress: [seriesOf(episode.title) ? partOf(episode.title) : null, minutesLabel(episode.duration)].filter(Boolean).join(" · "), done: 0, total: 0, href: newEpisodeHref(episode.guid), action: "Listen now", level: 1 };
  } else if (podcast && since && !learningResume(state)) {
    card = { eyebrow: "Up to date", title: newToday && newTodayNote(newToday) || "You’ve heard today’s episode", progress: "Every episode is in the podcast library", done: 0, total: 0, href: "/dashboard/podcast", action: "See every episode", level: 1 };
  } else if (podcast) {
    const waiting = learningResume(state);
    const first = waiting ? catalogue.get(waiting.episodeGuids[0]!)?.title ?? "Your podcast plan" : "";
    const listened = state!.progress.listenedEpisodeGuids.length;
    const planned = new Set([...state!.plan!.episodeGuids, ...state!.plan!.historyEpisodeGuids]).size;
    card = waiting
      ? { eyebrow: `Episode ${Math.min(planned, listened + 1)} of ${planned}`, title: first.replace(/\s*\(Part\s+\d+\)\s*$/i, ""), progress: `${waiting.listened} of ${waiting.total} ${waiting.total === 1 ? "episode" : "episodes"} today · ${listened} of ${planned} in your plan`, done: listened, total: planned, href: `/dashboard/sogp/listen?day=${waiting.dayNumber}`, action: "Listen now", level: 1 }
      : { eyebrow: "Plan complete", title: "Choose what’s next", progress: `${plural(listened, unit)} listened`, done: listened, total: planned, href: "/dashboard/sogp/path", action: "Choose what’s next", level: 1 };
  } else {
    const track = next ?? ordered.at(-1) ?? null;
    const position = track ? ordered.indexOf(track) + 1 : 0;
    const level = track?.curriculumLevel ?? 1;
    card = track
      ? { // The track's level names where you are; the count runs across the whole path.
      eyebrow: `Level ${level}`, title: track.lesson.title, progress: `Track ${position} of ${ordered.length} · ${orderedDone} done`, done: orderedDone, total: ordered.length, href: `/dashboard/sogp/course/day/${track.dayNumber}`, action: next ? `Resume track ${position}` : "Review your last track", level }
      : { eyebrow: "Doctrinal path", title: "Your teachings open soon", progress: "Nothing released yet", done: 0, total: 0, href: "/dashboard/sogp/month", action: "Open this month", level: 1 };
  }

  // Missed earlier days with an open, unfinished teaching. Never blocks today.
  const missed = !podcast && journey ? journey.days.filter(row => row.dateKey < day && row.track?.accessible && !row.track.assessmentComplete) : [];
  const catchUp = missed.length ? {
    count: missed.length,
    days: missed.slice(-3).map(row => weekdayFormat.format(new Date(`${row.dateKey}T00:00:00.000Z`))),
    href: `/dashboard/sogp/course/day/${missed[0]!.track!.dayNumber}`,
  } : null;

  const levels = podcast ? [] : SOGP_LEVELS.map(definition => {
    const tracks = published.filter(track => track.curriculumLevel === definition.level);
    const done = tracks.filter(track => track.completed).length;
    const firstRelease = tracks.map(track => new Date(track.releaseAt).getTime()).sort((a, b) => a - b)[0];
    const state: "done" | "now" | "later" = tracks.length && done === tracks.length ? "done" : tracks.some(track => track.accessible) ? "now" : "later";
    return { level: definition.level, title: definition.title, done, total: tracks.length || definition.tracks.length, state, opens: state === "later" && firstRelease ? opensFormat.format(new Date(firstRelease)) : null };
  });

  // The shared month (Pastor, 25 November 2026): your next days, dated, then one line on what follows.
  let month: LearningMonth | null = null;
  if (path && !planless) {
    const data = await monthRead;
    const window = data?.month ?? monthWindow(day);
    month = {
      name: window.name,
      daysLeft: window.daysLeft,
      rows: (data?.rest ?? []).slice(0, 3).map(({ dateKey, item }) => ({ weekday: weekdayShort.format(addDays(dateKey, 0)), day: String(Number(dateKey.slice(8))), today: dateKey === day, title: item.title, meta: item.meta, href: item.href ?? null })),
      note: (data ? monthCarryNote(data) : null) ?? (path === "traditional" ? "A track a day, with a group review at the end of each level." : null),
      empty: data?.rest.length ? null : since ? "A new episode comes out each day, Monday to Saturday." : podcast ? "Your plan is done. Choose what’s next." : `Nothing left to learn in ${window.name}.`,
    };
  }

  // Finished: every track in the order taken (all levels, or every pick), or a plan path done.
  const finishedSogp = (!podcast && ordered.length > 0 && orderedDone >= ordered.length) || (podcast && card.eyebrow === "Plan complete");
  const canChooseNext = learnerState !== "withdrawn" && (finishedSogp || learnerState === "completed");

  const remaining = (state?.plan?.episodeGuids ?? []).filter(guid => !heardGuids.has(guid)).flatMap(guid => catalogue.get(guid)?.title ?? []);
  const newEpisodes = since ? followedWeek({ episodes: [...catalogue.values()], since, listened: heardGuids, todayKey: day }).map(({ dateKey, episode, heard }) => ({
    weekday: weekdayShort.format(addDays(dateKey, 0)), day: String(Number(dateKey.slice(8))), today: dateKey === day,
    title: episode?.title ?? "New episode", meta: episode ? [episode.part, heard ? "Heard" : dateKey === day ? "New today" : "Not heard yet"].filter(Boolean).join(" · ") : dateKey === day ? newToday && newTodayNote(newToday) || "" : "Still to come",
    href: episode ? newEpisodeHref(episode.guid) : null, heard,
  })) : null;

  return {
    path,
    paceLabel,
    listening: podcast ? podcastChoiceLine(Boolean(since), remaining) || null : null,
    newEpisodes: newEpisodes?.length ? newEpisodes : null,
    state: learnerState,
    cohortTitle: course.cohort.title ?? null,
    weekLabel: journey ? cohortWeekLabel(journey.cohort.startsAt, journey.cohort.endsAt, day) : null,
    card,
    catchUp,
    review: today?.review ? { title: today.review.title, when: today.review.when } : null,
    certificate: { available: Boolean(course.certificate && !course.certificate.revokedAt) },
    discipler: group.kind === "member" ? { firstName: group.leaderFirstName } : null,
    doneCount,
    levels,
    advancedInterest,
    next: { canChoose: canChooseNext, finished: finishedSogp },
    planless,
    month,
    journey: {
      welcomePackDone,
      preSogp,
      month: monthWindow(day).name,
      daysLeft: monthWindow(day).daysLeft,
      prayerToday: journey ? journey.days.find(row => row.dateKey === day)?.prayerWatchComplete ?? null : null,
    },
  };
}
