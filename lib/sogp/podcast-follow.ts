/**
 * Following new podcast episodes (user, 27 December 2026): someone hears each day's new episode
 * without picking it. Episodes come out Monday to Saturday, never on Sunday. Pure rules only.
 */
import { mondayOf, shiftDateKey } from "@/lib/notifications/zoned-time";

import { isPodcastGuid, isPodcastPath, type SogpLearningPath } from "./learning-input";
import { partOf, seriesNames, seriesOf } from "./podcast-series";

/** `released` is the Lagos day it came out. */
export type ReleasedEpisode = { guid: string; title: string; duration: string; released?: string };

export type NewToday<T extends ReleasedEpisode = ReleasedEpisode> =
  | { kind: "episode"; episode: T; heard: boolean; /** Out earlier this week and not heard then. */ missed: boolean }
  /** Today's isn't out yet. */
  | { kind: "waiting" }
  /** Nothing came out today, or it's Sunday and the week is heard. */
  | { kind: "none" } | { kind: "sunday" };

const NOON = 12 * 60;
export const isSunday = (dateKey: string) => new Date(`${dateKey}T00:00:00.000Z`).getUTCDay() === 0;
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const weekdayOf = (dateKey: string) => weekday.format(new Date(`${dateKey}T00:00:00.000Z`));

/** The day they began following, on the podcast path; null when they don't. */
export function followingSince(state: { path: SogpLearningPath | null | undefined; followsNewSince?: string | null } | null | undefined) {
  return state && isPodcastPath(state.path) ? state.followsNewSince ?? null : null;
}

/** Episodes out since they began following, oldest first. */
export function followedEpisodes<T extends ReleasedEpisode>(episodes: readonly T[], since: string): T[] {
  // The feed lists the newest first, so two out on one day keep their order once reversed.
  return episodes.filter(episode => isPodcastGuid(episode.guid) && Boolean(episode.released) && episode.released! >= since).reverse()
    .sort((a, b) => a.released!.localeCompare(b.released!));
}

/**
 * The new episode to hear today: the day's own, or on Sunday the first missed this week. One heard
 * today stays, ticked, until tomorrow, so marking it never swaps in another (user, 26 December 2026).
 */
export function newEpisodeToday<T extends ReleasedEpisode>({ episodes, since, listened, heardToday, todayKey, minutesNow }: {
  episodes: readonly T[]; since: string; listened: ReadonlySet<string>; heardToday: ReadonlySet<string>; todayKey: string; /** Lagos minutes since midnight. */ minutesNow: number;
}): NewToday<T> {
  const mine = followedEpisodes(episodes, since);
  const todays = mine.filter(episode => episode.released === todayKey);
  if (todays.length) {
    const episode = todays.find(item => !listened.has(item.guid)) ?? todays.at(-1)!;
    return { kind: "episode", episode, heard: listened.has(episode.guid), missed: false };
  }
  if (!isSunday(todayKey)) return { kind: minutesNow < NOON ? "waiting" : "none" };
  const week = mine.filter(episode => episode.released! >= mondayOf(todayKey) && episode.released! < todayKey);
  const episode = week.find(item => heardToday.has(item.guid)) ?? week.find(item => !listened.has(item.guid));
  return episode ? { kind: "episode", episode, heard: listened.has(episode.guid), missed: true } : { kind: "sunday" };
}

/** What to say when there's no new episode to hear. */
export function newTodayNote(today: NewToday): string | null {
  if (today.kind === "waiting") return "Today’s new episode comes out this morning";
  if (today.kind === "none") return "No new episode today";
  return today.kind === "sunday" ? "No new episode on Sundays" : null;
}

/** "00:16:10" as "16 min"; empty when unknown. */
export function minutesLabel(duration: string) {
  const seconds = duration.split(":").map(Number).reduce((total, value) => Number.isFinite(value) ? total * 60 + value : total, 0);
  return seconds ? `${Math.max(1, Math.round(seconds / 60))} min` : "";
}
/** "New today" or "Missed on Friday". */
export const newEpisodeLabel = (today: Extract<NewToday, { kind: "episode" }>) => today.missed ? `Missed on ${weekdayOf(today.episode.released!)}` : "New today";
export const newEpisodeHref = (guid: string) => `/dashboard/sogp/listen?episode=${encodeURIComponent(guid)}`;

export type FollowedDay = { dateKey: string; episode: { guid: string; title: string; part: string } | null; heard: boolean };

/** This week's new episodes, Monday to Saturday, from the day they began following; a day to come has no episode yet. */
export function followedWeek({ episodes, since, listened, todayKey }: { episodes: readonly ReleasedEpisode[]; since: string; listened: ReadonlySet<string>; todayKey: string }): FollowedDay[] {
  const monday = mondayOf(todayKey), mine = followedEpisodes(episodes, since);
  return Array.from({ length: 7 }, (_, index) => shiftDateKey(monday, index)).flatMap((dateKey): FollowedDay[] => {
    if (dateKey < since) return [];
    const out = mine.filter(episode => episode.released === dateKey);
    if (out.length) return out.map(({ guid, title }) => ({ dateKey, episode: { guid, title: seriesOf(title) ?? title, part: seriesOf(title) ? partOf(title) : "" }, heard: listened.has(guid) }));
    return dateKey >= todayKey && !isSunday(dateKey) ? [{ dateKey, episode: null, heard: false }] : [];
  });
}

/** What someone chose, in one line: "New episodes · Faith Stand". */
export function podcastChoiceLine(following: boolean, remainingTitles: readonly string[]) {
  return [following ? "New episodes" : null, remainingTitles.length ? seriesNames(remainingTitles) : null].filter(Boolean).join(" · ");
}
