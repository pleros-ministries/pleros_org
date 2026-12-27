/** Podcast titles read as a series and a part: "Faith Stand (Part 3)". Pure rules, shared by the picker and the summaries. */
export const seriesOf = (title: string) => /^(.*?)\s*\(Part\s+\d+\)\s*$/i.exec(title)?.[1] ?? null;
export const partOf = (title: string) => /\((Part\s+\d+)\)\s*$/i.exec(title)?.[1] ?? title;
/** The feed spells some series two ways ("Fulfil"/"Fulfill"); group them as one. */
export const seriesKey = (title: string) => title.toLowerCase().replace(/fulfill/g, "fulfil").replace(/[’‘]/g, "'").trim();

export type SeriesGroup<T> = { id: string; title: string; items: T[] };

/** Podcast episodes grouped by series; single episodes sit together at the end. */
export function podcastGroups<T extends { title: string }>(episodes: readonly T[]): SeriesGroup<T>[] {
  const groups = new Map<string, SeriesGroup<T>>(), singles: T[] = [];
  for (const episode of episodes) {
    const series = seriesOf(episode.title);
    if (!series) { singles.push(episode); continue; }
    const key = seriesKey(series);
    const group = groups.get(key) ?? { id: key, title: series, items: [] };
    group.items.push(episode);
    groups.set(key, group);
  }
  for (const group of groups.values()) group.items.sort((a, b) => Number(/\d+/.exec(partOf(a.title))?.[0] ?? 0) - Number(/\d+/.exec(partOf(b.title))?.[0] ?? 0));
  // The feed lists the newest first; series run from the beginning, oldest first (Pastor, 2 December 2026).
  return [...[...groups.values()].reverse(), ...(singles.length ? [{ id: "singles", title: "Single episodes", items: singles }] : [])];
}

/** "Faith Stand", "Faith Stand, then The Hidden Man", or "Faith Stand and 3 more". */
export function seriesNames(titles: readonly string[]) {
  const names = [...new Map(titles.map(title => { const name = seriesOf(title) ?? title; return [seriesKey(name), name] as const; })).values()];
  return names.length > 2 ? `${names[0]} and ${names.length - 1} more` : names.join(", then ");
}
