// @vitest-environment happy-dom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type {
  AdminSogpData,
  AdminSogpReportCohort,
  AdminSogpReportData,
} from "@/lib/admin-query";

// recharts measures the DOM, which happy-dom can't do. Each stand-in renders
// its non-child props as JSON so the data handed to the chart is pinned.
vi.mock("recharts", () => {
  const stub = (name: string) =>
    function Stub({ children, ...props }: { children?: ReactNode } & Record<string, unknown>) {
      return (
        <div data-chart={name} data-props={JSON.stringify(props)}>
          {children}
        </div>
      );
    };
  return {
    Bar: stub("Bar"),
    BarChart: stub("BarChart"),
    CartesianGrid: stub("CartesianGrid"),
    Cell: stub("Cell"),
    ComposedChart: stub("ComposedChart"),
    Legend: stub("Legend"),
    Line: stub("Line"),
    Pie: stub("Pie"),
    PieChart: stub("PieChart"),
    ResponsiveContainer: stub("ResponsiveContainer"),
    Tooltip: stub("Tooltip"),
    XAxis: stub("XAxis"),
    YAxis: stub("YAxis"),
  };
});

const actions = vi.hoisted(() => ({
  getAdminSogpReportData: vi.fn(),
  getAdminSogpLessonRoster: vi.fn(),
  getAdminSogpLiveClassRoster: vi.fn(),
  getAdminSogpPrayerWatchRoster: vi.fn(),
}));
vi.mock("@/app/admin/_actions/read-actions", () => ({
  getAdminSogpReportData: actions.getAdminSogpReportData,
}));
vi.mock("@/app/admin/_actions/sogp-report-actions", () => ({
  getAdminSogpLessonRoster: actions.getAdminSogpLessonRoster,
  getAdminSogpLiveClassRoster: actions.getAdminSogpLiveClassRoster,
  getAdminSogpPrayerWatchRoster: actions.getAdminSogpPrayerWatchRoster,
}));
// The page that owns Metric pulls in every admin action; a stand-in keeps the
// props it receives visible.
vi.mock("@/components/ppc/admin-sogp-page", () => ({
  Metric: ({ label, value, hint }: { label: string; value: string | number; hint: string }) => (
    <div data-metric={label}>
      {label}: {value} · {hint}
    </div>
  ),
}));
vi.mock("@/components/ppc/admin-sogp-daily-by-pastor", () => ({
  DailyByPastorSection: ({ cohort }: { cohort: { id: number; title: string } }) => (
    <div data-daily-by-pastor={cohort.id}>Daily by pastor for {cohort.title}</div>
  ),
}));

import { AdminSogpReport } from "@/components/ppc/admin-sogp-report";

function makeCohort(overrides: Partial<AdminSogpReportCohort> = {}): AdminSogpReportCohort {
  return {
    id: 1,
    slug: "march",
    title: "March cohort",
    status: "completed",
    startsAt: "2026-03-01T00:00:00.000Z",
    endsAt: "2026-03-31T00:00:00.000Z",
    totalEnrollments: 12,
    statusBreakdown: { enrolled: 0, active: 0, completed: 10, withdrawn: 2 },
    averageCompletionPercent: 81.6,
    prepPhaseCompletionRate: 90,
    liveClassAttendanceRate: 70,
    prayerWatchParticipationRate: 55.4,
    certificatesIssued: 9,
    weeklyParticipation: [
      {
        week: 1,
        startsAt: "2026-03-01T00:00:00.000Z",
        endsAt: "2026-03-07T00:00:00.000Z",
        activeEnrollments: 12,
        completedAtLeastOneRequiredTrack: 10,
        completedAllRequiredTracksForWeek: 8,
        trackCompletionPercent: 66.7,
        liveClassAttendance: 9,
        liveClassAttendancePercent: 75.2,
        prayerWatchDistinctDays: 4,
        prayerWatchParticipationPercent: 40.4,
      },
    ],
    signupTrend: [
      { weekStart: "2026-02-09", signups: 4, cumulative: 4 },
      { weekStart: "2026-02-16", signups: 8, cumulative: 12 },
    ],
    ...overrides,
  };
}

