// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { ADMIN_QUERY_KEYS, type AdminDashboardData } from "@/lib/admin-query";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const getAdminDashboardData = vi.fn();
vi.mock("@/app/admin/_actions/read-actions", () => ({
  getAdminDashboardData: () => getAdminDashboardData(),
}));

import { AdminDashboardClient } from "@/components/ppc/admin-dashboard-client";

const DATA: AdminDashboardData = {
  canManageContent: true,
  currentStaffId: "staff-me",
  overviewCards: [
    { label: "Active learners", value: 42, hint: "In the last 7 days" },
    { label: "Average progress", value: "38%", hint: "Across all levels" },
    { label: "Pending reviews", value: 5, hint: "Written work" },
    { label: "Open Q&A", value: 3, hint: "Threads" },
  ],
  stats: { activeStudents: 42, averageProgress: 38, pendingReviews: 5, openQa: 3 },
  counts: { registrants: 120, welcomeOnly: 10, users: 98, publishedLessons: 46 },
  reviewOwnership: { mine: 2, unassigned: 3, mineHint: "Two reviews are yours", unassignedHint: "Three need a reviewer" },
  qaOwnership: { mine: 1, unassigned: 4, mineHint: "One thread is yours", unassignedHint: "Four threads need someone" },
  reviewPressure: { hint: "Oldest is 3 days" },
  qaPressure: { hint: "Oldest is 2 days" },
  contentDebt: {
    readyDraftLessons: 2,
    incompleteDraftLessons: 4,
    publishedWithGaps: 1,
    totalDebt: 7,
    topItems: [
      { id: 1, title: "Lesson 12", detail: "No audio", tone: "warning" },
      { id: 2, title: "Lesson 14", detail: "Draft", tone: "default" },
    ],
  },
  staffAccessSummary: {
    totalStaff: 6,
    admins: 2,
    instructors: 4,
    pendingInvites: 1,
    expiredInvites: 2,
    acceptedInvites: 5,
    hint: "1 invite pending",
  },
  reviewQueuePreview: [
    {
      id: 11,
      userId: "student-1",
      studentName: "Ada Obi",
      levelId: 1,
      lessonNumber: 3,
      lessonTitle: "Foundations of faith",
      status: "pending_review",
      assignedToId: "staff-me",
      submittedAt: "2026-12-10T12:00:00.000Z",
    },
  ],
  qaPreview: [
    {
      id: 21,
      subject: "Grace question",
      studentName: "Bola Ade",
      levelId: 2,
      lessonNumber: 7,
      assignedToId: null,
      createdAt: "2026-12-11T12:00:00.000Z",
    },
  ],
};

const instructorData: AdminDashboardData = {
  ...DATA,
  canManageContent: false,
  staffAccessSummary: null,
  reviewOwnership: { ...DATA.reviewOwnership, mine: 0 },
  qaOwnership: { ...DATA.qaOwnership, mine: 0 },
  contentDebt: { ...DATA.contentDebt, topItems: [] },
  reviewQueuePreview: [],
  qaPreview: [],
};

const normalise = (html: string) => html.replace(/_r_[a-z0-9]+_|:r[a-z0-9]+:/gi, "_rid_");

function renderWith(seed?: AdminDashboardData) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seed) queryClient.setQueryData(ADMIN_QUERY_KEYS.dashboard, seed);
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminDashboardClient />
    </QueryClientProvider>,
  );
}

const quickActions = () => screen.getByText("Quick actions").closest("article")!;
const quickAction = (name: string) => within(quickActions()).getByText(name, { selector: "p" }).closest("a")!;

beforeEach(() => {
  getAdminDashboardData.mockReset();
  getAdminDashboardData.mockResolvedValue(DATA);
});

