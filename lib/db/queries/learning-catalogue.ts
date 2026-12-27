import "server-only";
import { unstable_cache } from "next/cache";

import { fetchAnchorEpisodes } from "@/lib/anchor-rss";
import { and, eq, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { lessons } from "@/lib/db/schema";
import { getAllTeachings } from "@/lib/db/queries/teachings";
import { toLagosDateKey } from "@/lib/sogp/daily-participation";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import { lessonKey, teachingKey } from "@/lib/sogp/learning-input";
import type { LearningEpisode } from "@/lib/sogp/learning-view";

/** "Understanding the Gospel - Mar. 17, 2021" → "Understanding the Gospel". */
export function teachingTitle(title: string) {
  return title.replace(/\s+[-–]\s+[A-Z][a-z]{2,4}\.?\s+\d{1,2},\s+\d{4}\s*$/, "").trim();
}
/** Seconds as "HH:MM:SS", the podcast feed's own duration format; "" when unknown. */
function clock(seconds: number | null) {
  if (!seconds || seconds <= 0) return "";
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = Math.floor(seconds % 60);
  return [h, m, s].map(part => String(part).padStart(2, "0")).join(":");
}

/** The Lagos day an episode came out; undefined when the feed's date can't be read. */
export function releasedOn(pubDate: string) {
  const at = new Date(pubDate);
  return Number.isNaN(at.getTime()) ? undefined : toLagosDateKey(at);
}

/** The Teachings Library as learning items, in Library order. Shares the Library's 60s cache shape. */
export const getLibraryLearningItems = unstable_cache(
  async (): Promise<LearningEpisode[]> => (await getAllTeachings()).map(row => ({
    guid: teachingKey(row.id), title: teachingTitle(row.title), duration: clock(row.duration), audioUrl: row.audioUrl, series: row.series,
  })),
  ["learning-library-items"],
  { revalidate: 60 },
);

/** SOGP's lessons as learning items, by level, for the Personalised path (user, 2 December 2026). */
export const getSogpLessonItems = unstable_cache(
  async (): Promise<LearningEpisode[]> => {
    const rows = await db.select({ id: lessons.id, levelId: lessons.levelId, lessonNumber: lessons.lessonNumber, audioUrl: lessons.audioUrl })
      .from(lessons).where(and(eq(lessons.status, "published"), isNotNull(lessons.audioUrl)));
    const byPlace = new Map(rows.map(row => [`${row.levelId}.${row.lessonNumber}`, row]));
    return SOGP_LEVELS.flatMap(level => level.tracks.flatMap(track => {
      const row = byPlace.get(`${track.sourceLevelId}.${track.sourceLessonNumber}`);
      return row?.audioUrl ? [{ guid: lessonKey(row.id), title: track.title, duration: "", audioUrl: row.audioUrl, series: `Level ${level.level} · ${level.title}` }] : [];
    }));
  },
  ["learning-sogp-lesson-items-ppc-2"],
  { revalidate: 60 },
);

/**
 * Everything a learning plan can hold: podcast episodes and Library teachings
 * (doctrinal journey, migration 0079). Either source failing leaves the other.
 */
export async function getLearningCatalogue(): Promise<LearningEpisode[]> {
  const [episodes, teachings, sogpLessons] = await Promise.all([
    fetchAnchorEpisodes().then(rows => rows.map(({ guid, title, duration, audioUrl, pubDate }) => ({ guid, title, duration, audioUrl, released: releasedOn(pubDate) }))).catch(() => [] as LearningEpisode[]),
    getLibraryLearningItems().catch(() => [] as LearningEpisode[]),
    getSogpLessonItems().catch(() => [] as LearningEpisode[]),
  ]);
  return [...episodes, ...teachings, ...sogpLessons];
}
