import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { readPodcastPlan, type PodcastPace } from "./podcast-plan";
import suggestions from "./podcast-suggestions.json";

/** A podcast episode, or a Library teaching keyed "teaching:<id>" with its series (doctrinal journey). */
export type LearningEpisode = { guid: string; title: string; duration: string; audioUrl: string; series?: string; /** The Lagos day a podcast episode came out. */ released?: string };
export type LearningViewData = {
  state: SogpLearningState | null;
  episodes: LearningEpisode[];
  canWrite: boolean;
  writeBlockReason: "not_enabled" | "withdrawn" | null;
  /** `choice` is null while a link arrival has not yet kept or changed their person. */
  followUp?: { name: string; source?: "code" | "link" | "geography" | null; choice?: "accepted" | "requested" | null } | null;
  traditional: {
    completed: number; total: number; nextTitle: string | null; resumeHref: string;
    /**
     * The SOGP levels for the learning path chooser (user, 24 November): each
     * level's published tracks with their release dates, and whether it's open.
     * A level opens once the one before it is complete; level 4 has no tracks yet.
     */
    levels: Array<{ level: number; tracks: Array<{ title: string; releaseAt: string }>; done: number; open: boolean }>;
  };
};
export function learningWriteNotice(data: LearningViewData) {
  return data.writeBlockReason === "withdrawn" ? "This enrolment is withdrawn. Your history remains available, but learning settings cannot be changed." : "New learning settings are not enabled here yet. Your existing learning remains available.";
}
/** An old dated link (`/dashboard/sogp?date=…`) opens that month (user, 10 December 2026). */
export function traditionalDateHref(date: string | undefined) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === date ? `/dashboard/sogp/month?month=${date.slice(0, 7)}` : null;
}
const normaliseTitle = (title: string) => title.replace(/[’‘]/g,"'").trim().toLowerCase();
export function podcastSuggestion(episodes: { guid: string; title: string }[], pace: PodcastPace): string[] {
  const byTitle = new Map(episodes.map(episode => [normaliseTitle(episode.title),episode.guid]));
  const selected = pace === 1 ? suggestions.suggested30EpisodeDefault : suggestions.suggested60EpisodeDefault;
  return [...new Set(selected.flatMap(episode => { const guid = byTitle.get(normaliseTitle(episode.title)); return guid ? [guid] : []; }))];
}
export function learningResume(state: SogpLearningState | null) {
  if (!state?.plan || state.path === "traditional") return null;
  const next = readPodcastPlan(state.plan,{ listenedEpisodeGuids: new Set(state.progress.listenedEpisodeGuids), playbackPositionSeconds: new Map(state.progress.playbackPositions.map(row => [row.episodeGuid,row.positionSeconds])) }).nextDay;
  return next ? { dayNumber: next.dayNumber, listened: next.episodes.filter(episode => episode.listened).length, total: next.episodes.length, episodeGuids: next.episodes.map(episode => episode.episodeGuid) } : null;
}
/**
 * The plan day finished by listening today, if any: it stays today's teaching until tomorrow, so marking it
 * listened never swaps in the next day (user, 26 December 2026).
 */
export function planDayHeardToday(state: SogpLearningState | null, heardToday: ReadonlySet<string>) {
  if (!state?.plan || state.path === "traditional" || !heardToday.size) return null;
  const { days } = readPodcastPlan(state.plan, { listenedEpisodeGuids: new Set(state.progress.listenedEpisodeGuids), playbackPositionSeconds: new Map() });
  const day = days.find(item => item.complete && item.episodes.some(episode => heardToday.has(episode.episodeGuid)));
  return day ? { dayNumber: day.dayNumber, episodeGuids: day.episodes.map(episode => episode.episodeGuid) } : null;
}
/** Swap two unfinished slots; completed indices never shift. */
export function moveRemainingEpisode(guids: readonly string[], listened: ReadonlySet<string>, from: number, to: number): string[] {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= guids.length || to >= guids.length) throw new Error("Choose an available slot.");
  if (listened.has(guids[from]) || listened.has(guids[to])) throw new Error("Completed episodes cannot be moved.");
  const result = [...guids];
  [result[from],result[to]] = [result[to],result[from]];
  return result;
}
