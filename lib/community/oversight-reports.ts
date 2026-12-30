/**
 * Oversight, reports first (Pastor's voice note, 14 December 2026; mockup
 * /preview/dashboard-v3/oversight-reports). Pure rules shared by the pages,
 * the query and the tests.
 */

type Statuses = Record<string, string>;

/** Reported means every part of the day is answered, by a report or a "none" (user, 14 December 2026). */
export const isComplete = (statuses: Statuses | undefined | null) => Boolean(statuses && Object.values(statuses).length && Object.values(statuses).every(status => status !== "missing"));

/** Someone in a report list: their day's state, when they finished, and how many days in a row they've missed. */
export type ReportPerson = {
  userId: string; name: string;
  reported: boolean;
  /** When the day's report was finished (ISO), if it was. */
  at: string | null;
  /** Full days in a row without a report before the day on show. */
  missed: number;
  groupName: string | null;
  /** Whether the viewer has marked this day's report as seen (Pastor, 29 December 2026). */
  seen?: boolean;
};

/** Days shown missed from three in a row (the callout on Oversight). */
export const MISSED_FROM = 3;

/** Days in a row, newest first, on which this person didn't finish a report. */
export function missedDays(userId: string, newestFirst: string[], done: Map<string, Set<string>>) {
  const index = newestFirst.findIndex(day => done.get(day)?.has(userId));
  return index === -1 ? newestFirst.length : index;
}

/** The share of people who finished the day, for the day's ring. */
export const dayShare = (ids: string[], done: Set<string> | undefined) => ids.length ? ids.filter(id => done?.has(id)).length / ids.length : 0;

/** Not yet first, by name; then reported, earliest first. */
export const sortByStatus = (a: ReportPerson, b: ReportPerson) =>
  Number(a.reported) - Number(b.reported) || (a.reported ? (a.at ?? "").localeCompare(b.at ?? "") : 0) || a.name.localeCompare(b.name);

const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
/** "8:42 pm", in Lagos time. */
export const reportTime = (iso: string) => time.format(new Date(iso)).replace(/\s?([ap])m$/i, " $1m").toLowerCase();

const words = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9']+/).filter(Boolean);

/** Name search: every word typed starts one of the name's words; a whole-word match ranks first. Names only. */
export function findPeople<T extends { name: string }>(people: T[], query: string): T[] {
  const typed = words(query);
  if (!typed.length) return people;
  const scored = people.flatMap(person => {
    const name = words(person.name);
    if (!typed.every(word => name.some(part => part.startsWith(word)))) return [];
    return [{ person, whole: typed.every(word => name.includes(word)) ? 0 : 1 }];
  });
  return scored.sort((a, b) => a.whole - b.whole).map(row => row.person);
}
