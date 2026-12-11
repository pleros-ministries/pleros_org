"use server";

import { revalidatePath } from "next/cache";

import { getCommunityContext } from "@/lib/community/context";
import { CommunityError } from "@/lib/community/errors";
import { canAccessReporting } from "@/lib/community/reporting-access";
import { listReportPodcastEpisodes, setReportPodcastEpisodes } from "@/lib/db/queries/podcast-progress";
import { clearTeachingReport, logPlanReading, saveBiblePlan, saveTeachingReport } from "@/lib/db/queries/report-popups";
import { writableReportDate } from "@/lib/db/queries/reporting-v3-store";
import { setOnlineMinistry } from "@/lib/db/queries/online-ministry";

/** Bible plan and Teaching writes from the report pop-ups; subject is always the signed-in member. */
async function run<T>(fn: (userId: string) => Promise<T>) {
  try {
    const ctx = await getCommunityContext();
    if (!ctx || !await canAccessReporting(ctx)) throw new CommunityError("You do not have access to reporting.");
    const value = await fn(ctx.userId);
    for (const path of ["/dashboard", "/dashboard/community/report", "/dashboard/prayer-watch"]) revalidatePath(path);
    return { ok: true as const, value };
  } catch (error) {
    if (error instanceof CommunityError) return { ok: false as const, error: error.message };
    throw error;
  }
}

export async function saveBiblePlanAction(input: { dateKey: string; chaptersPerDay: number; book: string; chapter: number }) {
  return run(userId => saveBiblePlan(userId, input));
}
/** `chapters` left out means the plan's own number for the day. */
export async function logPlanReadingAction(input: { dateKey: string; chapters?: number }) {
  return run(userId => logPlanReading(userId, input));
}
export async function saveTeachingReportAction(input: { dateKey: string; source: string; otherTitle?: string | null; note: string;
  /** Podcast episodes picked or unpicked for this day (Pastor, 20 October). */
  podcast?: { add: string[]; remove: string[] } }) {
  return run(async userId => {
    await saveTeachingReport(userId, input);
    if (input.podcast) await setReportPodcastEpisodes(userId, writableReportDate(input.dateKey), input.podcast);
  });
}

/** Clears the day's Teaching report and takes off the podcast episodes picked for it (user, 2 December 2026). */
export async function clearTeachingReportAction(input: { dateKey: string; podcastRemove?: string[] }) {
  return run(async userId => {
    await clearTeachingReport(userId, input);
    if (input.podcastRemove?.length) await setReportPodcastEpisodes(userId, writableReportDate(input.dateKey), { add: [], remove: input.podcastRemove });
  });
}

/** The podcast episodes to pick from in Teaching, in release order, opening near the last one listened. */
export async function listReportPodcastEpisodesAction() {
  try {
    const ctx = await getCommunityContext();
    if (!ctx || !await canAccessReporting(ctx)) throw new CommunityError("You do not have access to reporting.");
    return { ok: true as const, value: await listReportPodcastEpisodes(ctx.userId) };
  } catch (error) {
    if (error instanceof CommunityError) return { ok: false as const, error: error.message };
    throw error;
  }
}

/** Online ministry (Pastor, 11 December 2026): the places someone shared the word online on a day; none clears it. */
export async function saveOnlineMinistryAction(input: { dateKey: string; platforms: string[] }) {
  return run(userId => setOnlineMinistry(userId, writableReportDate(input.dateKey), input.platforms));
}
