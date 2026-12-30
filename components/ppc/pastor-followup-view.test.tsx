// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

const actions = vi.hoisted(() => ({
  moveEnrolleesToCohort: vi.fn(),
  recordFollowUpContact: vi.fn(),
  setCohortMoveResponse: vi.fn(),
  setEnrolleeFullness: vi.fn(),
}));
vi.mock("@/app/admin/(app)/(pastor-only)/_actions/pastor-followup-actions", () => actions);

// The daily table fetches on its own; here we only pin when and how it is shown.
vi.mock("@/components/ppc/pastor-daily-participation", () => ({
  PastorDailyParticipationSection: (props: {
    cohorts: unknown[];
    pastorId: string;
    fullnessFilter: string;
  }) => (
    <div
      data-testid="daily"
      data-pastor={props.pastorId}
      data-fullness={props.fullnessFilter}
      data-cohorts={props.cohorts.length}
    />
  ),
}));

import { FullnessSelect, PastorFollowupView } from "@/components/ppc/pastor-followup-view";

type Props = ComponentProps<typeof PastorFollowupView>;
type Enrollee = Props["enrollees"][number];

const NOW = new Date("2026-12-14T12:00:00.000Z");

const enrollee = (overrides: Partial<Enrollee> & Pick<Enrollee, "enrollmentId" | "name">): Enrollee => ({
  firstName: overrides.name.split(" ")[0],
  email: `${overrides.name.split(" ")[0].toLowerCase()}@example.com`,
  phone: "+2348000000001",
  country: "Nigeria",
  region: "Lagos",
  birthYear: 1995,
  gender: "female",
  referralSource: "friend_or_family",
  status: "active",
  whatsappConsent: true,
  cohortId: 1,
  cohortTitle: "October cohort",
  cohortStartsAt: "2026-10-01T00:00:00.000Z",
  assignedAt: "2026-10-02T00:00:00.000Z",
  lastContactedAt: null,
  contactCount: 0,
  pastorUserId: "pastor-1",
  pastorName: "Tolu Pastor",
  fullness: null,
  preparationDaysComplete: 0,
  preparationDaysTotal: 10,
  morningPrayerDays: 0,
  reviewSessionsComplete: 0,
  quizzesPassed: 0,
  quizzesTotal: 4,
  responsesApproved: 0,
  certificateIssued: false,
  referredCount: 0,
  followUpStatus: "on_track",
  ...overrides,
});

const ENROLLEES: Enrollee[] = [
  enrollee({
    enrollmentId: 1,
    name: "Ada Obi",
    phone: "+2348011111111",
    assignedAt: "2026-10-05T00:00:00.000Z",
    contactCount: 3,
    lastContactedAt: "2026-12-14T09:00:00.000Z",
    fullness: "fullness",
    preparationDaysComplete: 10,
    morningPrayerDays: 4,
    reviewSessionsComplete: 2,
    quizzesPassed: 4,
    responsesApproved: 2,
    certificateIssued: true,
    referredCount: 1,
    status: "completed",
  }),
  enrollee({
    enrollmentId: 2,
    name: "Bola Ade",
    phone: "+2348022222222",
    region: "",
    birthYear: null,
    referralSource: "",
    whatsappConsent: false,
    assignedAt: "2026-10-09T00:00:00.000Z",
    fullness: "non_fullness",
    preparationDaysComplete: 4,
    quizzesPassed: 1,
    followUpStatus: "at_risk",
    contactCount: 1,
    lastContactedAt: "2026-12-14T11:30:00.000Z",
  }),
  enrollee({
    enrollmentId: 3,
    name: "Chidi Eze",
    phone: "+2348033333333",
    assignedAt: "2026-10-07T00:00:00.000Z",
    cohortId: 2,
    cohortTitle: "November cohort",
    cohortStartsAt: "2026-11-01T00:00:00.000Z",
    followUpStatus: "unresponsive",
    pastorUserId: null,
    pastorName: null,
  }),
];