const MARCH = makeCohort();
const NOVEMBER = makeCohort({
  id: 2,
  slug: "november",
  title: "November cohort",
  status: "active",
  startsAt: "2026-11-02T00:00:00.000Z",
  endsAt: "2026-12-20T00:00:00.000Z",
  totalEnrollments: 20,
  statusBreakdown: { enrolled: 2, active_track: 15, withdrawn: 3, preparing: 0 },
  averageCompletionPercent: 47.5,
  prayerWatchParticipationRate: 33.3,
  certificatesIssued: 0,
  weeklyParticipation: [
    {
      week: 1,
      startsAt: "2026-11-02T00:00:00.000Z",
      endsAt: "2026-11-08T00:00:00.000Z",
      activeEnrollments: 20,
      completedAtLeastOneRequiredTrack: 18,
      completedAllRequiredTracksForWeek: 14,
      trackCompletionPercent: 70.4,
      liveClassAttendance: 12,
      liveClassAttendancePercent: 60.5,
      prayerWatchDistinctDays: 5,
      prayerWatchParticipationPercent: 50.6,
    },
    {
      week: 2,
      startsAt: "2026-11-09T00:00:00.000Z",
      endsAt: "2026-11-15T00:00:00.000Z",
      activeEnrollments: 19,
      completedAtLeastOneRequiredTrack: 15,
      completedAllRequiredTracksForWeek: 10,
      trackCompletionPercent: 52.1,
      liveClassAttendance: 10,
      liveClassAttendancePercent: 52.6,
      prayerWatchDistinctDays: 3,
      prayerWatchParticipationPercent: 31.5,
    },
  ],
  signupTrend: [
    { weekStart: "2026-02-16", signups: 1, cumulative: 1 },
    { weekStart: "2026-10-19", signups: 19, cumulative: 20 },
  ],
});

function makeReport(overrides: Partial<AdminSogpReportData> = {}): AdminSogpReportData {
  return {
    generatedAt: "2026-12-14T08:00:00.000Z",
    cohorts: [MARCH, NOVEMBER],
    participants: [],
    leftBehind: [
      {
        enrollmentId: 501,
        cohortId: 2,
        cohortTitle: "November cohort",
        name: "Sample Learner One",
        email: "learner.one@example.com",
        currentWeek: 3,
        expectedTrackCount: 15,
        completedTrackCount: 6,
        completionPercent: 40,
        lastActivityAt: "2026-12-01T10:00:00.000Z",
        daysSinceLastActivity: 13,
        flags: ["behind_pace", "inactive_7_days"],
        pastorId: "p-1",
        pastorName: "Pastor Sample A",
      },
      {
        enrollmentId: 502,
        cohortId: 2,
        cohortTitle: "November cohort",
        name: "Sample Learner Two",
        email: "learner.two@example.com",
        currentWeek: null,
        expectedTrackCount: 15,
        completedTrackCount: 12,
        completionPercent: 80,
        lastActivityAt: null,
        daysSinceLastActivity: null,
        flags: ["inactive_7_days"],
        pastorId: null,
        pastorName: null,
      },
      {
        enrollmentId: 401,
        cohortId: 1,
        cohortTitle: "March cohort",
        name: "Sample Learner Three",
        email: "learner.three@example.com",
        currentWeek: 4,
        expectedTrackCount: 20,
        completedTrackCount: 5,
        completionPercent: 25,
        lastActivityAt: "2026-03-20T10:00:00.000Z",
        daysSinceLastActivity: 30,
        flags: ["behind_pace"],
        pastorId: "p-2",
        pastorName: "Pastor Sample B",
      },
    ],
    pastors: [
      { id: "p-1", name: "Pastor Sample A", email: "a@example.com", assignedCount: 8 },
      { id: "p-2", name: "Pastor Sample B", email: "b@example.com", assignedCount: 5 },
    ],
    unassignedCount: 3,
    pastorBreakdown: [
      {
        cohortId: 2,
        pastorId: "p-1",
        pastorName: "Pastor Sample A",
        enrollees: 8,
        averageCompletionPercent: 62.4,
        liveClassAttendanceRate: 50.5,
        prayerWatchParticipationRate: 40.2,
        leftBehindCount: 1,
        contactedCount: 6,
        neverContactedCount: 2,
        lastContactAttemptAt: "2026-12-10T09:00:00.000Z",
      },
      {
        cohortId: 2,
        pastorId: "p-2",
        pastorName: "Pastor Sample B",
        enrollees: 5,
        averageCompletionPercent: 30,
        liveClassAttendanceRate: 20,
        prayerWatchParticipationRate: 10,
        leftBehindCount: 0,
        contactedCount: 5,
        neverContactedCount: 0,
        lastContactAttemptAt: null,
      },
      {
        cohortId: 2,
        pastorId: null,
        pastorName: "Unassigned",
        enrollees: 3,
        averageCompletionPercent: 15,
        liveClassAttendanceRate: 0,
        prayerWatchParticipationRate: 0,
        leftBehindCount: 1,
        contactedCount: 0,
        neverContactedCount: 0,
        lastContactAttemptAt: null,
      },
      {
        cohortId: 1,
        pastorId: "p-1",
        pastorName: "Pastor Sample A",
        enrollees: 4,
        averageCompletionPercent: 90,
        liveClassAttendanceRate: 90,
        prayerWatchParticipationRate: 90,
        leftBehindCount: 0,
        contactedCount: 4,
        neverContactedCount: 0,
        lastContactAttemptAt: null,
      },
    ],
    ...overrides,
  };
}

