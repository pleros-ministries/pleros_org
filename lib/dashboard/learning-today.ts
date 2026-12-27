/**
 * Learning as today's steps (Pastor and user, 27 December 2026; mockup /preview/dashboard-v3/learning-home):
 * a welcome, what to hear and answer today numbered from one, then where else learning leads. Pure, so the
 * page, the previews and the tests share it.
 */
import type { TeachingMark } from "./home";

export type LearningListen = {
  title: string;
  line: string;
  href: string;
  listened: boolean;
  /** How it's ticked as heard; null in samples, which show play alone. */
  mark: TeachingMark | null;
  /** Where they stopped, when the server keeps it (podcast episodes). */
  position?: { seconds: number; duration: number } | null;
  /** The recording, for a place kept on this device (Doctrinal teachings). */
  audioUrl?: string | null;
};
export type LearningStep = { done: boolean; href: string };
export type LearningToday = {
  noun: "teaching" | "episode" | "video";
  listens: LearningListen[];
  assessment: LearningStep | null;
  written: LearningStep | null;
  /** About the new episode when there isn't one yet: "Today’s new episode comes out this morning". */
  note: string | null;
  /** What a question asked here is about. */
  about: { guid: string; title: string } | null;
};
/** Something to do first when there's no teaching for today: choose a path, or what's next. */
export type LearningPrompt = { title: string; line: string; href: string };
/** A quiet list folded shut at the foot: the level, the plan, or this week's new episodes. */
export type LearningFold = { key: string; title: string; line: string; items: Array<{ key: string; lead: string; title: string; done: boolean; today: boolean; href: string | null }> };
export type LearningPhase = "start" | "preparing" | "active" | "completed" | "withdrawn";

/** What counts towards today: everything to hear, the assessment and the written response. */
export function learningCount(today: LearningToday | null) {
  const steps = today ? [...today.listens.map(item => item.listened), ...(today.assessment ? [today.assessment.done] : []), ...(today.written ? [today.written.done] : [])] : [];
  return { done: steps.filter(Boolean).length, total: steps.length };
}

export function learningHeading({ state, planless, finished, today, started }: {
  state: LearningPhase; planless: boolean; finished: "levels" | "plan" | "videos" | null; today: LearningToday | null; /** Part-way through a recording. */ started: boolean;
}): { title: string; line: string } {
  if (state === "withdrawn") return { title: "Your history is still here", line: "Your enrolment is withdrawn" };
  if (state === "start") return { title: "Choose a path to begin", line: "Pick one you can keep up with" };
  if (planless) return { title: "Pick what you’ll listen to", line: "You’re on the Podcast path" };
  const { done, total } = learningCount(today);
  if (finished && done === total) return { title: finished === "levels" ? "You’ve finished every level" : finished === "videos" ? "You’ve watched them all" : "You’ve finished your plan", line: "Well done. Here’s what’s next" };
  if (!today || !total) return today?.note ? { title: "You’re up to date", line: today.note } : { title: "Your teachings open soon", line: "Your cohort hasn’t started yet" };
  if (done === total && !today.note) return { title: "You’re all done for today", line: "Well done" };
  const what = today.noun === "video" ? today.listens.length > 1 ? "videos" : "video" : today.listens.length > 1 || today.listens.some(item => item.mark?.kind === "plan" && item.mark.guids.length > 1) ? "listening" : today.noun;
  return { title: done || started ? `Carry on with today’s ${what}` : `Here ${what === "videos" ? "are" : "is"} today’s ${what} for you`.replace("Here is", "Here’s"), line: [`${done} of ${total} done`, today.note].filter(Boolean).join(" · ") };
}

/** "31 min left", for a recording stopped part-way. */
export function minutesLeft({ seconds, duration }: { seconds: number; duration: number }) {
  return `${Math.max(1, Math.round((duration - seconds) / 60))} min left`;
}
