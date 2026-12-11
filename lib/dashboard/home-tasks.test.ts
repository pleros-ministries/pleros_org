import { describe, expect, it } from "vitest";
import { groupTasks, homeTasks, lagosMinutes, tasksLead, tasksTitle } from "./home-tasks";
import type { HomeReport, HomeToday } from "./home";
import type { BibleDay } from "@/lib/db/queries/report-popups";

const day = "2026-12-09";
const today = { dateKey: day, dateLabel: "", teaching: { title: "The Walk of Faith", href: "/t", done: false, dayNumber: 3, podcast: false, questionGuid: null }, prayerWatch: { complete: false }, assessment: null, review: null, done: 0, total: 3 } satisfies HomeToday;
const report = (category: HomeReport["category"], status: string): HomeReport => ({ category, title: category, description: "", status, tone: "neutral" });

describe("homeTasks", () => {
  const month = (devotion = true) => ({ key: "2026-12", name: "December", todayKey: day, daysLeft: 22, daysSoFar: 9, podcast: false,
    days: { [day]: { dateKey: day, learning: null, prayer: 1, bible: false } },
    ...(devotion ? { devotion: { [day]: { prayerWatch: ["morning"], prayerTimes: [], bibleDay: { plan: { day: 9, readSince: 0 } as unknown as BibleDay["plan"], reading: { label: "Romans 5–6", chapters: 2, start: { book: "Romans", chapter: 5 } }, logged: null } } } } : {}) });

  it("puts each task under its family, devotion first, with sharing never counted", () => {
    const tasks = homeTasks({ day, card: { kind: "traditional", title: "The Walk of Faith", href: "/t", completed: 2, total: 50, level: 1 }, today: { ...today, assessment: { complete: false, href: "/q" } }, month: month(false), minutesNow: 9 * 60 });
    expect(tasks.map(task => [task.key, task.family])).toEqual([["prayer", "devotion"], ["bible", "devotion"], ["teaching", "learning"], ["assessment", "learning"], ["share", "learning"]]);
    expect(tasks.find(task => task.key === "teaching")).toMatchObject({ title: "Hearing the word", detail: "Level 1 · The Walk of Faith", action: { label: "Listen" } });
    expect(tasks.find(task => task.key === "share")?.counted).toBe(false);
    // Without today's devotion data, Prayer Watch and Bible reading go to My reports.
    expect(tasks[0]).toMatchObject({ action: { kind: "link" } });
  });
  it("ticks Prayer Watch watches and today's reading in place when today's data came with Home", () => {
    const tasks = homeTasks({ day, today, month: month(), minutesNow: 0 });
    expect(tasks[0]).toMatchObject({ done: true, watches: ["morning"], detail: "1 of 3 watches kept" });
    expect(tasks[1]).toMatchObject({ done: false, reading: "Romans 5–6", detail: "Romans 5–6 · 2 chapters" });
  });
  it("counts evangelism and discipleship apart, and a nil ministry day settles both", () => {
    const base = { day, today, reports: [report("devotional", "Not reported"), report("ministry", "Reported"), report("meetings", "Not reported")], minutesNow: 0 };
    const split = homeTasks({ ...base, ministry: { evangelism: 2, discipleship: 0 } });
    expect(split.find(task => task.key === "evangelism")).toMatchObject({ done: true, detail: "2 people reached", family: "ministry" });
    expect(split.find(task => task.key === "discipleship")).toMatchObject({ done: false, detail: "Who did you follow up today?" });
    const nil = homeTasks({ ...base, reports: [report("ministry", "Nil declared")], ministry: { evangelism: 0, discipleship: 0 } });
    expect(nil.filter(task => task.family === "ministry").every(task => task.done && task.detail === "Nothing to report today")).toBe(true);
    expect(split.find(task => task.key === "meetings")).toMatchObject({ family: "fellowship", action: { label: "I was there" } });
  });
  it("keeps evangelism in person and online in one task, either half settling it", () => {
    const base = { day, today, reports: [report("ministry", "Not reported")], minutesNow: 0 };
    const evangelism = (input: Partial<Parameters<typeof homeTasks>[0]>) => homeTasks({ ...base, ...input }).find(task => task.key === "evangelism");
    expect(evangelism({ online: ["whatsapp", "tiktok"], ministry: { evangelism: 0, discipleship: 0 } })).toMatchObject({ done: true, inPerson: false, platforms: ["whatsapp", "tiktok"], detail: "Shared on WhatsApp and TikTok" });
    expect(evangelism({ online: ["whatsapp"], ministry: { evangelism: 2, discipleship: 0 } })).toMatchObject({ done: true, inPerson: true, detail: "2 people reached · Shared on WhatsApp" });
    expect(evangelism({ online: [], ministry: { evangelism: 0, discipleship: 0 } })).toMatchObject({ done: false, detail: "In person or online, who heard the gospel today?" });
    // Online that can't be read leaves the in-person task as it was.
    expect(evangelism({ online: null, ministry: { evangelism: 0, discipleship: 0 } })?.platforms).toBeUndefined();
    expect(homeTasks({ ...base, online: [] }).filter(task => task.family === "ministry").map(task => task.key)).toEqual(["evangelism", "discipleship"]);
  });
  it("asks for a path first, and drops the teaching once there's none", () => {
    expect(homeTasks({ day, card: { kind: "start", href: "/p" }, minutesNow: 0 })[0]).toMatchObject({ title: "Choose your SOGP path", action: { href: "/p" } });
    expect(homeTasks({ day, card: { kind: "finished", tracks: 50, certificate: true }, reports: [], minutesNow: 0 }).map(task => task.key)).toEqual(["prayer", "bible", "evangelism", "discipleship", "meetings"]);
  });
});

