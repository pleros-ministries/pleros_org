import { eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";

import * as schema from "../schema";

const preferences = schema.learnerNotificationPreferences;

/** When the learner first recorded Pleros as installed on some device, or null. */
export async function getAppInstalledAt(userId: string): Promise<Date | null> {
  const [row] = await db
    .select({ appInstalledAt: preferences.appInstalledAt })
    .from(preferences)
    .where(eq(preferences.userId, userId))
    .limit(1);
  return row?.appInstalledAt ?? null;
}

/** Records that the learner has Pleros installed on some device. */
export async function markAppInstalled(userId: string) {
  const now = new Date();
  await db
    .insert(preferences)
    .values({ userId, appInstalledAt: now })
    .onConflictDoUpdate({
      target: preferences.userId,
      set: {
        // Keep the first time it was recorded.
        appInstalledAt: sql`COALESCE(${preferences.appInstalledAt}, now())`,
        updatedAt: now,
      },
    });
}
