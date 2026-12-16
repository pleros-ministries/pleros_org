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

  it("puts the learning under Devotion in the Pastor's order, with sharing in Online ministry", () => {
    const tasks = homeTasks({ day, card: { kind: "traditional", title: "The Walk of Faith", href: "/t", completed: 2, total: 50, level: 1 }, today: { ...today, assessment: { complete: false, href: "/q" } }, month: month(false), minutesNow: 9 * 60 });
    expect(tasks.map(task => [task.key, task.family])).toEqual([["prayer", "devotion"], ["bible", "devotion"], ["teaching", "devotion"], ["assessment", "devotion"], ["online", "ministry"]]);
    expect(tasks.find(task => task.key === "teaching")).toMatchObject({ title: "Hearing the word", detail: "Level 1 · The Walk of Faith", action: { label: "Listen" } });
    expect(tasks.find(task => task.key === "assessment")?.title).toBe("Assessment");
    // Someone who doesn't report can still share, but it doesn't count.
    expect(tasks.find(task => task.key === "online")).toMatchObject({ canShare: true, counted: false });
    expect(tasks.find(task => task.key === "online")?.platforms).toBeUndefined();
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
    expect(split.find(task => task.key === "discipleship")).toMatchObject({ done: false, detail: "Did you disciple anyone today?" });
    const nil = homeTasks({ ...base, reports: [report("ministry", "Nil declared")], ministry: { evangelism: 0, discipleship: 0 } });
    expect(nil.filter(task => task.key === "evangelism" || task.key === "discipleship").every(task => task.done && task.detail === "Nothing to report today")).toBe(true);
    expect(split.find(task => task.key === "meetings")).toMatchObject({ family: "ministry", action: { label: "I was there" } });
  });
  it("keeps Online ministry apart from Evangelism, which is in person only", () => {
    const base = { day, today, reports: [report("ministry", "Not reported")], minutesNow: 0 };
    const find = (input: Partial<Parameters<typeof homeTasks>[0]>, key: "online" | "evangelism") => homeTasks({ ...base, ...input }).find(task => task.key === key);
    expect(find({ online: ["whatsapp", "tiktok"], ministry: { evangelism: 0, discipleship: 0 } }, "online")).toMatchObject({ done: true, counted: true, platforms: ["whatsapp", "tiktok"], detail: "Shared on WhatsApp and TikTok", canShare: true });
    expect(find({ online: ["whatsapp"], ministry: { evangelism: 0, discipleship: 0 } }, "evangelism")).toMatchObject({ done: false, detail: "Did you do any evangelism today?" });
    expect(find({ online: [], ministry: { evangelism: 2, discipleship: 0 } }, "evangelism")).toMatchObject({ done: true, detail: "2 people reached" });
    expect(find({ online: [], ministry: { evangelism: 0, discipleship: 0 } }, "online")).toMatchObject({ done: false, detail: "Did you do any online ministry today?" });
    // Online that can't be read: Online ministry is sharing only, and doesn't count.
    expect(find({ online: null }, "online")).toMatchObject({ counted: false });
    expect(find({ online: null }, "online")?.platforms).toBeUndefined();
    expect(homeTasks({ ...base, online: [] }).filter(task => task.family === "ministry").map(task => task.key)).toEqual(["online", "evangelism", "discipleship", "meetings"]);
  });
  it("asks each ministry part Yes or No until it's answered, and a No shows its reason (user, 16 December 2026)", () => {
    const base = { day, today, reports: [report("ministry", "Not reported"), report("meetings", "Not reported")], ministry: { evangelism: 0, discipleship: 0 }, online: [], minutesNow: 0 };
    const asked = homeTasks(base).filter(task => task.family === "ministry");
    expect(asked.map(task => task.ask)).toEqual(["Did you do any online ministry today?", "Did you do any evangelism today?", "Did you disciple anyone today?", "Did you attend a meeting today?"]);
    const answered = homeTasks({ ...base, reasons: { online: "Failed to engage in online ministry", evangelism: "Not my outreach day", meetings: "I couldn’t attend" } });
    const of = (key: string) => answered.find(task => task.key === key);
    expect(of("online")).toMatchObject({ done: true, detail: "Failed to engage in online ministry", reason: "Failed to engage in online ministry" });
    expect(of("online")?.ask).toBeUndefined();
    expect(of("evangelism")).toMatchObject({ done: true, detail: "Not my outreach day", reason: "Not my outreach day" });
    expect(of("discipleship")).toMatchObject({ done: false, ask: "Did you disciple anyone today?" });
    expect(of("meetings")).toMatchObject({ done: true, detail: "I couldn’t attend", reason: "I couldn’t attend" });
    // Places saved win over an older No.
    expect(homeTasks({ ...base, online: ["whatsapp"], reasons: { online: "Failed to engage in online ministry" } }).find(task => task.key === "online")).toMatchObject({ done: true, detail: "Shared on WhatsApp" });
  });
  it("asks for a path first, and drops the teaching once there's none", () => {
    expect(homeTasks({ day, card: { kind: "start", href: "/p" }, minutesNow: 0 })[0]).toMatchObject({ title: "Choose your SOGP path", action: { href: "/p" } });
    expect(homeTasks({ day, card: { kind: "finished", tracks: 50, certificate: true }, reports: [], minutesNow: 0 }).map(task => task.key)).toEqual(["prayer", "bible", "evangelism", "discipleship", "meetings"]);
    // No teaching and no online report to make: no Online ministry row.
  });
});

describe("groupTasks", () => {
  it("numbers the tasks one onwards across the three groups, keeping finished ones in place", () => {
    const tasks = homeTasks({ day, today: { ...today, teaching: { ...today.teaching, done: true } }, reports: [report("ministry", "Nil declared"), report("meetings", "Not reported")], assignment: { goals: 1 }, ministry: { evangelism: 0, discipleship: 0 }, online: [],
      month: { key: "2026-12", name: "December", todayKey: day, daysLeft: 22, daysSoFar: 9, podcast: false, days: {}, devotion: { [day]: { prayerWatch: ["morning"], prayerTimes: [], bibleDay: { plan: null, reading: null, logged: null } } } }, minutesNow: 0 });
    const groups = groupTasks(tasks);
    // Nothing moves when it's done (user, 11 December 2026): the order is the Pastor's, one to nine.
    expect(groups.families.map(family => [family.key, family.tasks.map(task => [task.number, task.key])])).toEqual([
      ["devotion", [[1, "prayer"], [2, "bible"], [3, "teaching"]]],
      ["ministry", [[4, "online"], [5, "evangelism"], [6, "discipleship"], [7, "meetings"]]],
      ["assignment", [[8, "assignment"]]],
    ]);
    expect(groups.families.find(family => family.key === "ministry")).toMatchObject({ done: 2, total: 4 });
    // Natural assignment keeps its number but is optional, never counted (user, 12 December 2026).
    expect(groups.families.find(family => family.key === "assignment")).toMatchObject({ done: 0, total: 0 });
    expect([groups.done, groups.total]).toEqual([4, 7]);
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