describe("groupTasks", () => {
  it("keeps finished tasks in their place under their family, and counts only what counts", () => {
    const tasks = homeTasks({ day, today: { ...today, teaching: { ...today.teaching, done: true } }, reports: [report("ministry", "Nil declared"), report("meetings", "Not reported")], assignment: { goals: 1 }, ministry: { evangelism: 0, discipleship: 0 },
      month: { key: "2026-12", name: "December", todayKey: day, daysLeft: 22, daysSoFar: 9, podcast: false, days: {}, devotion: { [day]: { prayerWatch: ["morning"], prayerTimes: [], bibleDay: { plan: null, reading: null, logged: null } } } }, minutesNow: 0 });
    const groups = groupTasks(tasks);
    // Nothing moves when it's done (user, 11 December 2026): the order is the day's.
    expect(groups.families.map(family => [family.key, family.tasks.map(task => task.key)])).toEqual([
      ["devotion", ["prayer", "bible"]], ["learning", ["teaching", "share"]], ["ministry", ["evangelism", "discipleship"]], ["fellowship", ["meetings"]],
    ]);
    expect(groups.families.find(family => family.key === "ministry")).toMatchObject({ done: 2, total: 2 });
    expect(groups.optional.map(task => [task.key, task.done])).toEqual([["assignment", true]]);
    expect([groups.done, groups.total]).toEqual([4, 6]);
  });
});

describe("tasksLead and lagosMinutes", () => {
  it("follows the day and reads Lagos time", () => {
    expect(tasksTitle(0, 5)).toBe("It’s another day in God’s purpose");
    expect(tasksTitle(4, 5)).toBe("It’s another day in God’s purpose");
    expect(tasksTitle(5, 5)).toBe("You’re all done for today");
    expect(tasksLead(0, 5)).toBe("You have these tasks to complete today · 0 of 5 done");
    expect(tasksLead(0, 1)).toBe("You have this task to complete today · 0 of 1 done");
    expect(tasksLead(2, 5)).toBe("You have these tasks to complete today · 2 of 5 done");
    expect(tasksLead(5, 5)).toBe("All 5 of today’s tasks done. Well done");
    expect(lagosMinutes(new Date("2026-12-09T23:30:00Z"))).toBe(30);
  });
});
