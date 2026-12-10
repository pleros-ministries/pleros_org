import { describe, expect, it } from "vitest";
import { homeHero, homeTasks, lagosMinutes, orderTasks, tasksLead, tasksTitle } from "./home-tasks";
import type { HomeReport, HomeToday } from "./home";

const day = "2026-12-09";
const today = { dateKey: day, dateLabel: "", teaching: { title: "The Walk of Faith", href: "/t", done: false, dayNumber: 3, podcast: false, questionGuid: null }, prayerWatch: { complete: false }, assessment: null, review: null, done: 0, total: 3 } satisfies HomeToday;
const report = (category: HomeReport["category"], status: string): HomeReport => ({ category, title: category, description: "", status, tone: "neutral" });

describe("homeTasks", () => {
  it("lists teaching, Prayer Watch and Bible reading for everyone, and links when Home has no day data", () => {
    const tasks = homeTasks({ day, card: { kind: "traditional", title: "The Walk of Faith", href: "/t", completed: 2, total: 50, level: 1 }, today, month: { key: "2026-12", name: "December", todayKey: day, daysLeft: 22, daysSoFar: 9, podcast: false, days: {} }, minutesNow: 9 * 60 });
    expect(tasks.map(task => task.key)).toEqual(["teaching", "prayer", "bible"]);
    expect(tasks[0].detail).toBe("Level 1 · The Walk of Faith");
    expect(tasks[1]).toMatchObject({ detail: "Next watch at 12:30 pm", action: { kind: "link" } });
  });
  it("adds ministry, meetings and the optional assignment for people who report; nil counts as done", () => {
    const tasks = homeTasks({ day, today, reports: [report("devotional", "Not reported"), report("ministry", "Nil declared"), report("meetings", "Not reported")], assignment: { goals: 0 }, minutesNow: 22 * 60 });
    const ordered = orderTasks(tasks);
    expect(ordered.total).toBe(5);
    expect(ordered.done).toBe(1);
    expect(ordered.counted.at(-1)?.key).toBe("ministry");
    expect(ordered.optional.map(task => task.key)).toEqual(["assignment"]);
    expect(tasks.find(task => task.key === "prayer")?.detail).toBe("Report any watch you kept today");
    expect(ordered.number(tasks.find(task => task.key === "ministry")!)).toBe(4);
  });
  it("opens Prayer Watch and Bible reading in place when today's data came with Home", () => {
    const month = { key: "2026-12", name: "December", todayKey: day, daysLeft: 22, daysSoFar: 9, podcast: false,
      days: { [day]: { dateKey: day, learning: null, prayer: 2, bible: false } },
      devotion: { [day]: { prayerWatch: [], prayerTimes: [], bibleDay: { plan: null, reading: { label: "Romans 5–6", chapters: 2, start: { book: "Romans", chapter: 5 } }, logged: null } } } };
    const tasks = homeTasks({ day, today, month, minutesNow: 0 });
    expect(tasks[1]).toMatchObject({ done: true, detail: "2 watches kept", action: { kind: "sheet", sheet: "prayer" } });
    expect(tasks[2]).toMatchObject({ done: false, detail: "Romans 5–6 · 2 chapters", action: { kind: "sheet", sheet: "bible" } });
  });
  it("asks for a path first, and drops the teaching once there's none", () => {
    expect(homeTasks({ day, card: { kind: "start", href: "/p" }, minutesNow: 0 })[0]).toMatchObject({ title: "Choose your SOGP path", action: { href: "/p" } });
    expect(homeTasks({ day, card: { kind: "finished", tracks: 50, certificate: true }, reports: [], minutesNow: 0 })[0].key).toBe("prayer");
    // Nowhere to report: only the teaching shows.
    expect(homeTasks({ day, card: { kind: "traditional", title: "Knowing God", href: "/k", completed: 0, total: 50 }, minutesNow: 0 }).map(task => task.key)).toEqual(["teaching"]);
  });
});

describe("homeHero", () => {
  it("says the level, today's teaching and how far the path has got", () => {
    expect(homeHero({ card: { kind: "traditional", title: "Knowing God", href: "/k", completed: 5, total: 20, level: 2 }, today })).toEqual({ pill: "Level 2 · 1 hr a day", title: "The Walk of Faith", meta: "5 of 20 tracks done", share: 0.25, level: 2 });
    expect(homeHero({ card: { kind: "start", href: "/p" } })).toMatchObject({ pill: "Not chosen yet", title: "Choose your SOGP path", share: null });
    expect(homeHero({ card: { kind: "podcast", pace: 2, href: "/l", series: "Walk of Faith", episodes: [], dayNumber: 4 }, learning: { title: "", href: "", action: "", completed: 6, total: 30, enrolled: true, unit: "episodes" } })).toMatchObject({ pill: "Podcast · 30 min a day", title: "Walk of Faith", meta: "6 of 30 listened" });
    expect(homeHero({ card: { kind: "finished", tracks: 50, certificate: true } })).toBeNull();
  });
  it("answers in the person's words, never Report", () => {
    const tasks = homeTasks({ day, today, reports: [report("ministry", "Not reported"), report("meetings", "Not reported")], assignment: { goals: 0 }, minutesNow: 0 });
    expect(tasks.map(task => task.action.label)).toEqual(["Listen now", "I’ve prayed", "I’ve read it", "Share it", "I was there", "Add it"]);
  });
});

describe("tasksLead and lagosMinutes", () => {
  it("follows the day and reads Lagos time", () => {
    expect(tasksTitle(0, 5)).toBe("It’s another day in God’s purpose");
    expect(tasksTitle(4, 5)).toBe("It’s another day in God’s purpose");
    expect(tasksTitle(5, 5)).toBe("You’re all done for today");
    expect(tasksLead(0, 5)).toBe("You have these tasks to complete today");
    expect(tasksLead(0, 1)).toBe("You have this task to complete today");
    expect(tasksLead(2, 5)).toBe("2 of 5 done. Keep going");
    expect(tasksLead(5, 5)).toBe("All 5 done. Well done");
    expect(lagosMinutes(new Date("2026-12-09T23:30:00Z"))).toBe(30);
  });
});
