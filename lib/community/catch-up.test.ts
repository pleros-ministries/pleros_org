import { describe, expect, it } from "vitest";
import { catchUpItems, catchUpLead, catchUpTitle } from "./catch-up";

const row = (category: "devotional" | "ministry" | "meetings", title: string, status: string) => ({ category, title, description: "", status, tone: "neutral" as const });

describe("catchUpItems", () => {
  it("puts reports first, names what's missing, and counts what's waiting", () => {
    const items = catchUpItems({ day: "2026-12-09",
      reports: [row("devotional", "Devotion", "Confirmed"), row("ministry", "Ministry", "Not reported"), row("meetings", "Meetings", "Not reported")],
      feed: { posts: 6, comments: 1 }, unread: 0,
      groups: { sent: [], sentCount: 5, total: 9, others: [{ userId: "a", name: "Grace Eze", groupName: null, silentDays: 2 }, { userId: "b", name: "Funmi Ojo", groupName: null, silentDays: 1 }, { userId: "c", name: "Samuel Adeleke", groupName: null, silentDays: 1 }], othersCount: 4 } });
    expect(items.map(item => item.key)).toEqual(["reports", "groups", "feed", "inbox"]);
    expect(items[0]).toMatchObject({ flag: "2 to fill in", detail: "Ministry and Meetings", waiting: true, href: "/dashboard/community/report?day=2026-12-09" });
    expect(items[1]).toMatchObject({ flag: "4 yet to report", detail: "5 of 9 reported today" });
    expect(items[2]).toMatchObject({ detail: "6 new posts · 1 new comment on your posts", count: 7 });
    expect(items[3]).toMatchObject({ waiting: false, detail: "No new messages", label: "Start a chat" });
    // The buttons answer in the person's words (Pastor, 10 December 2026).
    expect(items.map(item => item.label)).toEqual(["Fill them in", "See who", "Read them", "Start a chat"]);
    expect(items.filter(item => item.waiting).length).toBe(3);
  });
  it("never lists devotion to fill in: it's confirmed by Submit (Pastor, 15 December 2026)", () => {
    const items = catchUpItems({ day: "2026-12-09", reports: [row("devotional", "Devotion", "Not confirmed"), row("ministry", "Ministry", "Not reported"), row("meetings", "Meetings", "Reported")], feed: null, unread: null, groups: null });
    expect(items[0]).toMatchObject({ flag: "1 to fill in", detail: "Ministry", label: "Fill them in", waiting: true });
  });
  it("says a fully answered report is waiting to be submitted", () => {
    const items = catchUpItems({ day: "2026-12-09", reports: [row("devotional", "Devotion", "Not reported"), row("ministry", "Ministry", "Nil declared"), row("meetings", "Meetings", "Reported")], feed: null, unread: null, groups: null });
    expect(items[0]).toMatchObject({ flag: "Not submitted", detail: "Every part answered", label: "Submit", waiting: true, done: false });
  });
  it("names Online ministry first while it's unanswered (user, 16 December 2026)", () => {
    const reports = [row("devotional", "Devotion", "Not reported"), row("ministry", "Ministry", "Nil declared"), row("meetings", "Meetings", "Not reported")];
    expect(catchUpItems({ day: "2026-12-09", reports, online: false, feed: null, unread: null, groups: null })[0]).toMatchObject({ flag: "2 to fill in", detail: "Online ministry and Meetings" });
    expect(catchUpItems({ day: "2026-12-09", reports, online: true, feed: null, unread: null, groups: null })[0]).toMatchObject({ flag: "1 to fill in", detail: "Meetings" });
    expect(catchUpItems({ day: "2026-12-09", reports, online: null, feed: null, unread: null, groups: null })[0]).toMatchObject({ detail: "Meetings" });
  });
  it("is done once submitted", () => {
    const items = catchUpItems({ day: "2026-12-09", reports: [row("devotional", "Devotion", "Confirmed"), row("ministry", "Ministry", "Reported"), row("meetings", "Meetings", "Nil declared")], feed: null, unread: null, groups: null });
    expect(items[0]).toMatchObject({ done: true, waiting: false, detail: "Submitted for today", label: "View" });
  });
  it("leaves out what the person doesn't have, and nil counts as in", () => {
    const items = catchUpItems({ day: "2026-12-09", reports: [row("ministry", "Ministry", "Nil declared")], feed: null, unread: 2, groups: null });
    expect(items.map(item => item.key)).toEqual(["reports", "inbox"]);
    expect(items[0]).toMatchObject({ done: true, detail: "Submitted for today" });
    expect(items[1].detail).toBe("2 conversations with new messages");
    // One or two left: their names.
    const few = catchUpItems({ day: "2026-12-09", reports: null, feed: null, unread: null,
      groups: { sent: [], sentCount: 6, total: 8, others: [{ userId: "a", name: "Grace Eze", groupName: null, silentDays: 1 }, { userId: "b", name: "Funmi Ojo", groupName: null, silentDays: 1 }], othersCount: 2 } });
    expect(few[0]).toMatchObject({ flag: "2 yet to report", detail: "Grace Eze and Funmi Ojo" });
  });
});

describe("catchUpTitle and catchUpLead", () => {
  it("talks to the person", () => {
    expect(catchUpTitle("Tolu", 3)).toBe("Tolu, here’s what to catch up on");
    expect(catchUpTitle("Tolu", 0)).toBe("Tolu, you’re all caught up");
    expect(catchUpTitle(null, 0)).toBe("You’re all caught up");
    expect(catchUpTitle(null, 1)).toBe("Here’s what to catch up on");
    expect(catchUpLead(1)).toBe("1 thing needs you across your communities");
  });
});

describe("updates from your groups", () => {
  it("names the two busiest groups, counts the rest, and hides when nothing is new", () => {
    const base = { day: "2026-12-11", reports: null, feed: null, unread: null, groups: null };
    const items = catchUpItems({ ...base, updates: { total: 6, groups: [{ name: "Thursday prayer", posts: 3 }, { name: "Young adults", posts: 2 }, { name: "Choir", posts: 1 }] } });
    expect(items[0]).toMatchObject({ key: "updates", title: "Updates from your groups", detail: "3 in Thursday prayer · 2 in Young adults · 1 more group", waiting: true, label: "Read them" });
    expect(catchUpItems({ ...base, updates: { total: 0, groups: [] } })).toEqual([]);
  });
});