function track(overrides: Partial<AdminSogpData["tracks"][number]>): AdminSogpData["tracks"][number] {
  return {
    id: 1,
    cohortId: 2,
    dayNumber: 1,
    weekNumber: 1,
    curriculumLevel: 1,
    curriculumOrder: 1,
    isRequired: true,
    liveSessionNumber: null,
    lessonId: 100,
    levelId: 1,
    lessonNumber: 1,
    title: "Teaching",
    status: "published",
    ready: true,
    ...overrides,
  };
}

const TRACKS: AdminSogpData["tracks"] = [
  track({ id: 12, dayNumber: 2, curriculumOrder: 2, lessonId: 102, title: "The local church", weekNumber: 1 }),
  track({ id: 11, dayNumber: 1, curriculumOrder: 1, lessonId: 101, title: "Salvation", weekNumber: 1 }),
  track({ id: 13, dayNumber: null, curriculumOrder: 5, lessonId: 105, title: "Extra reading", weekNumber: 2 }),
  track({ id: 21, cohortId: 1, dayNumber: 1, lessonId: 201, title: "March teaching" }),
];

function liveClass(overrides: Partial<AdminSogpData["liveClasses"][number]>): AdminSogpData["liveClasses"][number] {
  return {
    id: 1,
    cohortId: 2,
    title: "Review",
    startsAt: "2026-11-07T18:00:00.000Z",
    endsAt: "2026-11-07T19:00:00.000Z",
    status: "scheduled",
    youtubeLiveUrl: null,
    recordingUrl: null,
    isRequired: true,
    ...overrides,
  };
}

const LIVE_CLASSES: AdminSogpData["liveClasses"] = [
  liveClass({ id: 32, title: "Week 2 review", startsAt: "2026-11-14T18:00:00.000Z" }),
  liveClass({ id: 31, title: "Week 1 review", startsAt: "2026-11-07T18:00:00.000Z" }),
  liveClass({ id: 41, cohortId: 1, title: "March review" }),
];

function renderReport({
  tracks = TRACKS,
  liveClasses = LIVE_CLASSES,
}: { tracks?: AdminSogpData["tracks"]; liveClasses?: AdminSogpData["liveClasses"] } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminSogpReport tracks={tracks} liveClasses={liveClasses} />
    </QueryClientProvider>,
  );
}

function normalise(html: string) {
  return html.replace(/_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:/g, "<id>").replace(/base-ui-[\w-]+/g, "<id>");
}

