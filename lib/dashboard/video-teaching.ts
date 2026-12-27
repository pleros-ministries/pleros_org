import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { learningResume, planDayHeardToday } from "@/lib/sogp/learning-view";
import { videoLabel, videoOf, watchHref } from "@/lib/sogp/video-series";

import type { HomeListen, HomePodcastTeaching } from "./home";

/**
 * Today's videos on the Video series path: the plan's day, or the one finished today, which stays until
 * tomorrow. Two a day are two things to watch, each played and ticked apart. Null when none are left.
 */
export function videosToday(state: SogpLearningState | null, watchedToday: ReadonlySet<string>): HomeListen[] {
  if (state?.path !== "video") return [];
  const watched = new Set(state.progress.listenedEpisodeGuids);
  const day = planDayHeardToday(state, watchedToday) ?? learningResume(state);
  return (day?.episodeGuids ?? []).map(guid => ({ title: videoOf(guid)?.title ?? "Video", line: videoOf(guid)?.series ?? "", href: watchHref(guid), listened: watched.has(guid), mark: { kind: "plan", guids: [guid], revision: state.revision } }));
}

export function videoTeaching(state: SogpLearningState | null, watchedToday: ReadonlySet<string>): HomePodcastTeaching {
  const items = videosToday(state, watchedToday), [first] = items;
  if (!first) return null;
  const teaching = { title: videoLabel(first.mark.guids[0]!), href: first.href, done: items.every(item => item.listened), watch: true };
  return items.length > 1 ? { ...teaching, items } : { ...teaching, plan: { guids: first.mark.guids, revision: first.mark.revision } };
}
