"use server";

import { revalidatePath } from "next/cache";

import { getBibleBook } from "@/lib/bible-reading";
import { getDashboardActionSession } from "@/lib/dashboard-action-session";
import { deleteBibleReadingLog, upsertBibleReadingLog } from "@/lib/db/queries/bible-reading";
import {
  addPrayerOtherTime,
  logPrayerWatchAttendance,
  removePrayerOtherTime,
  removePrayerWatchAttendance,
} from "@/lib/db/queries/prayer-watch";
import { isValidPrayerWatchDateKey, toDateKey } from "@/lib/prayer-watch";
import { isLoggablePrayerSession, prayerTimeProblem } from "@/lib/prayer-watch-session";

export type PrayerWatchActionState = {
  error: string | null;
};

export async function togglePrayerWatchAttendanceAction(
  _previousState: PrayerWatchActionState,
  formData: FormData,
): Promise<PrayerWatchActionState> {
  const session = await getDashboardActionSession();

  if (!session) {
    return { error: "You need to be signed in to log Prayer Watch attendance." };
  }

  const dateKey = String(formData.get("date") ?? "");
  const todayKey = toDateKey(new Date());

  if (!isValidPrayerWatchDateKey(dateKey, todayKey)) {
    return { error: "That date can't be logged." };
  }

  const wasAttended = formData.get("attended") === "true";
  const sessionId = String(formData.get("session") ?? "");

  if (!isLoggablePrayerSession(sessionId)) {
    return { error: "Choose the Prayer Watch session you attended." };
  }

  if (wasAttended) {
    await removePrayerWatchAttendance(session.user.id, dateKey, sessionId);
  } else {
    await logPrayerWatchAttendance(session.user.id, dateKey, sessionId);
  }

  revalidatePath("/dashboard/prayer-watch");
  revalidatePath("/dashboard/community/report");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/church");
  revalidatePath("/dashboard/sogp");
  revalidatePath("/dashboard/podcast");
  return { error: null };
}

export type BibleReadingActionState = {
  error: string | null;
};

export async function saveBibleReadingLogAction(
  _previousState: BibleReadingActionState,
  formData: FormData,
): Promise<BibleReadingActionState> {
  const session = await getDashboardActionSession();

  if (!session) {
    return { error: "You need to be signed in to log Bible reading." };
  }

  const dateKey = String(formData.get("date") ?? "");
  const todayKey = toDateKey(new Date());

  if (!isValidPrayerWatchDateKey(dateKey, todayKey)) {
    return { error: "That date can't be logged." };
  }

  const chaptersRead = Number(formData.get("chaptersRead"));
  const currentBook = String(formData.get("currentBook") ?? "");
  const currentChapter = Number(formData.get("currentChapter"));
  const book = getBibleBook(currentBook);

  if (!Number.isInteger(chaptersRead) || chaptersRead < 1 || chaptersRead > 150) {
    return { error: "Enter the number of chapters you read." };
  }

  if (!book) {
    return { error: "Choose the Bible book you are currently reading." };
  }

  if (
    !Number.isInteger(currentChapter) ||
    currentChapter < 1 ||
    currentChapter > book.chapters
  ) {
    return { error: `Enter a chapter from 1 to ${book.chapters} for ${book.name}.` };
  }

  await upsertBibleReadingLog({
    userId: session.user.id,
    dateKey,
    chaptersRead,
    currentBook: book.name,
    currentChapter,
  });

  revalidatePath("/dashboard/prayer-watch");
  revalidatePath("/dashboard/community/report");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/church");
  return { error: null };
}

/** Removes a day's Bible reading, for a reading logged by mistake (user, 2 December 2026). */
export async function removeBibleReadingLogAction(input: { date: string }): Promise<BibleReadingActionState> {
  const session = await getDashboardActionSession();
  if (!session) return { error: "You need to be signed in to change Bible reading." };
  if (!isValidPrayerWatchDateKey(input.date, toDateKey(new Date()))) return { error: "That date can't be changed." };
  await deleteBibleReadingLog(session.user.id, input.date);
  revalidatePath("/dashboard/prayer-watch");
  revalidatePath("/dashboard/community/report");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/church");
  return { error: null };
}

/**
 * Adds or removes a time someone actually prayed under "Another time"
 * (user request, 20 October). Same dates as Prayer Watch; `time` is the start and `end` the end,
 * both HH:MM. Removing needs the start only. An end before the start runs into the next day.
 */
export async function savePrayerOtherTimeAction(input: { date: string; time: string; end?: string; remove?: boolean }): Promise<PrayerWatchActionState> {
  const session = await getDashboardActionSession();
  if (!session) return { error: "You need to be signed in to log prayer." };
  if (!isValidPrayerWatchDateKey(String(input.date ?? ""), toDateKey(new Date()))) return { error: "That date can't be logged." };
  const time = String(input.time ?? "");
  const end = String(input.end ?? "");
  const problem = prayerTimeProblem(time, input.remove ? null : end);
  if (problem) return { error: problem };
  if (input.remove) await removePrayerOtherTime(session.user.id, input.date, time);
  else await addPrayerOtherTime(session.user.id, input.date, time, end);
  revalidatePath("/dashboard/prayer-watch");
  revalidatePath("/dashboard/community/report");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/sogp");
  return { error: null };
}

