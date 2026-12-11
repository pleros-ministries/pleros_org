import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { normalisePlatforms } from "@/lib/community/online-ministry";

/** Where someone shared the word online on a day; empty when nothing was reported. */
export async function getOnlineMinistry(userId: string, dateKey: string): Promise<string[]> {
  const [row] = await db.select({ platforms: schema.onlineMinistryShares.platforms }).from(schema.onlineMinistryShares)
    .where(and(eq(schema.onlineMinistryShares.userId, userId), eq(schema.onlineMinistryShares.shareDate, dateKey))).limit(1);
  return normalisePlatforms(row?.platforms ?? []);
}

/** Saves the day's places; none clears the day. */
export async function setOnlineMinistry(userId: string, dateKey: string, platforms: string[]): Promise<string[]> {
  const chosen = normalisePlatforms(platforms);
  if (!chosen.length) {
    await db.delete(schema.onlineMinistryShares).where(and(eq(schema.onlineMinistryShares.userId, userId), eq(schema.onlineMinistryShares.shareDate, dateKey)));
    return [];
  }
  await db.insert(schema.onlineMinistryShares).values({ userId, shareDate: dateKey, platforms: chosen })
    .onConflictDoUpdate({ target: [schema.onlineMinistryShares.userId, schema.onlineMinistryShares.shareDate], set: { platforms: chosen, updatedAt: sql`now()` } });
  return chosen;
}
