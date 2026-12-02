import "server-only";

import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";

/**
 * The episodes someone picked for their own podcast journey, for the Podcast page.
 * The podcast-only "After SOGP" page that also wrote here was retired on 2 December
 * 2026 (user): SOGP is all three paths, so what's next is chosen on the path page.
 */
export async function getOwnJourneyGuids(userId: string): Promise<string[]> {
  try {
    const rows = await db.select({ guid: s.podcastJourneyEpisodes.episodeGuid }).from(s.podcastJourneyEpisodes)
      .where(eq(s.podcastJourneyEpisodes.userId, userId)).orderBy(asc(s.podcastJourneyEpisodes.position));
    return rows.map(row => row.guid);
  } catch (error) {
    // Postgres "relation does not exist".
    if ((error as { code?: string })?.code === "42P01") return [];
    throw error;
  }
}
