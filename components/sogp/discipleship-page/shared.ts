import type { StatusTone } from "@/components/dashboard/v3/primitives";
import type { LeaderEpisodeQuestion, OwnEpisodeQuestion } from "@/lib/db/queries/sogp-episode-questions";
import type {
  DiscipleDayParticipation,
  DiscipleSummary,
  DiscipleshipDashboardData,
} from "@/lib/db/queries/sogp-discipleship";
import type { PreSogpShareIntentPlatform } from "@/lib/sogp/share";
import type { StudentStatus } from "@/lib/sogp/student-status";

import styles from "../discipleship-v3.module.css";

export type { LeaderEpisodeQuestion, OwnEpisodeQuestion };
export type SelectedGroup = DiscipleshipDashboardData["selectedGroup"];
export type GroupPrompts = SelectedGroup["prompts"];
export type MyDiscipler = NonNullable<DiscipleshipDashboardData["myDiscipler"]>;
export type PageView = "leading" | "member";

export const PLATFORMS: PreSogpShareIntentPlatform[] = ["whatsapp", "facebook", "x", "telegram"];

/** Sentence-case labels and state colours for the shared status classifier. */
export const STATUS_DISPLAY: Record<StudentStatus, { label: string; tone: StatusTone }> = {
  on_track: { label: "On track", tone: "green" },
  day_inconsistent: { label: "Missing some days", tone: "amber" },
  activity_inconsistent: { label: "Missing some activities", tone: "amber" },
  generally_inconsistent: { label: "Inconsistent", tone: "amber" },
  declining: { label: "Slowing down", tone: "amber" },
  at_risk: { label: "At risk", tone: "amber" },
  unresponsive: { label: "Not active", tone: "neutral" },
};

export const iconClass = "size-4 text-[var(--color-brand-blue)]";
export const quietButtonClass =
  "text-xs font-medium text-[var(--color-brand-blue)] underline-offset-4 hover:underline disabled:opacity-60";
export const dangerButtonClass =
  "text-xs font-medium text-(--color-text-muted) underline-offset-4 hover:text-red-700 hover:underline disabled:opacity-60";
export const whatsappButtonClass = styles.primary;
export const stepButtonClass =
  "inline-flex h-8 items-center rounded-sm border border-zinc-200 bg-white px-2 text-(--color-text-muted) hover:bg-zinc-50 disabled:opacity-40";

/** Check-ins the learner hasn't answered yet. */
export function countWaiting(discipler: MyDiscipler | null) {
  return discipler ? discipler.prompts.filter((prompt) => !prompt.response).length : 0;
}

/** A learner with a discipler and no disciples of their own starts on the group they are in. */
export function initialView(data: DiscipleshipDashboardData): PageView {
  return data.myDiscipler && data.ledGroups.every((led) => led.discipleCount === 0)
    ? "member"
    : "leading";
}

/** Where arrow, Home and End keys move the view tabs, or null for any other key. */
export function nextViewForKey(key: string, view: PageView): PageView | null {
  if (key === "Home") return "leading";
  if (key === "End") return "member";
  if (key === "ArrowLeft" || key === "ArrowRight") return view === "leading" ? "member" : "leading";
  return null;
}

/** Stable sample activity for the preview route, which has no server data. */
export function previewParticipation(
  disciples: DiscipleSummary[],
  dateKey: string,
): DiscipleDayParticipation[] {
  const day = Number(dateKey.slice(-2));
  return disciples.map((disciple, index) => {
    const seed = (day + index * 3) % 7;
    return {
      membershipId: disciple.membershipId,
      prayerWatch: seed !== 0 && seed !== 4,
      listened: day % 7 === 0 ? null : seed < 5,
      quizAttempted: seed % 2 === 0 && seed !== 0,
      writtenSubmitted: seed === 2 || seed === 5,
      reviewAttended: seed > 1 && seed !== 6,
    };
  });
}

export function dayActivities(day: DiscipleDayParticipation) {
  return [
    day.prayerWatch,
    day.listened,
    day.quizAttempted,
    day.writtenSubmitted,
    day.reviewAttended,
  ].filter((value): value is boolean => value !== null);
}

/** What a disciple's row shows for the day: ministry reached (numbers only),
 * activities done out of those that applied, and whether they took no part. */
export function summariseDay(
  day: DiscipleDayParticipation | null,
  report: { reachedOnline: number; reachedOffline: number; attendance: number } | null,
) {
  const reached = report
    ? report.reachedOnline + report.reachedOffline + report.attendance
    : null;
  const activities = day ? dayActivities(day) : [];
  const done = activities.filter(Boolean).length;
  return { reached, done, total: activities.length, inactive: day !== null && done === 0 };
}
