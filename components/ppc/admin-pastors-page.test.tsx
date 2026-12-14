// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type {
  AdminForPastorFlag,
  PastorSummary,
  RegionWithPastor,
  SogpEnrolleeForAssignment,
} from "@/lib/db/queries/pastor-followups";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

const actions = vi.hoisted(() => ({
  assignPastorToEnrollment: vi.fn(),
  bulkAssignPastorToAllInRegion: vi.fn(),
  removePastorRegionAssignment: vi.fn(),
  setAdminAsPastor: vi.fn(),
  setPastorRegionAssignment: vi.fn(),
  unassignPastorFromEnrollment: vi.fn(),
}));
vi.mock("@/app/admin/_actions/pastor-actions", () => actions);

import { AdminPastorsPage } from "@/components/ppc/admin-pastors-page";

const NOW = new Date("2026-12-14T12:00:00.000Z");

const pastors: PastorSummary[] = [
  {
    id: "p1",
    name: "Grace Bello",
    email: "grace@example.com",
    assignedCount: 4,
    contactedCount: 2,
    lastContactedAt: "2026-12-14T09:00:00.000Z",
    reviewedCount: 1,
    lastReviewedAt: "2026-12-14T11:30:00.000Z",
  },
  {
    id: "p2",
    name: "Samuel Okafor",
    email: "samuel@example.com",
    assignedCount: 0,
    contactedCount: 0,
    lastContactedAt: null,
    reviewedCount: 0,
    lastReviewedAt: null,
  },
  {
    id: "p3",
    name: "Ruth Adeleke",
    email: "ruth@example.com",
    assignedCount: 1,
    contactedCount: 1,
    lastContactedAt: "2026-12-11T12:00:00.000Z",
    reviewedCount: 0,
    lastReviewedAt: null,
  },
  {
    id: "p4",
    name: "John Eze",
    email: "john@example.com",
    assignedCount: 1,
    contactedCount: 0,
    lastContactedAt: null,
    reviewedCount: 1,
    lastReviewedAt: "2026-12-14T11:59:50.000Z",
  },
];

const admins: AdminForPastorFlag[] = [
  { id: "a1", name: "Tola Ade", email: "tola@example.com", role: "super_admin", isPastor: true },
  { id: "a2", name: "Kemi Ola", email: "kemi@example.com", role: "admin", isPastor: false },
];

const regions: RegionWithPastor[] = [
  { unitId: 10, unitName: "Lagos", pastorUserId: "p1", pastorName: "Grace Bello", enrolleeCount: 3 },
  { unitId: 11, unitName: "Abuja", pastorUserId: null, pastorName: null, enrolleeCount: 1 },
  { unitId: 12, unitName: "Ibadan", pastorUserId: "p2", pastorName: "Samuel Okafor", enrolleeCount: 0 },
  { unitId: 13, unitName: "Enugu", pastorUserId: "p3", pastorName: "Ruth Adeleke", enrolleeCount: 1 },
];

const enrollees: SogpEnrolleeForAssignment[] = [
  {
    enrollmentId: 1,
    name: "Ada Nwosu",
    email: "ada@example.com",
    phone: "+2348011112222",
    whatsappConsent: true,
    cohortTitle: "December cohort",
    pastorUserId: "p1",
    pastorName: "Grace Bello",
  },
  {
    enrollmentId: 2,
    name: "Bayo Smith",
    email: "bayo@example.com",
    phone: "+2348033334444",
    whatsappConsent: false,
    cohortTitle: "November cohort",
    pastorUserId: null,
    pastorName: null,
  },
  {
    enrollmentId: 3,
    name: "Chika Obi",
    email: "chika@sample.org",
    phone: "+447700900123",
    whatsappConsent: true,
    cohortTitle: "December cohort",
    pastorUserId: null,
    pastorName: null,
  },
];

type Props = Parameters<typeof AdminPastorsPage>[0];

