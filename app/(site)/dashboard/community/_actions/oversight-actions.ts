"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/app-session";
import { CommunityError } from "@/lib/community/errors";
import { isDateKey } from "@/lib/community/ministry-report";
import { markOversightUpdateDone } from "@/lib/db/queries/oversight-updates";
import { getOversightPersonDay, markReportSeen, type OversightPersonDay } from "@/lib/db/queries/oversight-reports";
import { lagosToday, shiftDate } from "@/lib/sogp/daily-date";

/** Ticks an Oversight update off, or back on. Only the viewer's own list changes. */
export async function setOversightUpdateDone(key: string, done: boolean) {
  try {
    const session = await getAppSession();
    if (!session) throw new CommunityError("Sign in to update Oversight.");
    await markOversightUpdateDone(session.user.id, key, done);
    revalidatePath("/dashboard/community/oversight", "layout");
    return { ok: true as const };
  } catch (error) {
    if (error instanceof CommunityError) return { ok: false as const, error: error.message };
    throw error;
  }
}

/** Marks someone's submitted report as seen (Pastor, 29 December 2026). The access check runs in the query. */
export async function markReportSeenAction(userId: string, day: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const session = await getAppSession();
    if (!session) throw new CommunityError("Sign in to see reports.");
    const today = lagosToday();
    if (typeof userId !== "string" || !isDateKey(day) || day > today) throw new CommunityError("Choose a day that has passed.");
    await markReportSeen(session.user.id, userId, day);
    revalidatePath("/dashboard/community/oversight", "layout");
    return { ok: true };
  } catch (error) {
    if (error instanceof CommunityError) return { ok: false, error: error.message };
    throw error;
  }
}

/** A person's day for their overseer's sheet. Reads only; the report access check runs in the query. */
export async function getOversightPersonDayAction(userId: string, day: string): Promise<{ ok: true; day: OversightPersonDay } | { ok: false; error: string }> {
  try {
    const session = await getAppSession();
    if (!session) throw new CommunityError("Sign in to see reports.");
    const today = lagosToday();
    if (typeof userId !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today || day < shiftDate(today, -30)) throw new CommunityError("Choose a day in the last month.");
    return { ok: true, day: await getOversightPersonDay(session.user.id, userId, day) };
  } catch (error) {
    if (error instanceof CommunityError) return { ok: false, error: error.message };
    throw error;
  }
}