function chartProps(container: HTMLElement, name: string) {
  return Array.from(container.querySelectorAll(`[data-chart="${name}"]`)).map((node) =>
    JSON.parse(node.getAttribute("data-props") ?? "{}"),
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-14T09:00:00.000Z"));
  for (const fn of Object.values(actions)) fn.mockReset();
  actions.getAdminSogpReportData.mockResolvedValue(makeReport());
  actions.getAdminSogpPrayerWatchRoster.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("AdminSogpReport: loading and empty states", () => {
  test("says the report is loading while it's fetched", async () => {
    const pending = deferred<AdminSogpReportData>();
    actions.getAdminSogpReportData.mockReturnValue(pending.promise);
    const { container } = renderReport();
    expect(screen.getByText("Loading report…")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
    await act(async () => pending.resolve(makeReport()));
    expect(await screen.findByLabelText("Cohort")).toBeInTheDocument();
  });

  test("says when the report couldn't load", async () => {
    actions.getAdminSogpReportData.mockRejectedValue(new Error("boom"));
    const { container } = renderReport();
    expect(await screen.findByText("Could not load the report.")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("says when there are no cohorts", async () => {
    actions.getAdminSogpReportData.mockResolvedValue(makeReport({ cohorts: [] }));
    const { container } = renderReport();
    expect(await screen.findByText("No cohorts to report on yet.")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("asks for the whole report with no pastor filter at first", async () => {
    renderReport();
    await screen.findByLabelText("Cohort");
    expect(actions.getAdminSogpReportData).toHaveBeenCalledWith({ pastorId: undefined });
  });
});

describe("AdminSogpReport: one cohort", () => {
  test("opens on the active cohort with its metrics, charts and tables", async () => {
    const { container } = renderReport();
    const cohortSelect = await screen.findByLabelText("Cohort");
    expect(cohortSelect).toHaveValue("2");

    expect(container.querySelector('[data-metric="Enrolled"]')).toHaveTextContent("Enrolled: 20 · active");
    expect(container.querySelector('[data-metric="Average completion"]')).toHaveTextContent(
      "Average completion: 48% · Required tracks",
    );
    expect(container.querySelector('[data-metric="Prayer watch"]')).toHaveTextContent(
      "Prayer watch: 33% · Morning prayer participation",
    );
    expect(container.querySelector('[data-metric="Left behind"]')).toHaveTextContent(
      "Left behind: 2 · Behind pace or inactive",
    );
    expect(screen.getByText("Daily by pastor for November cohort")).toBeInTheDocument();
    expect(screen.getByText("Weekly participation — November cohort")).toBeInTheDocument();
    expect(screen.getByText("Status breakdown")).toBeInTheDocument();
    expect(screen.getByText("Sign-up growth — November cohort")).toBeInTheDocument();
    expect(screen.queryByText("Cohort comparison")).not.toBeInTheDocument();
    expect(screen.queryByText("Certificates issued")).not.toBeInTheDocument();

    const barCharts = chartProps(container, "BarChart");
    expect(barCharts[0].data).toEqual([
      { name: "Week 1", "Track completion %": 70, "Live class %": 61, "Prayer watch %": 51 },
      { name: "Week 2", "Track completion %": 52, "Live class %": 53, "Prayer watch %": 32 },
    ]);
    // Pastor breakdown chart: only this cohort's rows.
    expect(barCharts[1].data).toEqual([
      { name: "Pastor Sample A", "Average completion %": 62 },
      { name: "Pastor Sample B", "Average completion %": 30 },
      { name: "Unassigned", "Average completion %": 15 },
    ]);
    // Zero counts are dropped, underscores become spaces.
    expect(chartProps(container, "Pie")[0].data).toEqual([
      { name: "enrolled", value: 2, status: "enrolled" },
      { name: "active track", value: 15, status: "active_track" },
      { name: "withdrawn", value: 3, status: "withdrawn" },
    ]);
    expect(chartProps(container, "Cell").map((cell) => cell.fill)).toEqual(["#94a3b8", "#a1a1aa", "#f43f5e"]);
    expect(chartProps(container, "ComposedChart")[0].data).toEqual(NOVEMBER.signupTrend);

    // Left behind: only this cohort.
    expect(screen.getByText("Sample Learner One")).toBeInTheDocument();
    expect(screen.getByText("Sample Learner Two")).toBeInTheDocument();
    expect(screen.queryByText("Sample Learner Three")).not.toBeInTheDocument();

    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("shows the first cohort when none is active", async () => {
    actions.getAdminSogpReportData.mockResolvedValue(
      makeReport({ cohorts: [MARCH, { ...NOVEMBER, status: "completed" }] }),
    );
    renderReport();
    expect(await screen.findByLabelText("Cohort")).toHaveValue("1");
    expect(screen.getByText("Weekly participation — March cohort")).toBeInTheDocument();
  });

  test("switches to another cohort", async () => {
    const { container } = renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Cohort"), "1");
    expect(screen.getByText("Weekly participation — March cohort")).toBeInTheDocument();
    expect(screen.getByText("Sample Learner Three")).toBeInTheDocument();
    expect(screen.queryByText("Sample Learner One")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Day 1 · March teaching/ })).toBeInTheDocument();
    expect(chartProps(container, "BarChart")[1].data).toEqual([{ name: "Pastor Sample A", "Average completion %": 90 }]);
  });

  test("left behind rows show their flags, pastor, week and last activity", async () => {
    renderReport();
    const one = (await screen.findByText("Sample Learner One")).closest("tr")!;
    expect(within(one).getByText("Behind pace")).toBeInTheDocument();
    expect(within(one).getByText("Inactive 7+ days")).toBeInTheDocument();
    expect(one).toHaveTextContent("6/15 (40%)");
    expect(one).toHaveTextContent("1 Dec 2026");
    const two = screen.getByText("Sample Learner Two").closest("tr")!;
    expect(within(two).getByText("Unassigned")).toBeInTheDocument();
    expect(within(two).getByText("Cohort ended")).toBeInTheDocument();
    expect(within(two).getByText("Never")).toBeInTheDocument();
    expect(within(two).queryByText("Behind pace")).not.toBeInTheDocument();
  });

  test("says when no one is left behind, no one enrolled and no one signed up", async () => {
    actions.getAdminSogpReportData.mockResolvedValue(
      makeReport({
        cohorts: [{ ...NOVEMBER, statusBreakdown: { enrolled: 0 }, signupTrend: [] }],
        leftBehind: [],
        pastorBreakdown: [],
      }),
    );
    const { container } = renderReport();
    expect(await screen.findByText("No participants currently flagged.")).toBeInTheDocument();
    expect(screen.getByText("No enrolments yet.")).toBeInTheDocument();
    expect(screen.getByText("No sign-ups yet.")).toBeInTheDocument();
    expect(screen.queryByText("By pastor — enrollee participation")).not.toBeInTheDocument();
    expect(container.querySelector('[data-metric="Left behind"]')).toHaveTextContent("Left behind: 0");
  });
});

describe("AdminSogpReport: all cohorts", () => {
  test("compares cohorts, lists certificates and merges sign-ups", async () => {
    const { container } = renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Cohort"), "all");

    expect(screen.getByText("Cohort comparison")).toBeInTheDocument();
    expect(screen.getByText("Certificates issued")).toBeInTheDocument();
    expect(screen.getByText("Sign-up growth — all cohorts")).toBeInTheDocument();
    expect(container.querySelector("[data-metric]")).toBeNull();
    expect(screen.queryByText(/Daily by pastor/)).not.toBeInTheDocument();
    expect(screen.queryByText("Teaching — who listened and answered")).not.toBeInTheDocument();
    expect(screen.queryByText("Reviews — who attended")).not.toBeInTheDocument();
    expect(screen.queryByText("Prayer watch — who attended")).not.toBeInTheDocument();
    expect(screen.queryByText("By pastor — enrollee participation")).not.toBeInTheDocument();

    expect(chartProps(container, "BarChart")[0].data).toEqual([
      { name: "March cohort", "Average completion %": 82 },
      { name: "November cohort", "Average completion %": 48 },
    ]);
    expect(chartProps(container, "ComposedChart")[0].data).toEqual([
      { weekStart: "2026-02-09", signups: 4, cumulative: 4 },
      { weekStart: "2026-02-16", signups: 9, cumulative: 13 },
      { weekStart: "2026-10-19", signups: 19, cumulative: 32 },
    ]);
    for (const name of ["Sample Learner One", "Sample Learner Two", "Sample Learner Three"]) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });
});

describe("AdminSogpReport: pastor filter", () => {
  test("filtering by pastor refetches, shows the banner and clears", async () => {
    renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Pastor"), "p-1");
    expect(actions.getAdminSogpReportData).toHaveBeenLastCalledWith({ pastorId: "p-1" });
    const banner = await screen.findByText(/’s enrollees\./);
    expect(banner).toHaveTextContent("Showing only Pastor Sample A’s enrollees. Clear filter");
    await userEvent.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(screen.getByLabelText("Pastor")).toHaveValue("all");
    expect(screen.queryByText(/’s enrollees\./)).not.toBeInTheDocument();
  });

  test("lists pastors with their counts and an unassigned option", async () => {
    renderReport();
    const select = await screen.findByLabelText("Pastor");
    expect(Array.from((select as HTMLSelectElement).options).map((option) => [option.value, option.text])).toEqual([
      ["all", "All pastors"],
      ["p-1", "Pastor Sample A (8)"],
      ["p-2", "Pastor Sample B (5)"],
      ["unassigned", "Unassigned (3)"],
    ]);
  });

  test("the unassigned filter reads Unassigned", async () => {
    renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Pastor"), "unassigned");
    expect(actions.getAdminSogpReportData).toHaveBeenLastCalledWith({ pastorId: "unassigned" });
    expect(await screen.findByText(/’s enrollees\./)).toHaveTextContent("Showing only Unassigned’s enrollees.");
  });

  test("a pastor missing from the list reads Selected pastor", async () => {
    renderReport();
    await screen.findByLabelText("Pastor");
    actions.getAdminSogpReportData.mockResolvedValue(makeReport({ pastors: [] }));
    const row = screen.getAllByText("Pastor Sample A").find((node) => node.tagName === "TD")!;
    await userEvent.click(row);
    expect(await screen.findByText(/Selected pastor/)).toBeInTheDocument();
  });

  test("clicking or pressing Enter or Space on a breakdown row filters by that pastor", async () => {
    renderReport();
    await screen.findByText("By pastor — enrollee participation");
    const rowOf = (name: string) =>
      screen.getAllByText(name).find((node) => node.tagName === "TD")!.closest("tr")!;

    await userEvent.click(rowOf("Pastor Sample B"));
    expect(screen.getByLabelText("Pastor")).toHaveValue("p-2");

    fireEvent.keyDown(rowOf("Pastor Sample A"), { key: "Enter" });
    expect(screen.getByLabelText("Pastor")).toHaveValue("p-1");

    fireEvent.keyDown(rowOf("Pastor Sample B"), { key: "a" });
    expect(screen.getByLabelText("Pastor")).toHaveValue("p-1");

    fireEvent.keyDown(rowOf("Unassigned"), { key: " " });
    expect(screen.getByLabelText("Pastor")).toHaveValue("unassigned");
  });

  test("breakdown rows show contact attempts, never-contacted counts and n/a for unassigned", async () => {
    renderReport();
    await screen.findByText("By pastor — enrollee participation");
    const rowOf = (name: string) =>
      screen.getAllByText(name).find((node) => node.tagName === "TD")!.closest("tr")!;
    expect(rowOf("Pastor Sample A")).toHaveTextContent("Pastor Sample A862%51%40%16/8(2 never)10 Dec 2026");
    expect(rowOf("Pastor Sample B")).toHaveTextContent("Pastor Sample B530%20%10%05/5—");
    expect(rowOf("Unassigned")).toHaveTextContent("Unassigned315%0%0%1n/a—");
    expect(rowOf("Pastor Sample A")).toHaveAttribute("tabindex", "0");
  });

  test("passes the pastor filter on to the rosters", async () => {
    actions.getAdminSogpLessonRoster.mockResolvedValue([]);
    actions.getAdminSogpLiveClassRoster.mockResolvedValue([]);
    renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Pastor"), "p-2");
    await vi.waitFor(() => expect(actions.getAdminSogpPrayerWatchRoster).toHaveBeenLastCalledWith(2, "2026-12-14", "p-2"));
    await userEvent.click(screen.getByRole("button", { name: /Day 1 · Salvation/ }));
    await vi.waitFor(() => expect(actions.getAdminSogpLessonRoster).toHaveBeenCalledWith(2, 101, "p-2"));
  });
});

describe("AdminSogpReport: teaching rosters", () => {
  test("lists this cohort's teachings in day order", async () => {
    renderReport();
    await screen.findByText("Teaching — who listened and answered");
    const section = screen.getByText("Teaching — who listened and answered").closest("section")!;
    expect(within(section).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Day 1 · SalvationWeek 1",
      "Day 2 · The local churchWeek 1",
      "Order 5 · Extra readingWeek 2",
    ]);
  });

  test("says when the cohort has no teachings", async () => {
    renderReport({ tracks: [] });
    expect(await screen.findByText("No teachings scheduled for this cohort yet.")).toBeInTheDocument();
  });

  test("opens a lesson's roster with its counts", async () => {
    const pending = deferred<unknown>();
    actions.getAdminSogpLessonRoster.mockReturnValue(pending.promise);
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Day 1 · Salvation/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Day 1 — Salvation")).toBeInTheDocument();
    expect(within(dialog).getByText("Loading roster…")).toBeInTheDocument();
    expect(actions.getAdminSogpLessonRoster).toHaveBeenCalledWith(2, 101, undefined);

    await act(async () =>
      pending.resolve([
        {
          enrollmentId: 1,
          name: "Sample Learner One",
          email: "learner.one@example.com",
          status: "active",
          audioListened: true,
          notesRead: false,
          quizPassed: true,
          highestQuizScore: 85,
          writtenApproved: false,
        },
        {
          enrollmentId: 2,
          name: "Sample Learner Four",
          email: "learner.four@example.com",
          status: "active",
          audioListened: false,
          notesRead: true,
          quizPassed: false,
          highestQuizScore: null,
          writtenApproved: true,
        },
      ]),
    );
    expect(
      await within(dialog).findByText("1/2 listened · 1/2 passed quiz · 1/2 written approved"),
    ).toBeInTheDocument();
    const row = within(dialog).getByText("learner.one@example.com").closest("tr")!;
    expect(row).toHaveTextContent("Sample Learner Onelearner.one@example.comYesNoYes(85%)No");
    const four = within(dialog).getByText("learner.four@example.com").closest("tr")!;
    expect(four).toHaveTextContent("Sample Learner Fourlearner.four@example.comNoYesNoYes");
    expect(normalise(dialog.outerHTML)).toMatchSnapshot();
  });

  test("a lesson with no day number uses its title alone", async () => {
    actions.getAdminSogpLessonRoster.mockResolvedValue([]);
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Order 5 · Extra reading/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Extra reading" })).toBeInTheDocument();
    expect(await within(dialog).findByText("0/0 listened · 0/0 passed quiz · 0/0 written approved")).toBeInTheDocument();
  });

  test("says when a lesson roster couldn't load", async () => {
    actions.getAdminSogpLessonRoster.mockRejectedValue(new Error("nope"));
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Day 2 · The local church/ }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Could not load roster.")).toBeInTheDocument();
  });

  test("closing the dialog closes the roster", async () => {
    actions.getAdminSogpLessonRoster.mockResolvedValue([]);
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Day 1 · Salvation/ }));
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByText("Day 1 — Salvation")).not.toBeInTheDocument());
  });
});

describe("AdminSogpReport: review rosters", () => {
  test("lists this cohort's reviews by date", async () => {
    renderReport();
    const section = (await screen.findByText("Reviews — who attended")).closest("section")!;
    expect(within(section).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Week 1 review7 Nov 2026",
      "Week 2 review14 Nov 2026",
    ]);
  });

  test("says when the cohort has no reviews", async () => {
    renderReport({ liveClasses: [] });
    expect(await screen.findByText("No review sessions scheduled for this cohort yet.")).toBeInTheDocument();
  });

  test("opens a review's attendance", async () => {
    const pending = deferred<unknown>();
    actions.getAdminSogpLiveClassRoster.mockReturnValue(pending.promise);
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Week 2 review/ }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Week 2 review" })).toBeInTheDocument();
    expect(within(dialog).getByText("14 Nov 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("Loading roster…")).toBeInTheDocument();
    expect(actions.getAdminSogpLiveClassRoster).toHaveBeenCalledWith(2, 32, undefined);
    await act(async () =>
      pending.resolve([
        { enrollmentId: 1, name: "Sample Learner One", email: "one@example.com", status: "active", attended: true, attendedAt: null, completionSource: "live" },
        { enrollmentId: 2, name: "Sample Learner Two", email: "two@example.com", status: "active", attended: false, attendedAt: null, completionSource: null },
        { enrollmentId: 3, name: "Sample Learner Five", email: "five@example.com", status: "active", attended: true, attendedAt: null, completionSource: "recording" },
      ]),
    );
    expect(await within(dialog).findByText("Attended (2)")).toBeInTheDocument();
    expect(within(dialog).getByText("Not attended (1)")).toBeInTheDocument();
    expect(normalise(dialog.outerHTML)).toMatchSnapshot();
  });

  test("an empty roster says none yet and everyone attended", async () => {
    actions.getAdminSogpLiveClassRoster.mockResolvedValue([]);
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Week 1 review/ }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("None yet.")).toBeInTheDocument();
    expect(within(dialog).getByText("Everyone attended.")).toBeInTheDocument();
  });

  test("says when a review roster couldn't load", async () => {
    actions.getAdminSogpLiveClassRoster.mockRejectedValue(new Error("nope"));
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: /Week 1 review/ }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Could not load roster.")).toBeInTheDocument();
  });
});

