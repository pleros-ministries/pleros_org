import { HUB, home, learningView, type Arrival } from "@/app/preview/dashboard-v3/guided-tour/sample";
import type { DashboardHomeData } from "@/lib/dashboard/home";
import { lagosToday } from "@/lib/sogp/daily-date";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";
import { videosToday, videoTeaching } from "@/lib/dashboard/video-teaching";
import { chosenSeries, videoChoiceLine, videoPlan } from "@/lib/sogp/video-series";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { isPodcastPath, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { tourSteps, type TourPath, type TourRoute, type TourStep } from "@/lib/sogp/learning-tour";
import type { LearningViewData } from "@/lib/sogp/learning-view";
import { createPodcastPlan } from "@/lib/sogp/podcast-plan";

/**
 * The demo's sample learner (generic names only) and the rules for jumping
 * into the tour part-way: what they must already have saved, and what they
 * must already have tapped, for that step's screen to look right.
 */
export type { Arrival };

export const DEMO_ROUTES: Record<TourRoute, string> = { home: "/demo", choose: "/demo/sogp/path", plan: "/demo/sogp/plan", learning: "/demo/sogp" };
export const DEMO_NAME = "Sam";
export const demoNames = (arrival: Arrival) => ({ firstName: DEMO_NAME, leaderFirstName: arrival === "link" ? "Ada" : null });

/** Dashboard hrefs the demo has; anything else stays in the real app. */
export function demoHref(href: string): string | null {
  const path = href.split(/[?#]/)[0]!.replace(/\/+$/, "");
  if (path === "/dashboard") return DEMO_ROUTES.home;
  if (path === "/dashboard/sogp/path") return DEMO_ROUTES.choose;
  if (path === "/dashboard/sogp/plan") return DEMO_ROUTES.plan;
  if (path === "/dashboard/sogp") return DEMO_ROUTES.learning;
  return null;
}

export const tourPathOf = (path: SogpLearningPath | null | undefined): TourPath | null =>
  path === "traditional" ? "sogp" : path === "video" ? "video" : path ? "podcast" : null;

export function demoLearning(arrival: Arrival, state: SogpLearningState | null): LearningViewData {
  return { ...learningView(arrival), state };
}

/** Home shows the path's day once it's ready to start; before that, the card that opens the chooser. */
export function demoHome(state: SogpLearningState | null): DashboardHomeData {
  const ready = state && (state.path === "traditional" || state.plan || state.followsNewSince) ? tourPathOf(state.path) : null;
  if (ready === "video") {
    // The saved videos themselves, on the sample learner's Home.
    const data = home("podcast"), sogp = data.sogp!, teaching = videoTeaching(state, new Set());
    return { ...data, card: undefined, sogp: { ...sogp, today: { ...sogp.today!, teaching: teaching ? { dayNumber: null, podcast: true, questionGuid: null, ...teaching, ...(teaching.plan ? { heard: { listened: teaching.done, mark: { kind: "plan", ...teaching.plan } } } : {}) } : null } } };
  }
  const data = home(ready);
  return ready ? data : { ...data, card: { kind: "start", href: "/dashboard/sogp/path" } };
}

export function demoHub(state: SogpLearningState | null): LearningHubData {
  const path = state && (state.path === "traditional" || state.plan || state.followsNewSince) ? tourPathOf(state.path) : null;
  if (path === "video") {
    const listens = videosToday(state, new Set()), first = listens[0];
    return { ...HUB.podcast, path: "video", listening: videoChoiceLine(chosenSeries(state!.plan, new Set())),
      today: { noun: "video", note: null, assessment: null, written: null, listens: listens.map(item => ({ ...item, mark: null })), about: first ? { guid: first.mark.guids[0]!, title: first.title } : null } };
  }
  return HUB[path ?? "none"];
}

const empty = { listenedEpisodeGuids: [], playbackPositions: [] };

/** What saving a path (and maybe its plan) does, in memory. */
export function savePath(current: SogpLearningState | null, path: SogpLearningPath, episodeGuids?: string[]): SogpLearningState {
  const pace = path === "podcast_two" ? 2 : 1;
  const keep = current?.plan && current.path === path ? current.plan : null;
  return { path, revision: (current?.revision ?? 0) + 1, plan: episodeGuids ? createPodcastPlan(episodeGuids, pace) : isPodcastPath(path) ? keep : null, progress: current?.progress ?? empty };
}

/** What the podcast sheet's save does, in memory. */
export function savePodcast(current: SogpLearningState | null, { followNew, pace, episodeGuids, hearAgain = [] }: { followNew: boolean; pace: 1 | 2; episodeGuids?: string[] | null; hearAgain?: string[] }): SogpLearningState {
  const plan = episodeGuids ? createPodcastPlan(episodeGuids, pace) : episodeGuids === null ? null : current?.plan ?? null;
  const again = new Set(hearAgain), before = current?.progress ?? empty;
  const progress = again.size ? { ...before, listenedEpisodeGuids: before.listenedEpisodeGuids.filter(guid => !again.has(guid)), hearingAgain: hearAgain } : before;
  return { path: plan && pace === 2 ? "podcast_two" : "podcast_one", revision: (current?.revision ?? 0) + 1, plan, followsNewSince: followNew ? current?.followsNewSince ?? lagosToday() : null, progress };
}

/** What the Video series sheet's save does, in memory. */
export function saveVideo(current: SogpLearningState | null, { pace, series }: { pace: 1 | 2; series: string[] }): SogpLearningState {
  const progress = current?.progress ?? empty;
  return { path: "video", revision: (current?.revision ?? 0) + 1, plan: videoPlan(series, pace, new Set(progress.listenedEpisodeGuids)), progress };
}

export type Jump = { path: TourPath | null; step: TourStep; state: SogpLearningState | null; prime: string[] };

/** Everything a jump to `id` needs: the saved state behind it and the taps that lead to it. */
export function jumpTo(arrival: Arrival, path: TourPath | null, id: string): Jump {
  const steps = tourSteps(path, demoNames(arrival));
  const index = Math.max(0, steps.findIndex(step => step.id === id));
  const step = steps[index]!;
  const go = steps.findIndex(entry => entry.id === "go");
  // The podcast sheet opens on New episodes, so that's what a later step finds saved.
  const state = !path || go < 0 || index <= go ? null : path === "sogp" ? savePath(null, "traditional") : path === "video" ? saveVideo(null, { pace: 1, series: ["foundations"] }) : savePodcast(null, { followNew: true, pace: 1, episodeGuids: null });
  const prime = step.route === "choose" && path && index > steps.findIndex(entry => entry.id === "pick") ? [`[data-tour-path="${path}"] button[aria-haspopup]`] : [];
  return { path, step, state, prime };
}
