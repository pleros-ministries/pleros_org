import { describe, expect, it } from "vitest";

import { pastDayEdit, pastDayGroups, pastDayTasks, type PastDayInput } from "./past-day";
import type { HomeReport } from "./home";

const report = (category: HomeReport["category"], status: string): HomeReport => ({ category, title: category, description: "", status, tone: "neutral" });
const full: PastDayInput = {
  prayer: { watches: ["evening", "morning"], otherTimes: 1 },
  bible: { book: "Romans", chapter: 4 },
  teaching: { title: "Bibliology", heard: true },
  assessment: { done: false },
  reports: { rows: [report("ministry", "Reported"), report("meetings", "Not reported")], kinds: { evangelism: 0, discipleship: 2 } },
  online: ["whatsapp"],
  assignment: { goals: 0 },
};

describe("pastDayTasks", () => {
  it("numbers the day's tasks in Home's order, each saying what happened", () => {
    const { tasks, done, total } = pastDayTasks(full);
    expect(tasks.map(task => [task.number, task.key, task.detail])).toEqual([
      [1, "prayer", "Morning and evening watches kept · 1 other time"],
      [2, "bible", "Read, up to Romans 4"],
      [3, "teaching", "Listened · Bibliology"],
      [4, "assessment", "Not recorded"],
      [5, "online", "Shared on WhatsApp"],
      [6, "evangelism", "Not recorded"],
      [7, "discipleship", "2 people followed up"],
      [8, "meetings", "Not recorded"],
      [9, "assignment", "Not recorded"],
    ]);
    // Natural assignment keeps its number but is optional, so the count is out of eight.
    expect(tasks.at(-1)?.counted).toBe(false);
    expect([done, total]).toEqual([5, 8]);
  });

  it("leaves out what the person doesn't do, and renumbers", () => {
    const { tasks } = pastDayTasks({ ...full, assessment: null, reports: null, online: null, assignment: null, bible: true });
    expect(tasks.map(task => [task.number, task.key, task.detail])).toEqual([[1, "prayer", "Morning and evening watches kept · 1 other time"], [2, "bible", "Read"], [3, "teaching", "Listened · Bibliology"]]);
  });

  it("counts a nil day as done, and other times alone as prayer", () => {
    const { tasks } = pastDayTasks({ ...full, prayer: { watches: [], otherTimes: 2 }, reports: { rows: [report("ministry", "Nil declared"), report("meetings", "Nil declared")], kinds: { evangelism: 0, discipleship: 0 } } });
    expect(tasks.find(task => task.key === "prayer")?.detail).toBe("Prayed at 2 other times");
    expect(tasks.filter(task => ["evangelism", "discipleship", "meetings"].includes(task.key)).map(task => [task.done, task.detail])).toEqual([[true, "Nothing to report"], [true, "Nothing to report"], [true, "No meeting that day"]]);
  });

  it("groups the tasks as Home does", () => {
    expect(pastDayGroups(pastDayTasks(full).tasks).map(group => [group.key, group.tasks.length])).toEqual([["devotion", 4], ["ministry", 4], ["assignment", 1]]);
  });
});

describe("pastDayEdit", () => {
  it("lets a day be changed for seven days after it, never today or later", () => {
    expect(pastDayEdit("2026-12-08", "2026-12-11", 7)).toEqual({ editable: true, until: "2026-12-15" });
    expect(pastDayEdit("2026-12-04", "2026-12-11", 7)).toEqual({ editable: true, until: "2026-12-11" });
    expect(pastDayEdit("2026-12-03", "2026-12-11", 7).editable).toBe(false);
    expect(pastDayEdit("2026-12-11", "2026-12-11", 7).editable).toBe(false);
  });
});
