import "server-only";

import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { transactionDb } from "@/lib/db/transaction";
import * as schema from "@/lib/db/schema";
import { normalisePlatforms } from "@/lib/community/online-ministry";

/** Where someone shared the word online on a day; empty when nothing was reported. */
export async function getOnlineMinistry(userId: string, dateKey: string): Promise<string[]> {
  const [row] = await db.select({ platforms: schema.onlineMinistryShares.platforms }).from(schema.onlineMinistryShares)
    .where(and(eq(schema.onlineMinistryShares.userId, userId), eq(schema.onlineMinistryShares.shareDate, dateKey))).limit(1);
  return normalisePlatforms(row?.platforms ?? []);
}

/** Saves the day's places, which takes back an Online ministry No (user, 16 December 2026); none clears the day. */
export async function setOnlineMinistry(userId: string, dateKey: string, platforms: string[]): Promise<string[]> {
  const chosen = normalisePlatforms(platforms);
  if (!chosen.length) {
    await db.delete(schema.onlineMinistryShares).where(and(eq(schema.onlineMinistryShares.userId, userId), eq(schema.onlineMinistryShares.shareDate, dateKey)));
    return [];
  }
  await transactionDb.transaction(async (tx) => {
    await tx.insert(schema.onlineMinistryShares).values({ userId, shareDate: dateKey, platforms: chosen })
      .onConflictDoUpdate({ target: [schema.onlineMinistryShares.userId, schema.onlineMinistryShares.shareDate], set: { platforms: chosen, updatedAt: sql`now()` } });
    await tx.delete(schema.dailyReportNoReasons).where(and(eq(schema.dailyReportNoReasons.userId, userId), eq(schema.dailyReportNoReasons.reportDate, dateKey), eq(schema.dailyReportNoReasons.part, "online")));
  });
  return chosen;
}
