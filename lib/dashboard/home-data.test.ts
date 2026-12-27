import { beforeEach, expect, test, vi } from "vitest";

const reads = vi.hoisted(() => ({ course: vi.fn(), learning: vi.fn(), activities: vi.fn(), devotional: vi.fn(), declarations: vi.fn(), support: vi.fn(), context: vi.fn(), journey: vi.fn(), facts: vi.fn(), leaderboard: vi.fn(), group: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/community/context", () => ({ getCommunityContext: reads.context }));
vi.mock("@/lib/db/queries/sogp", () => ({ getSogpDashboardData: reads.course }));
vi.mock("@/lib/db/queries/sogp-learning", () => ({ getOwnSogpLearning: reads.learning }));
vi.mock("@/lib/db/queries/ministry-activities", () => ({ listActivitiesForDay: reads.activities, getDayActivity: reads.devotional }));
vi.mock("@/lib/db/queries/daily-report-declarations", () => ({ getOwnDailyDeclarations: reads.declarations }));
vi.mock("@/lib/db/queries/community-discipleship", () => ({ getOwnDisciplerSummary: reads.support }));
vi.mock("@/lib/db/queries/sogp-journey", () => ({ getActiveSogpJourney: reads.journey }));
vi.mock("@/lib/db/queries/sogp-certification-facts", () => ({ getOwnCertificationFacts: reads.facts }));
vi.mock("@/lib/db/queries/monthly-leaderboard", () => ({ getMonthlyLeaderboard: reads.leaderboard }));
vi.mock("@/lib/db/queries/sogp-discipleship", () => ({ getHomeDiscipleshipSummary: reads.group }));
vi.mock("@/lib/sogp/daily-date", () => ({ lagosToday: () => "2026-10-13" }));
vi.mock("@/lib/db/queries/natural-assignment", () => ({ getNaturalAssignmentSummary: async () => ({ goals: 0, todos: 0, done: 0 }) }));
vi.mock("@/lib/db/queries/app-install", () => ({ getAppInstalledAt: async () => new Date("2026-10-01T00:00:00Z") }));
import { buildMonthlyLeaderboard, monthWindow } from "@/lib/leaderboard/monthly";
import { getDashboardHomeData } from "./home-data";
import { getTodayReports } from "./today-reports";
import type { getDashboardViewer } from "./viewer";

function viewer(enabled = true) {
  return { session: { user: { id: "own-user" } }, capabilities: { sogpEnrolled: enabled, reporting: enabled, community: enabled } } as NonNullable<Awaited<ReturnType<typeof getDashboardViewer>>>;
}
beforeEach(() => {
  vi.clearAllMocks();
  reads.learning.mockResolvedValue(null);
  reads.context.mockResolvedValue({ userId: "own-user" });
  reads.course.mockResolvedValue({
    enrollment: { email: "PRIVATE_EMAIL", phone: "PRIVATE_PHONE" },
    tracks: [
      { dayNumber: 1, accessible: true, completed: true, lesson: { title: "Completed", status: "published", notesContent: "PRIVATE_NOTES" } },
      { dayNumber: 2, accessible: false, completed: false, lesson: { title: "Locked", status: "published" } },
      { dayNumber: 3, accessible: true, completed: false, lesson: { title: "Next lesson", status: "published" } },
    ],
  });
  reads.activities.mockResolvedValue([{ kind: "outreach", note: "PRIVATE_NOTE" }]);
  reads.devotional.mockResolvedValue({ bible: null, prayerWatch: ["morning"], podcastEpisodes: 0, sogp: null });
  reads.declarations.mockResolvedValue([]);
  reads.support.mockResolvedValue(null);
  reads.journey.mockResolvedValue(null);
  reads.facts.mockResolvedValue(null);
  reads.leaderboard.mockResolvedValue(null);
  reads.group.mockResolvedValue({ kind: "none" });
});
test("the You home resumes the selected podcast path without awarding traditional credit",async () => {
  reads.learning.mockResolvedValue({ path: "podcast_two",revision: 2,plan: { episodesPerDay: 2,episodeGuids: ["a","b","c","d"],historyEpisodeGuids: ["older"] },progress: { listenedEpisodeGuids: ["a","older"],playbackPositions: [] } });
  const data = await getDashboardHomeData(viewer());
  expect(data.learning).toMatchObject({ title: "Day 1 is waiting for you",href: "/dashboard/sogp/listen?day=1",completed: 2,total: 5,unit: "episodes",pathLabel: "30 min a day · Podcast path" });
});

test("someone only following new episodes isn't asked to build a plan, and keeps the podcast path", async () => {
  reads.learning.mockResolvedValue({ path: "podcast_one",revision: 2,plan: null,followsNewSince: "2026-10-13",progress: { listenedEpisodeGuids: [],playbackPositions: [] } });
  const data = await getDashboardHomeData(viewer());
  expect(data.card?.kind).not.toBe("start");
  expect(data.card?.kind).not.toBe("traditional");
  expect(data.learning.pathLabel).toBe("New episodes · Podcast path");
});

test("home reads are self-scoped, use the existing access rules, and expose a narrow DTO", async () => {
  const data = await getDashboardHomeData(viewer());
  expect(reads.course).toHaveBeenCalledWith("own-user");
  // Today's tasks read the viewer's own reports (Pastor, 6 December 2026), counted, never their notes.
  expect(reads.activities).toHaveBeenCalledWith("own-user", "2026-10-13");
  expect(reads.declarations).toHaveBeenCalledWith("own-user", "2026-10-13");
  expect(reads.context).not.toHaveBeenCalled();
  expect(reads.support).not.toHaveBeenCalled();
  expect(data.learning).toMatchObject({ title: "Next lesson", href: "/dashboard/sogp/course/day/3", completed: 1, total: 3 });
  expect(JSON.stringify(data)).not.toContain("PRIVATE_");
});
test("missing capabilities skip course/report/support reads rather than granting access", async () => {
  const data = await getDashboardHomeData(viewer(false));
  expect(reads.course).not.toHaveBeenCalled();
  expect(reads.activities).not.toHaveBeenCalled();
  expect(reads.declarations).not.toHaveBeenCalled();
  expect(reads.support).not.toHaveBeenCalled();
  expect(data.learning.href).toBe("/sogp/enrol");
});
test("read failures propagate to the error boundary instead of manufacturing zero counts", async () => {
  reads.course.mockRejectedValue(new Error("read failed"));
  await expect(getDashboardHomeData(viewer())).rejects.toThrow("read failed");
});

test("Community Home's reports read only your own day, and hide on a failed read", async () => {
  const today = await getTodayReports("own-user");
  expect(reads.activities).toHaveBeenCalledWith("own-user", "2026-10-13");
  expect(reads.declarations).toHaveBeenCalledWith("own-user", "2026-10-13");
  expect(today?.rows.map(row => row.category)).toEqual(["devotional", "ministry", "meetings"]);
  expect(JSON.stringify(today)).not.toContain("PRIVATE_");

  reads.activities.mockRejectedValue(new Error("read failed"));
  expect(await getTodayReports("own-user")).toBeNull();
});

test("everyone signed in gets this month’s board, enrolled or not; hidden, they see it without themselves", async () => {
  const people = ["Ada", "Tolu", "Kemi", "Chidi", "Funmi", "Ife"].map((name, index) => ({ userId: `u-${index}`, firstName: name, alias: null, hidden: false, counts: { learningDays: 10 - index, prayerSessions: 0, bibleDays: 0, invitations: 0 } }));
  const own = { userId: "own-user", firstName: "Sam", alias: null, hidden: false, counts: { learningDays: 9, prayerSessions: 0, bibleDays: 0, invitations: 0 } };
  const board = (hidden: boolean) => buildMonthlyLeaderboard({ month: monthWindow("2026-10-13"), viewerId: "own-user", viewer: { firstName: "Sam", alias: null, hidden }, people: [...people, { ...own, hidden }] });

  reads.leaderboard.mockResolvedValue(board(false));
  const data = await getDashboardHomeData(viewer(false));
  expect(reads.leaderboard).toHaveBeenCalledWith("own-user");
  expect(data.leaderboard).toMatchObject({ month: "October", total: 7, me: { rank: 2, points: 45 }, points: 45 });
  expect(data.leaderboard?.top).toHaveLength(5);
  expect(JSON.stringify(data.leaderboard)).not.toContain("u-");

  reads.leaderboard.mockResolvedValue(board(true));
  const hidden = await getDashboardHomeData(viewer(false));
  expect(hidden.leaderboard).toMatchObject({ total: 6, me: null, points: 45 });
  expect(hidden.leaderboard?.top.some(row => row.isMe)).toBe(false);
});

test("an unreadable board leaves Home without it", async () => {
  reads.leaderboard.mockRejectedValue(new Error("board failed"));
  const data = await getDashboardHomeData(viewer(true));
  expect(data.leaderboard).toBeNull();
});

test("the SOGP projection degrades to hidden when the journey cannot load", async () => {
  reads.journey.mockRejectedValue(new Error("journey failed"));
  const data = await getDashboardHomeData(viewer(true));
  expect(data.sogp).toBeNull();
});
