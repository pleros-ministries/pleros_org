import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

vi.mock("@/app/(site)/dashboard/community/_actions/report-card-actions", () => ({ saveReportCardViewAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/dashboard/month/day-report-sheet", () => ({ useDayReportSheet: () => ({ start: vi.fn(), loading: null, error: null, sheet: null }) }));
vi.mock("@/app/(site)/dashboard/community/_actions/reporting-v3-actions", () => ({ listSavedReportContactsAction: vi.fn(), createPrivateContactAction: vi.fn(), saveUnifiedMinistryAction: vi.fn() }));
vi.mock("@/app/_actions/sogp-learning-actions", () => ({ setSogpListenedAction: vi.fn() }));
vi.mock("@/app/(site)/dashboard/community/_actions/report-popup-actions", () => ({ logPlanReadingAction: vi.fn() }));
vi.mock("@/app/_actions/prayer-watch-actions", () => ({ togglePrayerWatchAttendanceAction: vi.fn() }));
vi.mock("@/components/sogp/share-learning-progress-dialog", () => ({ ShareLearningProgressDialog: () => null }));
vi.mock("@/components/dashboard/month/month-calendar", () => ({ DayDetail: () => null }));
vi.mock("@/app/(site)/dashboard/community/_actions/report-answer-actions", () => ({ listOwnVenuesAction: vi.fn(), saveMeetingAction: vi.fn(), saveNoReasonAction: vi.fn(), updateMeetingAction: vi.fn(), clearNoReasonAction: vi.fn() }));

import { DashboardHomeView } from "@/components/dashboard/v3/home-view";
import type { DashboardHomeData } from "./home";

const data: DashboardHomeData = {
  day: "2026-10-16",
  card: {
    kind: "podcast",
    pace: 2,
    href: "/dashboard/sogp/listen?day=4",
    series: "The Reality of God’s Purpose",
    dayNumber: 4,
    episodes: [
      { part: "Part 7", duration: "15:00", durationSeconds: 900, positionSeconds: 900, listened: true },
      { part: "Part 8", duration: "14:00", durationSeconds: 840, positionSeconds: 0, listened: false },
    ],
  },
  learning: {
    title: "Day 4 is waiting for you",
    href: "/dashboard/sogp/listen?day=4",
    action: "Resume listening",
    completed: 7,
    total: 30,
    enrolled: true,
    unit: "episodes",
    pathLabel: "30 min a day · Podcast path",
  },
};

test("the You home opens on the day's tasks, each in its own box (Pastor, 11 December 2026)", () => {
  const html = renderToStaticMarkup(<DashboardHomeView name="Ada" data={data} />);

  expect(html).toContain("Welcome, Ada<span>It’s another day in God’s purpose</span>");
  expect(html).toContain("You have this task to complete today · 0 of 1 done");
  expect(html).toContain(">Hearing the word<");
  expect(html).toContain('href="/dashboard/sogp/listen?day=4&amp;play=1"');
  // No cards, art or numbers (Pastor and user, 11 December 2026).
  expect(html).not.toContain("my-learning-background-v5.webp");
  expect(html).not.toContain("home-cards/");
  expect(html).not.toContain(">Report<");
});

const sogp: NonNullable<DashboardHomeData["sogp"]> = {
  cohortTitle: "SOGP October 2026",
  weekLabel: "Week 2 of 4",
  today: {
    dateKey: "2026-10-16", dateLabel: "Friday 16 October", done: 1, total: 2,
    teaching: { title: "Walk of Faith · Part 5", href: "/dashboard/sogp/listen?day=5", done: false, dayNumber: null, podcast: true, questionGuid: null },
    prayerWatch: { complete: true },
    assessment: null,
    review: { title: "Level 2 group review", when: "Sunday 18 October", href: null, complete: false },
  },
  month: { key: "2026-10", name: "October", todayKey: "2026-10-16", daysLeft: 16, daysSoFar: 16, podcast: true, days: {
    "2026-10-15": { dateKey: "2026-10-15", learning: { title: "Walk of Faith", meta: "Part 4", done: true }, prayer: 2, bible: true },
    "2026-10-16": { dateKey: "2026-10-16", learning: { title: "Walk of Faith", meta: "Part 5", done: false }, prayer: 1, bible: false },
  } },
  group: { kind: "member", groupName: "SOGP Discipleship Group", leaderFirstName: "Tolu" },
};

test("people who report get the nine tasks numbered under three groups, and nil counts as done", () => {
  const html = renderToStaticMarkup(<DashboardHomeView name="Ada" data={{ ...data, sogp, tasks: { minutesNow: 600, assignment: { goals: 0 }, online: [], reports: [
    { category: "devotional", title: "Devotion", description: "", status: "Not reported", tone: "neutral" },
    { category: "ministry", title: "Ministry", description: "", status: "Nil declared", tone: "lilac" },
    { category: "meetings", title: "Meetings", description: "", status: "Not reported", tone: "neutral" },
  ] } }} />);

  // Prayer Watch (1 recorded) and both ministry tasks (nil) are done; Bible, teaching, Online ministry and
  // meetings are left. Eight numbered tasks, the optional natural assignment not counted (user, 12 December 2026).
  expect(html).toContain("You have these tasks to complete today · 3 of 7 done");
  expect(html).toContain("Nothing to report today");
  expect(html).toContain("Natural assignment<small>· optional</small>");
  expect(html).toContain('aria-hidden="true">8</span>');
  // Evangelism and discipleship are separate tasks, and Online ministry apart from them, with Share and Report.
  expect(html).toContain(">Evangelism<");
  expect(html).toContain(">Discipleship<");
  expect(html).toContain(">Online ministry<");
  // Home's ministry parts are plus buttons; Yes or No is for My reports (user, 16 December 2026).
  expect(html).toContain("Share the word online, then say where");
  expect(html).toContain("A service or meeting you attended");
  expect(html).not.toContain(">In person<");
  expect(html).not.toContain(">Yes</button>");
  expect(html).not.toContain("Did you attend a meeting today?");
  expect(html).toContain('href="/dashboard/assignment?day=2026-10-16"');
  // No note under the list (user, 9 December 2026).
  expect(html).not.toContain("Reporting a task here files it in My reports");
});

test("Home previews this month’s board for everyone, with you after the top three", () => {
  const leaderboard = { month: "November", top: [
    { rank: 1, name: "Ada", points: 214, isMe: false },
    { rank: 2, name: "Tolu", points: 198, isMe: false },
    { rank: 3, name: "Kemi", points: 151, isMe: false },
    { rank: 4, name: "Sam", points: 120, isMe: true },
  ], me: { rank: 4, points: 120 }, total: 19, points: 120 };
  const html = renderToStaticMarkup(<DashboardHomeView data={{ ...data, leaderboard }} />);

  expect(html).toContain("November leaderboard");
  expect(html).toContain("You’re #4 of 19 · 120 pts");
  expect(html).toContain('href="/dashboard/leaderboard"');
  expect(html).not.toContain("cohort");
  expect(html).toContain(">You<");
});

test("a learner without a path is asked to choose one first", () => {
  const html = renderToStaticMarkup(<DashboardHomeView data={{ ...data, card: { kind: "start", href: "/dashboard/sogp/path" } }} />);
  expect(html).toContain("Choose your SOGP path");
  expect(html).toContain('href="/dashboard/sogp/path"');
});
