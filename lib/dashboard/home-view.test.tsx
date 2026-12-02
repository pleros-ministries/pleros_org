import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/dashboard/month/day-report-sheet", () => ({ useDayReportSheet: () => ({ start: vi.fn(), loading: null, error: null, sheet: null }) }));

import { DashboardHomeView, homeHeading } from "@/components/dashboard/v3/home-view";
import { ReportsToday } from "@/components/dashboard/v3/reports-today";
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

test("the You home leads with My learning; reports live on Community Home", () => {
  const html = renderToStaticMarkup(<DashboardHomeView name="Ada" data={data} />);

  expect(html).toContain("My learning");
  expect(html).not.toContain("reported");
  // Podcast, Welcome Pack, Pre-SOGP and Partner each have a You tab now.
  expect(html).not.toContain("More from Pleros");
  expect(html).not.toContain("My support");
  expect(html).not.toContain("Today’s two episodes");
});

test("the learning destination uses the approved background with dynamic progress and one resume link", () => {
  const html = renderToStaticMarkup(<DashboardHomeView name="Ada" data={data} />);

  expect(html).toContain("my-learning-background-v5.webp");
  // No "My learning" label: the card opens on its level and pace (Pastor, 2 December 2026).
  expect(html).not.toContain("Open My learning");
  expect(html).toContain("30 min a day · Podcast path");
  expect(html).toContain('href="/dashboard/sogp/listen?day=4"');
  // Days belong to the month now (Pastor, 25 November 2026): the card names the series and today's parts.
  expect(html).toContain("The Reality of God’s Purpose");
  expect(html).toContain("Parts 7 and 8 today");
  expect(html).not.toContain("Day 4 is waiting");
  expect(html).toContain('aria-valuenow="1"');
  expect(html).toContain('aria-valuemax="2"');
});

test("the reports row is date-pinned and keeps the approved category summary", () => {
  const html = renderToStaticMarkup(<ReportsToday day="2026-10-16" rows={[
    { category: "devotional", title: "Devotional", description: "2 activities logged", status: "Not confirmed", tone: "amber" },
    { category: "ministry", title: "Ministry", description: "No activity logged", status: "Not reported", tone: "neutral" },
    { category: "meetings", title: "Meetings", description: "No activity declared", status: "Nil declared", tone: "lilac" },
  ]} />);

  expect(html).toContain('href="/dashboard/community/report?day=2026-10-16"');
  expect(html).toContain("Friday 16 October");
  expect(html).toContain("1 of 3 reported");
  expect(html).toContain("Not confirmed");
  expect(html).toContain("Not reported");
  expect(html).toContain("Nil declared");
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

test("the SOGP sections bring the old dashboard's day, checklist, progress and tiles onto the home", () => {
  const html = renderToStaticMarkup(<DashboardHomeView name="Ada" data={{ ...data, sogp, leaderboard: { month: "October", top: [], me: null, total: 0, points: 0 } }} />);

  expect(html).not.toContain("Week 2 of 4");
  expect(html).toContain("Welcome, Ada<span class=\"block [text-wrap:balance]\">Carry on with today’s listening</span>");
  expect(html).toContain("Friday 16 October");
  // Prayer Watch shows in today's pending list, not its own section (Pastor, 2 December 2026).
  expect(html).not.toContain(">Have you prayed today?</h2>");
  expect(html).toContain(">Check in with your community</h2>");
  expect(html).not.toContain("Your Welcome Pack");
  expect(html).not.toContain("5:30 am Prayer Watch");
  // Today is the shared month and the ticks (Pastor, 25 November 2026); podcast learners have no assessment.
  expect(html).toContain("16 days left");
  expect(html).toContain("See all of October");
  expect(html).toContain("Thursday 15 October: learnt, Prayer Watch 2 times, Bible read");
  expect(html).not.toContain("Day 5 of");
  // Today opens on what is still to do (user, 2 December 2026).
  expect(html).toContain("Catch up on your pending tasks for the day");
  expect(html).not.toContain("Assessment");
  // The Share card left Home (Pastor, 2 December); sharing stays in the player.
  expect(html).not.toContain("Share what you learnt");
  // Your progress left Home (Pastor, 2 December); the SOGP page keeps the counts.
  expect(html).not.toContain("Your progress");
  // Before anyone has points this month, the board is a quiet row.
  expect(html).toContain('href="/dashboard/leaderboard"');
  expect(html).toContain("See who’s growing this month");
  expect(html).toContain("Tolu&#x27;s group");
  // Partner moved to its own You tab; Grow together is rows with buttons.
  expect(html).not.toContain('href="/partner"');
  expect(html).toContain(">Share link<");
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

test("the learning card uses the current track's level art and falls back to the staircase", () => {
  const level3 = renderToStaticMarkup(<DashboardHomeView data={{ ...data, card: { kind: "traditional", title: "The Walk of Faith", href: "#", completed: 15, total: 24, level: 3 } }} />);
  const podcast = renderToStaticMarkup(<DashboardHomeView data={data} />);

  expect(level3).toContain("my-learning-level-3.webp");
  expect(podcast).toContain("my-learning-background-v5.webp");
});

test("Home's learning card follows Learning once SOGP is finished, after it, and when withdrawn", () => {
  const render = (card: DashboardHomeData["card"]) => renderToStaticMarkup(<DashboardHomeView data={{ ...data, card }} />);

  const finished = render({ kind: "finished", tracks: 60, certificate: true });
  expect(finished).toContain("You’ve finished SOGP");
  expect(finished).toContain("60 tracks · certificate ready");
  expect(finished).toContain('href="/dashboard/sogp/next"');
  expect(finished).not.toContain("Resume learning");

  const next = render({ kind: "next", title: "The Reality of God’s Purpose", episodeTitle: "Knowing God", episodeNumber: 3, totalDays: 30, listened: 2, finished: false, todayListened: false });
  expect(next).toContain("Episode 3 of 30 · Podcast");
  expect(next).toContain("Knowing God");
  expect(next).toContain("Listen now");
  expect(next).toContain('href="/dashboard/podcast"');

  const ended = render({ kind: "traditional", title: "Knowing God", href: "/dashboard/sogp/course/day/12", completed: 11, total: 60, ended: true });
  expect(ended).toContain("11 of 60 tracks done · cohort ended");
  expect(ended).not.toContain("Traditional SOGP");
  expect(ended).toContain("Resume learning");

  // One welcoming title, no greeting or cohort line (Pastor, 2 December 2026).
  expect(homeHeading({ kind: "traditional", title: "x", href: "#", completed: 1, total: 24 }, "Ada")).toEqual({ welcome: "Welcome, Ada", line: "Carry on with today’s teaching" });
  expect(homeHeading({ kind: "traditional", title: "x", href: "#", completed: 0, total: 24 }, "Ada")).toEqual({ welcome: "Welcome, Ada", line: "Start today’s teaching" });
  expect(homeHeading({ kind: "start", href: "#" }, "Ada")).toEqual({ welcome: "Welcome, Ada", line: "Let’s get you started" });
  expect(homeHeading({ kind: "withdrawn", title: "x" })).toEqual({ welcome: "Welcome", line: null });

  const withdrawn = render({ kind: "withdrawn", title: "Your SOGP journey" });
  expect(withdrawn).toContain("Your enrolment is withdrawn");
  expect(withdrawn).not.toContain("Resume learning");
});
