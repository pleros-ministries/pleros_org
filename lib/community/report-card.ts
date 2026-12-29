/**
 * The weekly report card (Pastor, 29 December 2026: "nobody's going to be mindful to check"). Weeks run
 * Monday to Sunday; from Monday, last week's card waits on You Home. Pure rules, shared with the tests.
 */
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import { shiftDate } from "@/lib/sogp/daily-date";
import { mondayOf } from "./report-history";

/** The last whole week, Monday to Sunday. */
export const lastWeek = (today: string) => ({ from: shiftDate(mondayOf(today), -7), to: shiftDate(mondayOf(today), -1) });

/** One line of the table: each day done, not done, or null when it doesn't count (before they began, or still to come). */
export type CardRow = { family: "devotion" | "ministry" | "meetings"; label: string; days: (boolean | null)[]; total: string };

/** What a stretch of days held, each entry with its Lagos day. */
export type PeriodFacts = {
  prayer: { day: string; watch: boolean }[];
  bible: { day: string; chapters: number }[];
  heard: string[]; online: string[];
  activities: Pick<MemberActivity, "kind" | "activityDate" | "peopleCount" | "followUps" | "reachedOnline" | "reachedOffline">[];
  /** The first day Online ministry counts; it joined the report on 11 December 2026. */
  onlineSince: string;
};

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The week as a table: every part of the report against its seven days, with the week's total. */
export function cardRows(week: { from: string }, counted: { from: string; to: string }, facts: PeriodFacts): CardRow[] {
  const keys = Array.from({ length: 7 }, (_, index) => shiftDate(week.from, index));
  const counts = (key: string, since = counted.from) => key >= counted.from && key <= counted.to && key >= since;
  const row = (family: CardRow["family"], label: string, days: Iterable<string>, total: string, since?: string): CardRow => {
    const done = new Set(days);
    return { family, label, total, days: keys.map(key => counts(key, since) ? done.has(key) : null) };
  };
  const kind = (test: (kind: string) => boolean) => facts.activities.filter(activity => test(activity.kind));
  const evangelism = kind(value => value === "outreach"), discipleship = kind(value => value === "follow_up");
  const meetings = kind(value => value !== "outreach" && value !== "follow_up");
  const daysOf = (list: { activityDate: string }[]) => list.map(activity => String(activity.activityDate));
  const people = (list: typeof evangelism, count: (activity: (typeof evangelism)[number]) => number) => {
    const total = list.reduce((sum, activity) => sum + count(activity), 0);
    // An older report can hold no number; its days still say it happened.
    return total ? plural(total, "person", "people") : list.length ? plural(new Set(daysOf(list)).size, "day") : "None";
  };
  const chapters = facts.bible.reduce((sum, entry) => sum + entry.chapters, 0);
  const heard = new Set(facts.heard), online = new Set(facts.online);
  const watches = keys.filter(key => counts(key)).length * 3;
  return [
    row("devotion", "Prayer Watch", facts.prayer.map(entry => entry.day), `${facts.prayer.filter(entry => entry.watch).length} of ${watches}`),
    row("devotion", "Bible reading", facts.bible.map(entry => entry.day), chapters ? plural(chapters, "chapter") : "None"),
    row("devotion", "Hearing the word", heard, heard.size ? plural(heard.size, "day") : "None"),
    ...(facts.onlineSince <= counted.to ? [row("ministry", "Online ministry", online, online.size ? plural(online.size, "day") : "None", facts.onlineSince)] : []),
    row("ministry", "Evangelism", daysOf(evangelism), people(evangelism, activity => Math.max(activity.peopleCount, activity.reachedOnline + activity.reachedOffline))),
    row("ministry", "Discipleship", daysOf(discipleship), people(discipleship, activity => Math.max(activity.peopleCount, activity.followUps))),
    row("meetings", "Meetings", daysOf(meetings), meetings.length ? plural(meetings.length, "meeting") : "None"),
  ];
}

/** What You Home shows of last week's card until it's opened. `popup` until it has been closed once. */
export type ReportCardPrompt = { from: string; to: string; reported: number; count: number; days: (boolean | null)[]; popup: boolean };
