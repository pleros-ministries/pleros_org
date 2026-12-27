/**
 * The Video series path (user, 27 December 2026): the Library's videos as a learning path, chosen by whole
 * series and watched in the order chosen. A video is saved as "video:<series>:<id>" beside the podcast's
 * episodes (migration 0089). Pure and safe in the browser; it never counts towards the certificate.
 */
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import { discipleshipJourneySections } from "@/lib/discipleship-journey-content";

import { videoKey } from "./learning-input";
import type { PodcastLearningPlan } from "./podcast-plan";

export type SeriesVideo = { guid: string; title: string; src: string; cover: string; portrait: boolean; series: string; seriesId: string; /** Its place in the series, from one. */ number: number };
export type VideoSeries = { id: string; title: string; videos: SeriesVideo[] };

const series = (id: string, title: string, videos: { id: string; title: string; href: string; thumbnailSrc: string; orientation?: string }[]): VideoSeries => ({
  id, title, videos: videos.map((video, index) => ({ guid: videoKey(id, video.id), title: video.title, src: video.href, cover: video.thumbnailSrc, portrait: video.orientation === "portrait", series: title, seriesId: id, number: index + 1 })),
});

/** Every series, foundations first, as in the Library. */
export const VIDEO_SERIES: VideoSeries[] = [
  series("foundations", "Discipleship foundations", discipleshipFoundationsVideos),
  ...discipleshipJourneySections.map(section => series(section.id, section.title.replace(" (Simple Version)", ""), section.videos)),
];
export const VIDEO_COUNT = VIDEO_SERIES.reduce((sum, item) => sum + item.videos.length, 0);

const BY_GUID = new Map(VIDEO_SERIES.flatMap(item => item.videos.map(video => [video.guid, video] as const)));
export const videoOf = (guid: string) => BY_GUID.get(guid) ?? null;

/** "Discipleship foundations · Healing"; a video already named after its series isn't named twice. */
export function videoLabel(guid: string) {
  const video = videoOf(guid);
  if (!video) return "Video no longer available";
  return video.title.startsWith(video.series) ? video.title : `${video.series} · ${video.title}`;
}
export const watchHref = (guid: string) => `/dashboard/sogp/watch?video=${encodeURIComponent(guid)}`;

/** The series still being watched, in the order they come up. */
export function chosenSeries(plan: Pick<PodcastLearningPlan, "episodeGuids"> | null | undefined, watched: ReadonlySet<string>) {
  return [...new Set((plan?.episodeGuids ?? []).filter(guid => !watched.has(guid)).flatMap(guid => videoOf(guid)?.seriesId ?? []))];
}
/** "Discipleship foundations", "Discipleship foundations, then Gospel Answers", or "… and 2 more". */
export function videoChoiceLine(ids: readonly string[]) {
  const names = ids.flatMap(id => VIDEO_SERIES.find(item => item.id === id)?.title ?? []);
  return names.length > 2 ? `${names[0]} and ${names.length - 1} more` : names.join(", then ");
}

/** The videos of the chosen series, in order: those still to watch, and those already watched kept as history. */
export function videoPlan(ids: readonly string[], perDay: 1 | 2, watched: ReadonlySet<string>): PodcastLearningPlan {
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Choose a video series.");
  const guids = ids.flatMap(id => {
    const found = VIDEO_SERIES.find(item => item.id === id);
    if (!found) throw new Error("One of those series is no longer available. Your choice is unchanged.");
    return found.videos.map(video => video.guid);
  });
  const left = guids.filter(guid => !watched.has(guid));
  if (!left.length) throw new Error("You’ve watched all of those. Choose another series.");
  return { episodesPerDay: perDay, episodeGuids: left, historyEpisodeGuids: guids.filter(guid => watched.has(guid)) };
}