function renderPage(overrides: Partial<Props> = {}) {
  return render(
    <AdminPastorsPage
      pastors={pastors}
      enrollees={enrollees}
      admins={admins}
      regions={regions}
      {...overrides}
    />,
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function normalise(html: string) {
  return html.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, "_id_");
}

function section(name: string) {
  return screen.getByRole("heading", { level: 2, name }).closest("section") as HTMLElement;
}

function enrolleeNames() {
  const rows = within(section("SOGP enrollees")).getAllByRole("row").slice(1);
  return rows.map((row) => within(row).queryAllByText(/./)[0]?.textContent);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  for (const fn of Object.values(actions)) fn.mockReset();
  refresh.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("AdminPastorsPage", () => {
  test("full markup with data", () => {
    const { container } = renderPage();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("full markup when every list is empty", () => {
    const { container } = renderPage({ pastors: [], enrollees: [], admins: [], regions: [] });
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("header and empty states", () => {
    renderPage({ pastors: [], enrollees: [], admins: [], regions: [] });
    expect(screen.getByRole("heading", { level: 1, name: "Pastors" })).toBeInTheDocument();
    expect(
      screen.getByText("Assign pastors to SOGP enrollees and track follow-up activity."),
    ).toBeInTheDocument();
    expect(screen.getByText("No pastors yet. Invite one from Staff.")).toBeInTheDocument();
    expect(screen.getByText("No admins yet.")).toBeInTheDocument();
    expect(screen.getByText("No regions yet.")).toBeInTheDocument();
    expect(screen.getByText("No enrollees match.")).toBeInTheDocument();
  });

  test("pastor activity rows link to each pastor's enrollees and show the latest activity", () => {
    renderPage();
    const activity = section("Pastor activity");
    const link = within(activity).getByRole("link", { name: "Grace Bello" });
    expect(link).toHaveAttribute("href", "/admin/my-enrollees?pastorId=p1");
    const rows = within(activity).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.lastElementChild?.textContent)).toEqual([
      "30m ago",
      "Never",
      "3d ago",
      "just now",
    ]);
    expect(within(rows[0]).getByText("grace@example.com")).toBeInTheDocument();
    expect(
      Array.from(rows[0].querySelectorAll("td"))
        .slice(1, 4)
        .map((td) => td.textContent),
    ).toEqual(["4", "2", "1"]);
  });

  test("relative time shows hours", () => {
    renderPage({
      pastors: [{ ...pastors[1], lastContactedAt: "2026-12-14T07:00:00.000Z" }],
    });
    const row = within(section("Pastor activity")).getAllByRole("row")[1];
    expect(row.lastElementChild?.textContent).toBe("5h ago");
  });

  test("admins show role and the pastor flag", () => {
    renderPage();
    const adminsSection = section("Admins");
    expect(within(adminsSection).getByText("super admin")).toBeInTheDocument();
    const boxes = within(adminsSection).getAllByRole("checkbox");
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
    expect(within(adminsSection).getByText("Yes")).toBeInTheDocument();
    expect(within(adminsSection).getByText("No")).toBeInTheDocument();
  });

  test("toggling an admin's pastor flag saves, disables controls while saving, then refreshes", async () => {
    const user = userEvent.setup();
    const save = deferred<void>();
    actions.setAdminAsPastor.mockReturnValue(save.promise);
    renderPage();
    const box = within(section("Admins")).getAllByRole("checkbox")[1];
    await user.click(box);
    expect(actions.setAdminAsPastor).toHaveBeenCalledWith({ userId: "a2", isPastor: true });
    await vi.waitFor(() => expect(box).toBeDisabled());
    expect(screen.getAllByRole("combobox", { name: "Pastor" })[0]).toBeDisabled();
    expect(screen.getAllByRole("combobox", { name: "Regional pastor" })[0]).toBeDisabled();
    save.resolve();
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    await vi.waitFor(() => expect(box).toBeEnabled());
  });

  test("a failed pastor flag shows the error", async () => {
    const user = userEvent.setup();
    actions.setAdminAsPastor.mockRejectedValue(new Error("Not allowed."));
    renderPage();
    await user.click(within(section("Admins")).getAllByRole("checkbox")[0]);
    expect(actions.setAdminAsPastor).toHaveBeenCalledWith({ userId: "a1", isPastor: false });
    expect(await screen.findByText("Not allowed.")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  test("a non-Error failure shows the fallback message", async () => {
    const user = userEvent.setup();
    actions.setAdminAsPastor.mockRejectedValue("nope");
    renderPage();
    await user.click(within(section("Admins")).getAllByRole("checkbox")[0]);
    expect(await within(section("Admins")).findByText("Could not update that admin.")).toBeInTheDocument();
  });

  test("regions show their pastor and bulk-assign button states", () => {
    renderPage();
    const selects = screen.getAllByRole("combobox", { name: "Regional pastor" });
    expect(selects.map((s) => (s as HTMLSelectElement).value)).toEqual(["p1", "", "p2", "p3"]);
    const lagos = screen.getByRole("button", { name: "Assign all 3 enrollees here" });
    expect(lagos).toBeEnabled();
    const abuja = within(screen.getByText("Abuja").closest("tr")!).getByRole("button");
    expect(abuja).toHaveTextContent("Assign all 1 enrollee here");
    expect(abuja).toBeDisabled();
    expect(screen.getByRole("button", { name: "Assign all 0 enrollees here" })).toBeDisabled();
    const enugu = within(screen.getByText("Enugu").closest("tr")!).getByRole("button");
    expect(enugu).toHaveTextContent("Assign all 1 enrollee here");
    expect(enugu).toBeEnabled();
  });

  test("choosing a regional pastor sets the region and refreshes", async () => {
    const user = userEvent.setup();
    actions.setPastorRegionAssignment.mockResolvedValue(undefined);
    renderPage();
    const abuja = within(screen.getByText("Abuja").closest("tr")!).getByRole("combobox");
    await user.selectOptions(abuja, "p2");
    expect(actions.setPastorRegionAssignment).toHaveBeenCalledWith({ unitId: 11, pastorUserId: "p2" });
    expect(actions.removePastorRegionAssignment).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("unassigning a regional pastor removes the region assignment", async () => {
    const user = userEvent.setup();
    actions.removePastorRegionAssignment.mockResolvedValue(undefined);
    renderPage();
    const lagos = within(screen.getByText("Lagos").closest("tr")!).getByRole("combobox");
    await user.selectOptions(lagos, "");
    expect(actions.removePastorRegionAssignment).toHaveBeenCalledWith({ unitId: 10 });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed region change shows its error", async () => {
    const user = userEvent.setup();
    actions.setPastorRegionAssignment.mockRejectedValue("x");
    renderPage();
    const abuja = within(screen.getByText("Abuja").closest("tr")!).getByRole("combobox");
    await user.selectOptions(abuja, "p1");
    expect(await within(section("Regions")).findByText("Could not update that region.")).toBeInTheDocument();
  });

  test("bulk assign shows how many were assigned", async () => {
    const user = userEvent.setup();
    actions.bulkAssignPastorToAllInRegion.mockResolvedValue({ assigned: 3 });
    renderPage();
    await user.click(screen.getByRole("button", { name: "Assign all 3 enrollees here" }));
    expect(actions.bulkAssignPastorToAllInRegion).toHaveBeenCalledWith({ unitId: 10, pastorUserId: "p1" });
    expect(await screen.findByText("Assigned 3 enrollees.")).toBeInTheDocument();
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("bulk assign of one says enrollee, and a region change clears the notice", async () => {
    const user = userEvent.setup();
    actions.bulkAssignPastorToAllInRegion.mockResolvedValue({ assigned: 1 });
    actions.setPastorRegionAssignment.mockResolvedValue(undefined);
    renderPage();
    const enugu = within(screen.getByText("Enugu").closest("tr")!).getByRole("button");
    await user.click(enugu);
    expect(actions.bulkAssignPastorToAllInRegion).toHaveBeenCalledWith({ unitId: 13, pastorUserId: "p3" });
    expect(await screen.findByText("Assigned 1 enrollee.")).toBeInTheDocument();
    await vi.waitFor(() => expect(enugu).toBeEnabled());
    const abuja = within(screen.getByText("Abuja").closest("tr")!).getByRole("combobox");
    await user.selectOptions(abuja, "p1");
    await vi.waitFor(() => expect(screen.queryByText("Assigned 1 enrollee.")).not.toBeInTheDocument());
  });

  test("a failed bulk assign shows its error", async () => {
    const user = userEvent.setup();
    actions.bulkAssignPastorToAllInRegion.mockRejectedValue(new Error("Region is locked."));
    renderPage();
    await user.click(screen.getByRole("button", { name: "Assign all 3 enrollees here" }));
    const message = await screen.findByText("Region is locked.");
    // An error shows in the section whose control failed.
    expect(within(section("Regions")).getByText("Region is locked.")).toBe(message);
    expect(within(section("SOGP enrollees")).queryByText("Region is locked.")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Assigned \d/)).not.toBeInTheDocument();
  });

  test("enrollee rows show contact details, cohort, WhatsApp consent and pastor", () => {
    renderPage();
    const sogp = section("SOGP enrollees");
    expect(within(sogp).getByText("ada@example.com · +2348011112222")).toBeInTheDocument();
    expect(within(sogp).getAllByText("Opted in")).toHaveLength(2);
    expect(within(sogp).getByText("Not opted in")).toBeInTheDocument();
    expect(within(sogp).getByText("November cohort")).toBeInTheDocument();
    const selects = within(sogp).getAllByRole("combobox", { name: "Pastor" });
    expect(selects.map((s) => (s as HTMLSelectElement).value)).toEqual(["p1", "", ""]);
    expect(
      Array.from((selects[0] as HTMLSelectElement).options).map((o) => o.textContent),
    ).toEqual(["Unassigned", "Grace Bello", "Samuel Okafor", "Ruth Adeleke", "John Eze"]);
  });

  test("search filters enrollees by name, email or phone", async () => {
    const user = userEvent.setup();
    renderPage();
    const search = screen.getByRole("searchbox", { name: "Search name, email or phone" });
    await user.type(search, "  BAYO ");
    expect(enrolleeNames()).toEqual(["Bayo Smith"]);
    await user.clear(search);
    await user.type(search, "sample.org");
    expect(enrolleeNames()).toEqual(["Chika Obi"]);
    await user.clear(search);
    await user.type(search, "+44");
    expect(enrolleeNames()).toEqual(["Chika Obi"]);
    await user.clear(search);
    await user.type(search, "nobody");
    expect(screen.getByText("No enrollees match.")).toBeInTheDocument();
    await user.clear(search);
    expect(enrolleeNames()).toEqual(["Ada Nwosu", "Bayo Smith", "Chika Obi"]);
  });

  test("unassigned-only and WhatsApp-only filters", async () => {
    const user = userEvent.setup();
    renderPage();
    const unassigned = screen.getByRole("checkbox", { name: "Unassigned only" });
    const whatsapp = screen.getByRole("checkbox", { name: "WhatsApp only" });
    await user.click(unassigned);
    expect(enrolleeNames()).toEqual(["Bayo Smith", "Chika Obi"]);
    await user.click(whatsapp);
    expect(enrolleeNames()).toEqual(["Chika Obi"]);
    await user.click(unassigned);
    expect(enrolleeNames()).toEqual(["Ada Nwosu", "Chika Obi"]);
  });

  test("assigning a pastor to an enrollee saves and refreshes", async () => {
    const user = userEvent.setup();
    const save = deferred<void>();
    actions.assignPastorToEnrollment.mockReturnValue(save.promise);
    renderPage();
    const select = within(screen.getByText("Bayo Smith").closest("tr")!).getByRole("combobox");
    await user.selectOptions(select, "p4");
    expect(actions.assignPastorToEnrollment).toHaveBeenCalledWith({ enrollmentId: 2, pastorUserId: "p4" });
    await vi.waitFor(() => expect(select).toBeDisabled());
    expect(screen.getByRole("button", { name: "Assign all 3 enrollees here" })).toBeDisabled();
    save.resolve();
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    await vi.waitFor(() => expect(select).toBeEnabled());
  });

  test("setting an enrollee to unassigned unassigns them", async () => {
    const user = userEvent.setup();
    actions.unassignPastorFromEnrollment.mockResolvedValue(undefined);
    renderPage();
    const select = within(screen.getByText("Ada Nwosu").closest("tr")!).getByRole("combobox");
    await user.selectOptions(select, "");
    expect(actions.unassignPastorFromEnrollment).toHaveBeenCalledWith({ enrollmentId: 1 });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed assignment shows the error above the enrollees, and the next action clears it", async () => {
    const user = userEvent.setup();
    actions.assignPastorToEnrollment.mockRejectedValueOnce("x");
    renderPage();
    const select = within(screen.getByText("Bayo Smith").closest("tr")!).getByRole("combobox");
    await user.selectOptions(select, "p1");
    const message = await screen.findByText("Could not update assignment.");
    expect(within(section("SOGP enrollees")).getByText("Could not update assignment.")).toBe(message);
    await vi.waitFor(() => expect(select).toBeEnabled());
    actions.assignPastorToEnrollment.mockResolvedValueOnce(undefined);
    await user.selectOptions(select, "p2");
    await vi.waitFor(() =>
      expect(screen.queryByText("Could not update assignment.")).not.toBeInTheDocument(),
    );
  });
});
