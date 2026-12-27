import { doctrinalOrder } from "@/lib/sogp/doctrinal-order";
import "server-only";

import { getLearningCatalogue } from "@/lib/db/queries/learning-catalogue";
import { getMonthActivityRows } from "@/lib/db/queries/month-activity";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { monthWindow, type MonthWindow } from "@/lib/leaderboard/monthly";
import { buildMonthPlan, type MonthActivity, type MonthItem, type MonthPlan } from "@/lib/learning/month-calendar";
import { lagosToday } from "@/lib/sogp/daily-date";
import { isPlanPath, isPodcastPath, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { followingSince } from "@/lib/sogp/podcast-follow";
import { readPodcastPlan } from "@/lib/sogp/podcast-plan";
import { videoOf, watchHref } from "@/lib/sogp/video-series";
import type { SogpDashboardData } from "@/lib/sogp/types";

export type MonthCalendarData = MonthPlan & {
  month: MonthWindow;
  /** The saved path; null before one is chosen. */
  path: SogpLearningPath | null;
  todayKey: string;
  /** Podcast or Personalised: learning is listening. */
  podcast: boolean;
  /** The 5:30 am Prayer Watch is ticked for today. */
  morningPrayedToday: boolean;
  /** One plan day holds this many items (two at 30 minutes a day). */
  perDay: number;
  /** Planned items left in your path, today's included. */
  itemsLeft: number;
  /** A month before this one: what you did, with no plan laid over it. */
  past: boolean;
  /** The months either side you can step to ("2026-10"), or null at either end. */
  prevKey: string | null;
  nextKey: string | null;
};

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;
const shiftMonth = (key: string, by: number) => {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1 + by, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
};
const lastDay = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return `${key}-${String(new Date(Date.UTC(year!, month!, 0)).getUTCDate()).padStart(2, "0")}`;
};

/**
 * The month to show (user, 10 December 2026: step back to earlier months): a
 * "2026-10" from the address when it falls between the month you started and
 * this one, otherwise this month.
 */
export function pickMonth(requested: string | undefined, todayKey: string, firstKey: string | null): string {
  const current = todayKey.slice(0, 7);
  if (!requested || !MONTH_KEY.test(requested) || requested > current) return current;
  return firstKey && requested < firstKey ? current : requested;
}

type Catalogue = Map<string, { title: string; series?: string }>;
const PART = /^(.*?)\s*\((Part\s+\d+)\)\s*$/i;

/** "The Reality of God’s Purpose" / "Part 3"; a Library teaching keeps its own title. */
function episodeItem(guid: string, catalogue: Catalogue): MonthItem {
  const video = videoOf(guid);
  if (video) return { title: video.title, meta: video.series, href: watchHref(guid) };
  const entry = catalogue.get(guid);
  if (guid.startsWith("teaching:")) return { title: entry?.title ?? "Teaching", meta: entry?.series ?? "From the Library" };
  const match = PART.exec(entry?.title ?? "");
  return match ? { title: match[1]!, meta: match[2]! } : { title: entry?.title ?? "Episode", meta: "Podcast" };
}

/** A plan day of one or two episodes: "Part 3 and Part 4" under the first one's series. */
function planDayItem(guids: readonly string[], catalogue: Catalogue, href: string): MonthItem {
  const items = guids.map(guid => episodeItem(guid, catalogue));
  // Videos in a series have their own titles, so two a day are named one after the other.
  if (items[0]!.href) return { title: items.map(item => item.title).join(" and "), meta: [...new Set(items.map(item => item.meta))].join(" and "), href: items[0]!.href };
  return { title: items[0]!.title, meta: items.map(item => item.meta).join(" and "), href };
}

/**
 * The shared month for one SOGP learner (Pastor, 25 November 2026): what they
 * did each day so far, and their path's next days laid out from today to the
 * month's end. Progress stays individual; only the calendar is shared.
 */