describe("AdminSogpReport: prayer watch", () => {
  test("opens on today within the cohort and changes date", async () => {
    actions.getAdminSogpPrayerWatchRoster.mockResolvedValue([
      { enrollmentId: 1, name: "Sample Learner One", email: "one@example.com", status: "active", attended: true },
      { enrollmentId: 2, name: "Sample Learner Two", email: "two@example.com", status: "active", attended: false },
    ]);
    renderReport();
    const section = (await screen.findByText("Prayer watch — who attended")).closest("section")!;
    const input = within(section).getByLabelText("Date");
    expect(input).toHaveValue("2026-12-14");
    expect(input).toHaveAttribute("min", "2026-11-02");
    expect(input).toHaveAttribute("max", "2026-12-20");
    expect(await within(section).findByText("Attended (1)")).toBeInTheDocument();
    expect(actions.getAdminSogpPrayerWatchRoster).toHaveBeenCalledWith(2, "2026-12-14", undefined);

    fireEvent.change(input, { target: { value: "2026-11-10" } });
    await vi.waitFor(() =>
      expect(actions.getAdminSogpPrayerWatchRoster).toHaveBeenLastCalledWith(2, "2026-11-10", undefined),
    );
  });

  test("clamps today to the cohort's last day", async () => {
    actions.getAdminSogpReportData.mockResolvedValue(makeReport({ cohorts: [MARCH] }));
    renderReport();
    expect(await screen.findByLabelText("Date")).toHaveValue("2026-03-31");
    await vi.waitFor(() =>
      expect(actions.getAdminSogpPrayerWatchRoster).toHaveBeenLastCalledWith(1, "2026-03-31", undefined),
    );
  });

  test("switching cohort starts the date again inside the new cohort's dates", async () => {
    renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Cohort"), "1");
    const input = screen.getByLabelText("Date");
    // Today is after March, so the date clamps to the cohort's last day.
    expect(input).toHaveValue("2026-03-31");
    expect(input).toHaveAttribute("min", "2026-03-01");
    expect(input).toHaveAttribute("max", "2026-03-31");
    await vi.waitFor(() =>
      expect(actions.getAdminSogpPrayerWatchRoster).toHaveBeenLastCalledWith(1, "2026-03-31", undefined),
    );
  });

  test("clamps today to the cohort's first day", async () => {
    actions.getAdminSogpReportData.mockResolvedValue(
      makeReport({ cohorts: [{ ...NOVEMBER, startsAt: "2027-01-04T00:00:00.000Z", endsAt: "2027-02-04T00:00:00.000Z" }] }),
    );
    renderReport();
    expect(await screen.findByLabelText("Date")).toHaveValue("2027-01-04");
  });

  test("shows loading, then an error", async () => {
    const pending = deferred<unknown>();
    actions.getAdminSogpPrayerWatchRoster.mockReturnValue(pending.promise);
    renderReport();
    const section = (await screen.findByText("Prayer watch — who attended")).closest("section")!;
    expect(within(section).getByText("Loading…")).toBeInTheDocument();
    await act(async () => pending.reject(new Error("nope")));
    expect(await within(section).findByText("Could not load attendance.")).toBeInTheDocument();
  });
});

