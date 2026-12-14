import type { RssEpisode } from "@/lib/anchor-rss";
import type { PodcastJourneySummary } from "@/lib/podcast-journey";

export const INITIAL_STATE = { error: null as string | null };

export type ToggleListened = (episodeGuid: string, listened: boolean) => void;
export type SetListened = (episodeGuids: string[], listened: boolean) => void;

const episodeDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatDate(isoDate: string): string {
  if (!isoDate) {
    return "";
  }

  return episodeDateFormat.format(new Date(isoDate));
}

/** The day the calendar opens on: a valid, past or present day of the month asked for, else today. */
export function pickInitialDateKey({
  initialDateKey,
  todayKey,
  calendarStartKey,
  calendarEndKey,
}: {
  initialDateKey?: string;
  todayKey: string;
  calendarStartKey: string;
  calendarEndKey: string;
}): string {
  if (!initialDateKey || !/^\d{4}-\d{2}-\d{2}$/.test(initialDateKey)) return todayKey;
  const inMonth = initialDateKey >= calendarStartKey && initialDateKey <= calendarEndKey;
  return inMonth && initialDateKey <= todayKey ? initialDateKey : todayKey;
}

export function filterEpisodesByTitle(episodes: RssEpisode[], query: string): RssEpisode[] {
  const needle = query.trim().toLowerCase();
  return needle ? episodes.filter((episode) => episode.title.toLowerCase().includes(needle)) : episodes;
}

export function podcastSubtitle({
  journeyTitle,
  journeySummary,
  listenerName,
}: {
  journeyTitle: string;
  journeySummary: PodcastJourneySummary | null;
  listenerName: string;
}): string {
  if (!journeySummary) {
    const firstName = listenerName.trim().split(/\s+/)[0] || "there";
    return `Hi ${firstName}, new episodes Monday to Saturday`;
  }

  return journeySummary.finished
    ? `${journeyTitle} · finished`
    : `${journeyTitle} · ${journeySummary.listened} of ${journeySummary.totalDays} listened`;
}

export function markAllLabel(allEpisodesListened: boolean) {
  return allEpisodesListened ? "Mark all as unlistened" : "Mark all as listened";
}