const COHORTS: Props["cohorts"] = [
  { id: 1, title: "October cohort", startsAt: "2026-10-01", endsAt: "2026-12-01", status: "active" },
  { id: 2, title: "November cohort", startsAt: "2026-11-01", endsAt: "2027-01-01", status: "active" },
];

const TARGET: NonNullable<Props["moveTarget"]> = {
  id: 9,
  title: "January cohort",
  startsAt: "2027-01-05T00:00:00.000Z",
  datesLabel: "5 Jan – 30 Mar",
};

function setup(props: Partial<Props> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const allProps: Props = {
    enrollees: ENROLLEES,
    cohorts: COHORTS,
    isAdmin: false,
    pastorOptions: [],
    selectedPastorId: "pastor-1",
    moveTarget: null,
    moveStates: {},
    ...props,
  };
  const view = render(
    <QueryClientProvider client={queryClient}>
      <PastorFollowupView {...allProps} />
    </QueryClientProvider>,
  );
  return { ...view, invalidate, user: userEvent.setup() };
}

const ADMIN: Partial<Props> = {
  isAdmin: true,
  selectedPastorId: "all",
  pastorOptions: [
    { id: "pastor-1", name: "Tolu Pastor" },
    { id: "pastor-2", name: "Kemi Pastor" },
  ],
};

const rowNames = () =>
  screen
    .queryAllByRole("link", { name: /^(Ada Obi|Bola Ade|Chidi Eze)$/ })
    .map((link) => link.textContent);
const row = (name: string) =>
  screen.getByRole("link", { name }).closest(".grid.gap-3") as HTMLElement;
const select = (label: string) =>
  screen.getByText(label, { selector: "label" }).querySelector("select") as HTMLSelectElement;
const stat = (label: string) =>
  screen.getByText(label, { selector: "span" }).nextElementSibling?.textContent;
const bulk = () => screen.getByRole("region", { name: "Bulk actions" });