describe("AdminSogpReport: export", () => {
  test("downloads the workbook for the chosen cohort and pastor", async () => {
    const pending = deferred<Response>();
    const fetchMock = vi.fn(() => pending.promise);
    vi.stubGlobal("fetch", fetchMock);
    const createObjectURL = vi.fn(() => "blob:report");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const clicks: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push(`${this.href}|${this.download}`);
    });

    renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Pastor"), "p-1");
    const button = await screen.findByRole("button", { name: "Export to Excel" });
    await userEvent.click(button);
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/sogp/report/export?cohortId=2&pastorId=p-1");
    expect(screen.getByRole("button", { name: "Preparing…" })).toBeDisabled();

    await act(async () => pending.resolve(new Response(new Blob(["xlsx"]), { status: 200 })));
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Export to Excel" })).toBeEnabled());
    expect(clicks).toEqual(["blob:report|sogp-report-2026-12-14.xlsx"]);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:report");
    expect(document.querySelector('a[download]')).toBeNull();
    click.mockRestore();
  });

  test("exports every cohort when all are chosen", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ error: "Too big" }), { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    renderReport();
    await userEvent.selectOptions(await screen.findByLabelText("Cohort"), "all");
    await userEvent.click(screen.getByRole("button", { name: "Export to Excel" }));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/sogp/report/export?cohortId=all&pastorId=all");
    expect(await screen.findByText("Too big")).toBeInTheDocument();
  });

  test("falls back to Export failed when the server says nothing useful", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("not json", { status: 500 })));
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    expect(await screen.findByText("Export failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export to Excel" })).toBeEnabled();
  });

  test("shows a network error's message", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("Network down"))));
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    expect(await screen.findByText("Network down")).toBeInTheDocument();
  });

  test("clears the old error on the next try", async () => {
    const second = deferred<Response>();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "First failure" }), { status: 400 }))
      .mockReturnValueOnce(second.promise);
    vi.stubGlobal("fetch", fetchMock);
    renderReport();
    await userEvent.click(await screen.findByRole("button", { name: "Export to Excel" }));
    expect(await screen.findByText("First failure")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Export to Excel" }));
    expect(screen.queryByText("First failure")).not.toBeInTheDocument();
    await act(async () => second.resolve(new Response(JSON.stringify({ error: "Second failure" }), { status: 400 })));
    expect(await screen.findByText("Second failure")).toBeInTheDocument();
  });
});
