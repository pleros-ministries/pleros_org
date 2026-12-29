/**
 * Report seen (Pastor, 29 December 2026): whoever oversees someone marks a submitted report as seen, and
 * the person can tell. Names only, never when. Pure, shared by the pages and the tests.
 */
export type SeenBy = { name: string };

/** "Tunde Bakare", "Tunde Bakare and Ada Obi", "Tunde Bakare and 2 others". */
export function seenNames(names: string[]) {
  return names.length < 3 ? names.join(" and ") : `${names[0]} and ${names.length - 1} others`;
}

/** "Seen by Tunde Bakare": the name only, never when (user, 29 December 2026). */
export const seenLine = (seen: SeenBy[]) => `Seen by ${seenNames(seen.map(row => row.name))}`;

/** For a week: who saw the most of its reports, "Tunde Bakare has seen 5 of your 6 reports"; null when no one has. */
export function weekSeenLine(byDay: Map<string, SeenBy[]>, reported: number) {
  const counts = new Map<string, number>();
  for (const seen of byDay.values()) for (const row of seen) counts.set(row.name, (counts.get(row.name) ?? 0) + 1);
  const [top] = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!top || !reported) return null;
  const [name, count] = [top[0], Math.min(top[1], reported)];
  if (count < reported) return `${name} has seen ${count} of your ${reported} reports`;
  return `${name} has seen ${reported === 1 ? "your report" : `all ${reported} of your reports`}`;
}

/** Community Home's line: today's report when someone has seen it, otherwise yesterday's. */
export function latestSeen(byDay: Map<string, SeenBy[]>, today: string, yesterday: string) {
  const names = (day: string) => (byDay.get(day) ?? []).map(row => row.name);
  if (names(today).length) return `Seen by ${seenNames(names(today))}`;
  return names(yesterday).length ? `Yesterday’s seen by ${seenNames(names(yesterday))}` : null;
}