function normalise(html: string) {
  return html.replace(/radix-[^"\s]+|:r[0-9a-z]+:|«r[0-9a-z]+»|_r_[0-9a-z]+_/g, "<id>");
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  push.mockReset();
  for (const fn of Object.values(actions)) fn.mockReset();
  actions.recordFollowUpContact.mockResolvedValue({ error: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PastorFollowupView: markup", () => {
  test("renders a pastor's own enrollees unchanged", () => {
    const { container } = setup();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("renders every enrollee for an admin with a move target unchanged", () => {
    const { container } = setup({
      ...ADMIN,
      moveTarget: TARGET,
      moveStates: {
        2: { status: "asked", at: "2026-12-14T10:00:00.000Z", fromCohortTitle: "October cohort" },
      },
    });
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("renders the admin bulk bar unchanged", async () => {
    const { container, user } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("renders the empty states unchanged", () => {
    const { container } = setup({ enrollees: [] });
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });
});

describe("PastorFollowupView: header and summary", () => {
  test("a pastor sees My Enrollees, no pastor picker and no admin links", () => {
    setup();
    expect(screen.getByRole("heading", { name: "My Enrollees" })).toBeInTheDocument();
    expect(screen.getByText("Everyone assigned to you for follow-up.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Show enrollees for" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Coordinator control centre" })).not.toBeInTheDocument();
    expect(stat("Assigned")).toBe("3");
  });

  test("an admin viewing everyone sees All enrollees and switches pastor", async () => {
    const { user } = setup(ADMIN);
    expect(screen.getByRole("heading", { name: "All enrollees" })).toBeInTheDocument();
    expect(stat("Enrollees")).toBe("3");
    expect(screen.getByRole("link", { name: "Coordinator control centre" })).toHaveAttribute(
      "href",
      "/admin/follow-up",
    );
    expect(
      screen.getByRole("link", { name: "Review follow-up reassignment requests" }),
    ).toHaveAttribute("href", "/admin/follow-up-requests");
    await user.selectOptions(screen.getByRole("combobox", { name: "Show enrollees for" }), "pastor-2");
    expect(push).toHaveBeenCalledWith("/admin/my-enrollees?pastorId=pastor-2");
  });

  test("an admin on one pastor sees My Enrollees and no pastor column", () => {
    setup({ ...ADMIN, selectedPastorId: "pastor-1" });
    expect(screen.getByRole("heading", { name: "My Enrollees" })).toBeInTheDocument();
    expect(screen.queryByText(/Pastor: /)).not.toBeInTheDocument();
  });

  test("the summary counts the filtered enrollees", () => {
    setup();
    expect(stat("Prep complete")).toBe("1");
    expect(stat("Prep started")).toBe("1");
    expect(stat("Morning prayer active")).toBe("1");
    expect(stat("Quizzes passed")).toBe("1");
    expect(stat("Responses approved")).toBe("1");
    expect(stat("Certified")).toBe("1");
    expect(stat("Referring")).toBe("1");
    expect(stat("Not yet contacted")).toBe("1");
    expect(stat("Completed SOGP")).toBe("1");
  });

  test("the daily table shows only with a pastor and cohorts, following the fullness filter", async () => {
    const { user } = setup();
    expect(screen.getByTestId("daily")).toHaveAttribute("data-pastor", "pastor-1");
    await user.selectOptions(select("Fullness"), "fullness");
    expect(screen.getByTestId("daily")).toHaveAttribute("data-fullness", "fullness");
  });

  test("no daily table without a pastor or cohorts", () => {
    setup({ selectedPastorId: null });
    expect(screen.queryByTestId("daily")).not.toBeInTheDocument();
  });
});

describe("PastorFollowupView: rows", () => {
  test("each row shows its details and progress", () => {
    setup({ ...ADMIN });
    const ada = within(row("Ada Obi"));
    expect(ada.getByText("🟢 On Track")).toBeInTheDocument();
    expect(ada.getByText("Fullness", { selector: "span" })).toBeInTheDocument();
    expect(ada.getByText("ada@example.com · +2348011111111")).toBeInTheDocument();
    expect(ada.getByText("Lagos, Nigeria · Born 1995")).toBeInTheDocument();
    expect(
      ada.getByText(
        "October cohort · completed · Heard via friend or family · Pastor: Tolu Pastor",
      ),
    ).toBeInTheDocument();
    expect(ada.getByText(/Prep: 10\/10/)).toHaveTextContent(
      "Prep: 10/10 · Morning prayer: 4d · Reviews: 2",
    );
    expect(ada.getByText(/Quizzes: 4\/4/)).toHaveTextContent(
      "Quizzes: 4/4 · Responses approved: 2 · Certificate: Issued · Referred: 1",
    );
    expect(ada.getByText(/WhatsApp:/)).toHaveTextContent(
      "WhatsApp: Opted in · Contacted 3x, last 3h ago",
    );

    const bola = within(row("Bola Ade"));
    expect(bola.getByText("🔴 At Risk")).toBeInTheDocument();
    expect(bola.getByText("Non-Fullness", { selector: "span" })).toBeInTheDocument();
    expect(bola.getByText("Nigeria")).toBeInTheDocument();
    expect(bola.getByText(/WhatsApp:/)).toHaveTextContent(
      "WhatsApp: Not opted in · Contacted 1x, last 30m ago",
    );

    const chidi = within(row("Chidi Eze"));
    expect(chidi.getByText(/November cohort/)).toHaveTextContent("Pastor: Unassigned");
    expect(chidi.getByText(/WhatsApp:/)).toHaveTextContent("Not yet contacted");
  });

  test("links go to the enrollee's review page", () => {
    setup();
    const ada = within(row("Ada Obi"));
    expect(ada.getByRole("link", { name: "Ada Obi" })).toHaveAttribute("href", "/admin/my-enrollees/1");
    expect(ada.getByRole("link", { name: "Review assignments" })).toHaveAttribute(
      "href",
      "/admin/my-enrollees/1",
    );
  });

  test("a pastor has no selection or fullness controls", () => {
    setup();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: /Fullness tag for/ })).not.toBeInTheDocument();
  });

  test("Call dials the enrollee's own number and logs the contact against their pastor", async () => {
    const { user } = setup();
    const call = within(row("Ada Obi")).getByRole("link", { name: "Call" });
    expect(call).toHaveAttribute("href", "tel:+2348011111111");
    await user.click(call);
    await vi.waitFor(() =>
      expect(actions.recordFollowUpContact).toHaveBeenCalledWith({
        enrollmentId: 1,
        channel: "call",
        pastorUserId: "pastor-1",
      }),
    );
  });

  test("a pastor's call on an unassigned enrollee is still logged", async () => {
    const { user } = setup();
    await user.click(within(row("Chidi Eze")).getByRole("link", { name: "Call" }));
    await vi.waitFor(() =>
      expect(actions.recordFollowUpContact).toHaveBeenCalledWith({
        enrollmentId: 3,
        channel: "call",
        pastorUserId: undefined,
      }),
    );
  });

  test("an admin's call on an unassigned enrollee is not logged", async () => {
    const { user } = setup(ADMIN);
    await user.click(within(row("Chidi Eze")).getByRole("link", { name: "Call" }));
    expect(actions.recordFollowUpContact).not.toHaveBeenCalled();
  });

  test("a failed contact log is only reported to the console", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    actions.recordFollowUpContact.mockResolvedValue({ error: "Nope" });
    const { user } = setup();
    await user.click(within(row("Ada Obi")).getByRole("link", { name: "Call" }));
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith("Could not log contact:", "Nope"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    error.mockRestore();
  });

  test("Follow up opens the message dialog for that enrollee", async () => {
    const { user } = setup();
    await user.click(within(row("Bola Ade")).getByRole("button", { name: "Follow up" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Follow up with Bola")).toBeInTheDocument();
    // No WhatsApp consent: email only.
    expect(within(dialog).queryByText("Send via WhatsApp")).not.toBeInTheDocument();
    expect(within(dialog).getByText("Send via email")).toBeInTheDocument();
  });
});

describe("PastorFollowupView: filters, search and sort", () => {
  test("defaults to most recently assigned first", () => {
    setup();
    expect(rowNames()).toEqual(["Bola Ade", "Chidi Eze", "Ada Obi"]);
    expect(screen.getByText("3 enrollees")).toBeInTheDocument();
  });

  test("sorts by name, least contacted, lowest progress and fullness", async () => {
    const { user } = setup();
    await user.selectOptions(select("Sort by"), "name");
    expect(rowNames()).toEqual(["Ada Obi", "Bola Ade", "Chidi Eze"]);
    await user.selectOptions(select("Sort by"), "least-contacted");
    expect(rowNames()).toEqual(["Chidi Eze", "Bola Ade", "Ada Obi"]);
    await user.selectOptions(select("Sort by"), "lowest-progress");
    expect(rowNames()).toEqual(["Chidi Eze", "Bola Ade", "Ada Obi"]);
    await user.selectOptions(select("Sort by"), "fullness");
    expect(rowNames()).toEqual(["Ada Obi", "Bola Ade", "Chidi Eze"]);
  });

  test("searches name, email and phone", async () => {
    const { user } = setup();
    const box = screen.getByRole("searchbox", { name: "Search name, email or phone" });
    await user.type(box, "AD");
    expect(rowNames()).toEqual(["Bola Ade", "Ada Obi"]);
    await user.clear(box);
    await user.type(box, "chidi@");
    expect(rowNames()).toEqual(["Chidi Eze"]);
    await user.clear(box);
    await user.type(box, "8022");
    expect(rowNames()).toEqual(["Bola Ade"]);
    expect(screen.getByText("1 enrollee")).toBeInTheDocument();
    await user.clear(box);
    await user.type(box, "nobody");
    expect(screen.getByText("No enrollees match your search or filter.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });

  test("search does not change the summary, filters do", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox"), "Ada Obi");
    expect(stat("Assigned")).toBe("3");
    await user.selectOptions(select("Fullness"), "unset");
    expect(stat("Assigned")).toBe("1");
    expect(rowNames()).toEqual([]);
  });

  test("filters by fullness, cohort and status", async () => {
    const { user } = setup();
    await user.selectOptions(select("Fullness"), "non_fullness");
    expect(rowNames()).toEqual(["Bola Ade"]);
    await user.selectOptions(select("Fullness"), "all");
    await user.selectOptions(select("Cohort"), "2");
    expect(rowNames()).toEqual(["Chidi Eze"]);
    await user.selectOptions(select("Cohort"), "all");
    await user.selectOptions(select("Status"), "not_active");
    expect(rowNames()).toEqual(["Bola Ade", "Chidi Eze"]);
    await user.selectOptions(select("Status"), "on_track");
    expect(rowNames()).toEqual(["Ada Obi"]);
  });

  test("the cohort filter shows only with more than one cohort", () => {
    setup({ cohorts: [COHORTS[0]] });
    expect(screen.queryByText("Cohort", { selector: "label" })).not.toBeInTheDocument();
  });

  test("the cohort move filter shows only with a target", async () => {
    setup();
    expect(screen.queryByText("Cohort move", { selector: "label" })).not.toBeInTheDocument();
  });

  test("filters by cohort move answer", async () => {
    const { user } = setup({
      moveTarget: TARGET,
      moveStates: {
        2: { status: "declined", at: "2026-12-13T10:00:00.000Z", fromCohortTitle: "October cohort" },
      },
    });
    await user.selectOptions(select("Cohort move"), "not_asked");
    // Ada has completed SOGP, so the move never applies to her.
    expect(rowNames()).toEqual(["Chidi Eze"]);
    await user.selectOptions(select("Cohort move"), "declined");
    expect(rowNames()).toEqual(["Bola Ade"]);
  });
});

describe("PastorFollowupView: CSV export", () => {
  test("downloads the shown enrollees", async () => {
    const created: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      created.push(blob);
      return "blob:csv";
    });
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const { user } = setup({
      moveTarget: TARGET,
      moveStates: {
        3: { status: "moved", at: "2026-12-13T10:00:00.000Z", fromCohortTitle: "Old, \"first\" cohort" },
      },
    });
    await user.type(screen.getByRole("searchbox"), "Chidi");
    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(click).toHaveBeenCalledTimes(1);
    const anchor = click.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.download).toBe("enrollees-2026-12-14.csv");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:csv");
    const text = await created[0].text();
    expect(text).toMatchSnapshot();
    click.mockRestore();
    vi.unstubAllGlobals();
  });
});

describe("PastorFollowupView: selection and fullness", () => {
  test("select all selects the shown rows and Cancel clears them", async () => {
    const { user } = setup(ADMIN);
    await user.click(screen.getByRole("checkbox", { name: "Select all shown (3)" }));
    expect(within(bulk()).getByText("3 selected")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Select all shown (3)" }));
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    await user.click(within(bulk()).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
  });

  test("changing a filter or search clears the selection", async () => {
    const { user } = setup(ADMIN);
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    await user.selectOptions(select("Status"), "all");
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    await user.type(screen.getByRole("searchbox"), "a");
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
  });

  test("sorting keeps the selection", async () => {
    const { user } = setup(ADMIN);
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    await user.selectOptions(select("Sort by"), "name");
    expect(within(bulk()).getByText("1 selected")).toBeInTheDocument();
  });

  test("a row's fullness tag shows at once, disables while saving, then refreshes the daily table", async () => {
    const save = deferred<{ error: string | null; updated: number }>();
    actions.setEnrolleeFullness.mockReturnValue(save.promise);
    const { user, invalidate } = setup(ADMIN);
    const tag = screen.getByRole("combobox", { name: "Fullness tag for Chidi Eze" });
    await user.selectOptions(tag, "fullness");
    expect(actions.setEnrolleeFullness).toHaveBeenCalledWith({ enrollmentIds: [3], value: "fullness" });
    expect(within(row("Chidi Eze")).getByText("Fullness", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Fullness tag for Ada Obi" })).toBeDisabled();
    await act(async () => save.resolve({ error: null, updated: 1 }));
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["pastor", "sogp", "daily"] }),
    );
    await vi.waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Fullness tag for Ada Obi" })).toBeEnabled(),
    );
  });

  test("a failed fullness save rolls back with a message", async () => {
    actions.setEnrolleeFullness.mockResolvedValue({ error: "Couldn't save that tag.", updated: 0 });
    const { user, invalidate } = setup(ADMIN);
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Fullness tag for Chidi Eze" }),
      "non_fullness",
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save that tag.");
    // The rollback can render a moment after the message on CI's slower runner.
    await vi.waitFor(() =>
      expect(
        within(row("Chidi Eze")).queryByText("Non-Fullness", { selector: "span" }),
      ).not.toBeInTheDocument(),
    );
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("bulk fullness buttons tag, clear and empty the selection", async () => {
    actions.setEnrolleeFullness.mockResolvedValue({ error: null, updated: 2 });
    const { user } = setup(ADMIN);
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    await user.click(screen.getByRole("checkbox", { name: "Select Chidi Eze" }));
    await user.click(within(bulk()).getByRole("button", { name: "Mark as Non-Fullness" }));
    expect(actions.setEnrolleeFullness).toHaveBeenLastCalledWith({
      enrollmentIds: [1, 3],
      value: "non_fullness",
    });
    await vi.waitFor(() =>
      expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument(),
    );
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    await user.click(within(bulk()).getByRole("button", { name: "Mark as Fullness" }));
    expect(actions.setEnrolleeFullness).toHaveBeenLastCalledWith({ enrollmentIds: [2], value: "fullness" });
    await vi.waitFor(() =>
      expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument(),
    );
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    await user.click(within(bulk()).getByRole("button", { name: "Clear tag" }));
    expect(actions.setEnrolleeFullness).toHaveBeenLastCalledWith({ enrollmentIds: [2], value: null });
    await vi.waitFor(() =>
      expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument(),
    );
  });

  test("bulk fullness buttons are disabled while saving", async () => {
    const save = deferred<{ error: string | null; updated: number }>();
    actions.setEnrolleeFullness.mockReturnValue(save.promise);
    const { user } = setup(ADMIN);
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    await user.click(within(bulk()).getByRole("button", { name: "Mark as Fullness" }));
    for (const name of ["Mark as Fullness", "Mark as Non-Fullness", "Clear tag"]) {
      expect(within(bulk()).getByRole("button", { name })).toBeDisabled();
    }
    await act(async () => save.resolve({ error: null, updated: 1 }));
    await vi.waitFor(() =>
      expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument(),
    );
  });
});

describe("PastorFollowupView: cohort moves", () => {
  test("only enrollees who can move get the move controls", () => {
    setup({ moveTarget: TARGET });
    expect(within(row("Bola Ade")).getByRole("button", { name: "Move to January cohort" })).toBeInTheDocument();
    expect(within(row("Chidi Eze")).getByRole("button", { name: "Move to January cohort" })).toBeInTheDocument();
    expect(
      within(row("Ada Obi")).queryByRole("button", { name: "Move to January cohort" }),
    ).not.toBeInTheDocument();
  });

  test("the bulk bar counts only movable people", async () => {
    const { user } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select Ada Obi" }));
    expect(within(bulk()).queryByRole("button", { name: /as asked/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    expect(within(bulk()).getByRole("button", { name: "Mark 1 as asked" })).toBeInTheDocument();
    expect(within(bulk()).getByRole("button", { name: "Move 1 to January cohort" })).toBeInTheDocument();
  });

  test("Mark as asked saves, disables while saving and clears the selection", async () => {
    const save = deferred<{ error: string | null; updated: number }>();
    actions.setCohortMoveResponse.mockReturnValue(save.promise);
    const { user } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select all shown (3)" }));
    await user.click(within(bulk()).getByRole("button", { name: "Mark 2 as asked" }));
    expect(actions.setCohortMoveResponse).toHaveBeenCalledWith({
      enrollmentIds: [2, 3],
      targetCohortId: 9,
      response: "asked",
    });
    expect(within(bulk()).getByRole("button", { name: "Mark 2 as asked" })).toBeDisabled();
    expect(within(bulk()).getByRole("button", { name: "Move 2 to January cohort" })).toBeDisabled();
    await act(async () => save.resolve({ error: null, updated: 2 }));
    await vi.waitFor(() =>
      expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument(),
    );
  });

  test("a failed Mark as asked keeps the selection and says why", async () => {
    actions.setCohortMoveResponse.mockResolvedValue({ error: "Couldn't save that.", updated: 0 });
    const { user } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    await user.click(within(bulk()).getByRole("button", { name: "Mark 1 as asked" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save that.");
    expect(within(bulk()).getByText("1 selected")).toBeInTheDocument();
  });

  test("bulk move confirms, then reports moved and skipped people", async () => {
    actions.moveEnrolleesToCohort.mockResolvedValue({
      error: null,
      moved: 1,
      skipped: [{ enrollmentId: 3, name: "", reason: "already has an enrolment in this cohort" }],
    });
    const { user, invalidate } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    await user.click(screen.getByRole("checkbox", { name: "Select Chidi Eze" }));
    await user.click(within(bulk()).getByRole("button", { name: "Move 2 to January cohort" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Move 2 enrollees to January cohort?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Move to January cohort" }));
    expect(actions.moveEnrolleesToCohort).toHaveBeenCalledWith({
      enrollmentIds: [2, 3],
      targetCohortId: 9,
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Moved 1 to January cohort. Not moved: #3 (already has an enrolment in this cohort).",
    );
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["pastor", "sogp", "daily"] }),
    );
    expect(screen.queryByRole("region", { name: "Bulk actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("a clean bulk move is a status, not an alert", async () => {
    actions.moveEnrolleesToCohort.mockResolvedValue({ error: null, moved: 1, skipped: [] });
    const { user } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    await user.click(within(bulk()).getByRole("button", { name: "Move 1 to January cohort" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Move 1 enrollee to January cohort?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Move to January cohort" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Moved 1 to January cohort.");
  });

  test("a failed bulk move closes the dialog and keeps the selection", async () => {
    actions.moveEnrolleesToCohort.mockResolvedValue({ error: "Forbidden", moved: 0, skipped: [] });
    const { user, invalidate } = setup({ ...ADMIN, moveTarget: TARGET });
    await user.click(screen.getByRole("checkbox", { name: "Select Bola Ade" }));
    await user.click(within(bulk()).getByRole("button", { name: "Move 1 to January cohort" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Move to January cohort" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Forbidden");
    expect(within(bulk()).getByText("1 selected")).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe("FullnessSelect", () => {
  test("offers the three tags and reports null for Not set", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<FullnessSelect value="fullness" onChange={onChange} label="Tag" />);
    const box = screen.getByRole("combobox", { name: "Tag" });
    expect(box).toHaveValue("fullness");
    expect([...box.querySelectorAll("option")].map((o) => o.textContent)).toEqual([
      "Not set",
      "Fullness",
      "Non-Fullness",
    ]);
    await user.selectOptions(box, "");
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