export async function getMonthCalendarData(userId: string, { state, course, monthKey }: { state: SogpLearningState | null; course: SogpDashboardData | null; monthKey?: string }): Promise<MonthCalendarData> {
  const todayKey = lagosToday();
  const firstKey = firstMonthKey(course);
  const shown = pickMonth(monthKey, todayKey, firstKey);
  const past = shown < todayKey.slice(0, 7);
  // A past month is seen from its last day: every day in it has happened.
  const month = monthWindow(past ? lastDay(shown) : todayKey);
  const plan = isPlanPath(state?.path) ? state?.plan ?? null : null;
  const [rows, catalogue] = await Promise.all([
    getMonthActivityRows(userId, month.startKey, past ? lastDay(shown) : todayKey),
    getLearningCatalogue().then(list => new Map(list.map(row => [row.guid, row])) as Catalogue).catch(() => new Map() as Catalogue),
  ]);

  const trackByLesson = new Map((course?.tracks ?? []).map(track => [track.lesson.id, track]));
  const learnt: MonthActivity["learnt"] = {};
  const add = (dateKey: string, item: MonthItem) => { (learnt[dateKey] ??= []).push(item); };
  for (const row of rows.episodes) add(row.dateKey, episodeItem(row.guid, catalogue));
  for (const row of rows.lessons) {
    const track = trackByLesson.get(row.lessonId);
    add(row.dateKey, { title: row.title, meta: track?.dayNumber ? `Level ${track.curriculumLevel} · track ${track.dayNumber}` : "SOGP", href: track?.dayNumber ? `/dashboard/sogp/course/day/${track.dayNumber}` : null });
  }
  for (const row of rows.preparation) add(row.dateKey, { title: "Pre-SOGP", meta: row.label });

  // Your path's unfinished days, in order: plan days on Podcast and
  // Personalised, the tracks still to finish on the Doctrinal path.
  let items: MonthItem[] = [];
  if (past) {
    // Nothing is laid over a month that's over.
  } else if (plan) {
    const read = readPodcastPlan(plan, { listenedEpisodeGuids: new Set(state!.progress.listenedEpisodeGuids), playbackPositionSeconds: new Map() });
    items = read.days.filter(day => !day.complete).map(day => planDayItem(day.episodes.filter(episode => !episode.listened).map(episode => episode.episodeGuid), catalogue, `/dashboard/sogp/listen?day=${day.dayNumber}`));
  } else if (state?.path === "traditional" || (!state?.revision && course?.tracks.some(track => track.completed))) {
    // The order taken: the learner's own picks, or Level 1, 2 then 3 (PPC levels, 3 December 2026).
    items = doctrinalOrder((course?.tracks ?? []).filter(track => track.lesson.status === "published"), state)
      .filter(track => !track.completed)
      .map(track => ({ title: track.lesson.title, meta: `Level ${track.curriculumLevel} · track ${track.dayNumber}`, href: `/dashboard/sogp/course/day/${track.dayNumber}` }));
  }

  const built = buildMonthPlan({ monthKey: month.key, todayKey, activity: { learnt, prayer: rows.prayer, bible: rows.bible }, plan: items,
    todayOpen: Boolean(plan && followingSince(state) && !rows.episodes.some(row => row.dateKey === todayKey && plan.episodeGuids.includes(row.guid))) });
  return {
    ...built,
    month,
    path: state?.revision ? state.path : course?.tracks.some(track => track.completed) ? "traditional" : null,
    todayKey,
    podcast: Boolean(plan && isPodcastPath(state?.path)) || followingSince(state) !== null,
    morningPrayedToday: rows.morningPrayer.includes(todayKey),
    perDay: plan?.episodesPerDay ?? 1,
    itemsLeft: items.length,
    past,
    prevKey: firstKey && shiftMonth(shown, -1) >= firstKey ? shiftMonth(shown, -1) : null,
    nextKey: past ? shiftMonth(shown, 1) : null,
  };
}

/** The month your SOGP began: the cohort's start. */
function firstMonthKey(course: SogpDashboardData | null): string | null {
  const starts = course?.cohort?.startsAt;
  return starts ? new Date(starts).toISOString().slice(0, 7) : null;
}

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const nextMonthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });

/**
 * One line on what follows this month: the days carrying into next month, or
 * the day the plan ends, then what the path leads to.
 */
export function monthCarryNote(data: Pick<MonthCalendarData, "carried" | "finishKey" | "month" | "path">) {
  if (!data.finishKey) return null;
  const [year, month] = data.month.key.split("-").map(Number);
  const next = nextMonthName.format(new Date(Date.UTC(year!, month!, 1)));
  const lead = data.carried ? `${data.carried} ${data.carried === 1 ? "day carries" : "days carry"} into ${next}, ending ${dayMonth.format(new Date(`${data.finishKey}T00:00:00.000Z`))}.` : `Your learning plan ends on ${dayMonth.format(new Date(`${data.finishKey}T00:00:00.000Z`))}.`;
  return lead;
}
