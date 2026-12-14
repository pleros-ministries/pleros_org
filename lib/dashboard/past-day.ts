/**
 * A past day as a page of its own (Pastor, 11 December 2026, second review): the day's tasks in Home's
 * order and groups, numbered as Home numbers them, each with what happened in words. Read only; the
 * page offers Edit while the day can still be reported. Pure, so the page, the preview and tests share it.
 */
import { onlineLine } from "@/lib/community/online-ministry";
import { FAMILIES, type HomeFamily, type HomeTaskKey } from "./home-tasks";
import type { HomeReport } from "./home";

export type PastDayInput = {
  /** Prayer Watch sessions kept (morning, afternoon, evening) and any other times; null when unreadable. */
  prayer: { watches: string[]; otherTimes: number } | null;
  /** Bible reading: where the reading reached, true when logged without a place, or false. */
  bible: { book: string; chapter: number } | boolean | null;
  /** The day's teaching on the person's path, and whether it was heard. */
  teaching: { title: string; heard: boolean } | null;
  /** The Doctrinal day's assessment. */
  assessment: { done: boolean } | null;
  /** The day's report parts and evangelism and discipleship counts, for people who report. */
  reports: { rows: HomeReport[]; kinds: { evangelism: number; discipleship: number } } | null;
  /** Where the word was shared online; null when it can't be read or the person doesn't report. */
  online: string[] | null;
  /** The natural assignment, for people who report. */
  assignment: { goals: number } | null;
};
/** `counted` is false for the optional Natural assignment, which keeps its number but not a place in the count. */
export type PastDayTask = { key: HomeTaskKey; family: HomeFamily; number: number; title: string; done: boolean; detail: string; counted: boolean };

const ORDER: HomeTaskKey[] = ["prayer", "bible", "teaching", "assessment", "online", "evangelism", "discipleship", "meetings", "assignment"];
const WATCH_NAMES: Record<string, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };
const people = (count: number, verb: string) => `${count} ${count === 1 ? "person" : "people"} ${verb}`;
const list = (items: string[]) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** The day's tasks with what happened, in Home's order; a task not done says "Not recorded". */
export function pastDayTasks(input: PastDayInput): { tasks: PastDayTask[]; done: number; total: number } {
  const rows: Omit<PastDayTask, "number">[] = [];
  const add = (key: HomeTaskKey, family: HomeFamily, title: string, detail: string | null) => rows.push({ key, family, title, done: detail !== null, detail: detail ?? "Not recorded", counted: key !== "assignment" });

  if (input.prayer) {
    const watches = new Set(input.prayer.watches);
    const kept = ["morning", "afternoon", "evening"].filter(id => watches.has(id)).map(id => WATCH_NAMES[id]!);
    const others = input.prayer.otherTimes;
    const named = list(kept.map((name, index) => index ? name.toLowerCase() : name));
    const said = kept.length ? `${named} ${kept.length === 1 ? "watch" : "watches"} kept` : null;
    add("prayer", "devotion", "Prayer Watch", said ? `${said}${others ? ` · ${others} other ${others === 1 ? "time" : "times"}` : ""}` : others ? `Prayed at ${others} other ${others === 1 ? "time" : "times"}` : null);
  }
  if (input.bible !== null) {
    const bible = input.bible;
    add("bible", "devotion", "Bible reading", bible === false ? null : bible === true ? "Read" : `Read, up to ${bible.book} ${bible.chapter}`);
  }
  if (input.teaching) add("teaching", "devotion", "Hearing the word", input.teaching.heard ? `Listened · ${input.teaching.title}` : null);
  if (input.assessment) add("assessment", "devotion", "Assessment", input.assessment.done ? "Answered" : null);
  if (input.online) add("online", "ministry", "Online ministry", onlineLine(input.online) || null);
  if (input.reports) {
    const ministry = input.reports.rows.find(row => row.category === "ministry"), meetings = input.reports.rows.find(row => row.category === "meetings");
    const nil = ministry?.status === "Nil declared";
    const { evangelism, discipleship } = input.reports.kinds;
    add("evangelism", "ministry", "Evangelism", evangelism ? people(evangelism, "reached") : nil ? "Nothing to report" : null);
    add("discipleship", "ministry", "Discipleship", discipleship ? people(discipleship, "followed up") : nil ? "Nothing to report" : null);
    add("meetings", "ministry", "Meetings", meetings?.status === "Nil declared" ? "No meeting that day" : meetings?.status === "Reported" ? "At a meeting" : null);
  }
  if (input.assignment) add("assignment", "assignment", "Natural assignment", input.assignment.goals > 0 ? `${input.assignment.goals} ${input.assignment.goals === 1 ? "goal" : "goals"} set` : null);

  const tasks = rows.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)).map((task, index) => ({ ...task, number: index + 1 }));
  const counted = tasks.filter(task => task.counted);
  return { tasks, done: counted.filter(task => task.done).length, total: counted.length };
}

/** The day's tasks under Home's three groups. */
export function pastDayGroups(tasks: PastDayTask[]) {
  return FAMILIES.map(family => ({ ...family, tasks: tasks.filter(task => task.family === family.key) })).filter(family => family.tasks.length);
}

/** Whether the day can still be reported, and until when: today and the seven days before (My reports' window). */
export function pastDayEdit(dateKey: string, todayKey: string, lateDays: number) {
  const last = new Date(`${dateKey}T00:00:00.000Z`); last.setUTCDate(last.getUTCDate() + lateDays);
  const until = last.toISOString().slice(0, 10);
  return { editable: dateKey < todayKey && until >= todayKey, until };
}
