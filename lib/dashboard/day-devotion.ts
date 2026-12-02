import "server-only";

import { getDayActivity } from "@/lib/db/queries/ministry-activities";
import { listPrayerOtherTimes } from "@/lib/db/queries/prayer-watch";
import { getBibleDay, type BibleDay } from "@/lib/db/queries/report-popups";

export type DayDevotion = { prayerWatch: string[]; prayerTimes: string[]; bibleDay: BibleDay };

/**
 * One person's Prayer Watch and Bible reading for a day, as the report sheets need them.
 * The Bible plan saves through My reports, so it's offered only to people who report,
 * on a day My reports still takes; everyone else gets the plain Bible log.
 */
export async function readDayDevotion(userId: string, dateKey: string, { plan }: { plan: boolean }): Promise<DayDevotion> {
  const [day, prayerTimes] = await Promise.all([getDayActivity(userId, dateKey), listPrayerOtherTimes(userId, dateKey).catch(() => [] as string[])]);
  const plain: BibleDay = { plan: null, reading: null, logged: day.bible };
  const bibleDay = plan ? await getBibleDay(userId, dateKey, day.bible).catch(() => plain) : plain;
  return { prayerWatch: day.prayerWatch, prayerTimes, bibleDay };
}
