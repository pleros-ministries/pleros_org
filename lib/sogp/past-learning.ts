import { SOGP_LEVELS } from "@/lib/sogp/curriculum";

export type PastTrack = {
  level: number;
  order: number;
  dayNumber: number;
  title: string;
  listened: boolean;
  /** The Lagos day it was first heard, when we know it. */
  listenedOn: string | null;
  quiz: number | null;
  open: boolean;
};

export type PastLevel = {
  level: number;
  title: string;
  done: number;
  total: number;
  /** The day the last teaching was heard, once all are. */
  finishedOn: string | null;
  tracks: Array<PastTrack & { position: number }>;
};

export type PastMonth = { key: string; name: string; daysLearnt: number };

export type PastLearning = {
  levels: PastLevel[];
  podcast: { episodes: number; firstOn: string | null; lastOn: string | null };
  videos: { watched: number; firstOn: string | null; lastOn: string | null };
  months: PastMonth[];
};

const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });

/**
 * History, by what you completed and by month (user, 10 December 2026): each
 * Doctrinal level you've begun with its teachings in order, the podcast
 * episodes you've heard, and every month from your cohort's start to now,
 * newest first, with the days you learnt in it.
 */
export function pastLearning({ todayKey, startKey, tracks, episodeDays, videoDays = [], otherDays = [] }: {
  todayKey: string;
  startKey: string;
  tracks: readonly PastTrack[];
  episodeDays: readonly string[];
  /** The day each video was watched. */
  videoDays?: readonly string[];
  /** Other days that count as learnt on the calendar: quizzes, written answers, Pre-SOGP. */
  otherDays?: readonly string[];
}): PastLearning {
  const levels: PastLevel[] = SOGP_LEVELS.flatMap(definition => {
    const own = tracks.filter(track => track.level === definition.level).sort((a, b) => a.order - b.order);
    const done = own.filter(track => track.listened).length;
    if (!done) return [];
    const days = own.map(track => track.listenedOn).filter((day): day is string => Boolean(day)).sort();
    return [{
      level: definition.level,
      title: definition.title,
      done,
      total: own.length,
      finishedOn: done === own.length ? days.at(-1) ?? null : null,
      tracks: own.map((track, index) => ({ ...track, position: index + 1 })),
    }];
  });

  const episodes = [...episodeDays].sort(), videos = [...videoDays].sort();
  const learnt = new Set([...episodes, ...videos, ...otherDays, ...tracks.flatMap(track => track.listenedOn ? [track.listenedOn] : [])]);
  const months: PastMonth[] = [];
  // The month page steps back as far as the cohort's start, so History lists the same months.
  const first = startKey.slice(0, 7);
  for (let key = todayKey.slice(0, 7); key >= first; key = previousMonth(key)) {
    months.push({ key, name: monthName.format(new Date(`${key}-01T00:00:00.000Z`)), daysLearnt: [...learnt].filter(day => day.startsWith(key)).length });
  }

  return { levels, podcast: { episodes: episodes.length, firstOn: episodes[0] ?? null, lastOn: episodes.at(-1) ?? null }, videos: { watched: videos.length, firstOn: videos[0] ?? null, lastOn: videos.at(-1) ?? null }, months };
}

function previousMonth(key: string) {
  const [year, month] = key.split("-").map(Number);
  return month === 1 ? `${year! - 1}-12` : `${year}-${String(month! - 1).padStart(2, "0")}`;
}