describe("AdminDashboardClient", () => {
  test("shows a skeleton while the data loads", async () => {
    let resolve!: (value: AdminDashboardData) => void;
    getAdminDashboardData.mockReturnValue(new Promise((r) => (resolve = r)));
    const { container } = renderWith();
    expect(screen.getByLabelText("Loading dashboard")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading course operations")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
    resolve(DATA);
    expect(await screen.findByText("Quick actions")).toBeInTheDocument();
  });

  test("says when the data could not be loaded", async () => {
    getAdminDashboardData.mockRejectedValue(new Error("boom"));
    const { container } = renderWith();
    expect(await screen.findByText("Dashboard data could not be loaded. Try again shortly.")).toBeInTheDocument();
    expect(screen.getByText("Course operations overview")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("fetches the data through the query", async () => {
    renderWith();
    expect(await screen.findByText("Quick actions")).toBeInTheDocument();
    expect(getAdminDashboardData).toHaveBeenCalledTimes(1);
  });

  test("renders an admin's dashboard unchanged", () => {
    const { container } = renderWith(DATA);
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("renders an instructor's dashboard unchanged", () => {
    const { container } = renderWith(instructorData);
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("shows the overview cards", () => {
    renderWith(DATA);
    for (const card of DATA.overviewCards) {
      expect(screen.getByText(card.label)).toBeInTheDocument();
      expect(screen.getByText(card.hint)).toBeInTheDocument();
    }
  });

  test("quick actions lead with assigned work when there is some", () => {
    renderWith(DATA);
    expect(quickAction("Review queue")).toHaveAttribute("href", "/admin/review");
    expect(quickAction("Review queue")).toHaveTextContent("2 assigned to you · 3 waiting for pickup");
    expect(quickAction("Q&A inbox")).toHaveAttribute("href", "/admin/qa");
    expect(quickAction("Q&A inbox")).toHaveTextContent("1 assigned to you · 4 waiting for pickup");
    expect(quickAction("Learners")).toHaveAttribute("href", "/admin/students");
    expect(quickAction("Staff access")).toHaveAttribute("href", "/admin/staff");
    expect(quickAction("Staff access")).toHaveTextContent("6 staff accounts · 1 invite pending");
    expect(quickAction("Content authoring")).toHaveAttribute("href", "/admin/content");
    expect(quickAction("Content authoring")).toHaveTextContent("4 incomplete · 2 ready");
  });

  test("quick actions show pickup and pressure when nothing is assigned, without admin links", () => {
    renderWith(instructorData);
    expect(quickAction("Review queue")).toHaveTextContent("3 waiting for pickup · oldest is 3 days");
    expect(quickAction("Q&A inbox")).toHaveTextContent("4 waiting for pickup · oldest is 2 days");
    expect(within(quickActions()).queryByText("Staff access")).not.toBeInTheDocument();
    expect(quickAction("Notification settings")).toHaveAttribute("href", "/admin/notifications");
    expect(quickAction("Notification settings")).toHaveTextContent("Monitor reminder policy and delivery channels");
    expect(screen.queryByRole("link", { name: "Open controls" })).not.toBeInTheDocument();
  });

  test("the platform snapshot shows totals, staff and the content watchlist", () => {
    renderWith(DATA);
    const snapshot = screen.getByText("Platform snapshot").closest("article")!;
    expect(within(snapshot).getByRole("link", { name: "Open controls" })).toHaveAttribute("href", "/admin/platform");
    expect(within(snapshot).getByText("98")).toBeInTheDocument();
    expect(within(snapshot).getByText("46")).toBeInTheDocument();
    expect(within(snapshot).getByText("2 ready to publish")).toBeInTheDocument();
    expect(within(snapshot).getByText("7 total content debt")).toBeInTheDocument();
    expect(within(snapshot).getByText("2 admins · 4 instructors")).toBeInTheDocument();
    expect(within(snapshot).getByText("2 expired · 5 accepted")).toBeInTheDocument();
    const warning = within(snapshot).getByText("Lesson 12").closest(".rounded-sm")!;
    expect(warning).toHaveClass("border-amber-200");
    expect(within(snapshot).getByText("Lesson 14").closest(".rounded-sm")).toHaveClass("border-zinc-200");
  });

  test("an empty watchlist says so and staff totals are hidden without access", () => {
    renderWith(instructorData);
    const snapshot = screen.getByText("Platform snapshot").closest("article")!;
    expect(within(snapshot).getByText("No draft lessons waiting on admin action.")).toBeInTheDocument();
    expect(within(snapshot).queryByText("Staff accounts")).not.toBeInTheDocument();
    expect(within(snapshot).queryByText("Staff invites")).not.toBeInTheDocument();
  });

  test("the assignment snapshot picks the hint by ownership", () => {
    const { unmount } = renderWith(DATA);
    let card = screen.getByText("Assignment snapshot").closest("article")!;
    expect(within(card).getByText("2 mine")).toBeInTheDocument();
    expect(within(card).getByText("Two reviews are yours")).toBeInTheDocument();
    expect(within(card).getByText("One thread is yours")).toBeInTheDocument();
    unmount();
    renderWith(instructorData);
    card = screen.getByText("Assignment snapshot").closest("article")!;
    expect(within(card).getAllByText("0 mine")).toHaveLength(2);
    expect(within(card).getByText("Three need a reviewer")).toBeInTheDocument();
    expect(within(card).getByText("Four threads need someone")).toBeInTheDocument();
  });

  test("the previews list their rows with links to everything", () => {
    renderWith(DATA);
    const links = screen.getAllByRole("link", { name: "View all" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/admin/review", "/admin/qa"]);
    expect(screen.getAllByText("Ada Obi").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Grace question").length).toBeGreaterThan(0);
  });
});
