// @vitest-environment happy-dom
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { ALL_ACTIVITY_KINDS, type ActivityKind } from "@/lib/community/ministry-activities";
import { NO_DAY_ACTIVITY, type MinistryNumbers } from "@/lib/community/ministry-report";
import type {
  MemberActivity,
  MinistryDayTotals,
  MinistryMemberTotals,
  StaffMinistryRow,
} from "@/lib/db/queries/ministry-activities";
import type { StaffOutreachContact } from "@/lib/db/queries/outreach-contacts";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

// The contact browser has its own tests; here we only pin what the admin page hands it.
const browserProps = vi.hoisted(() => ({ last: null as Record<string, unknown> | null }));
vi.mock("@/components/community/report/outreach-contact-browser", () => ({
  OutreachContactBrowser: (props: Record<string, unknown>) => {
    browserProps.last = props;
    const contacts = props.contacts as Array<{ id: number; name: string }>;
    return (
      <div data-testid="contact-browser">
        {contacts.length === 0
          ? String(props.emptyText)
          : contacts.map((contact) => <p key={contact.id}>{contact.name}</p>)}
      </div>
    );
  },
}));

import { AdminMinistryPage, type AdminMinistryMember } from "./admin-ministry-page";

const TODAY = "2026-12-14";
const RANGE = { from: "2026-12-08", to: "2026-12-14" };

function numbers(overrides: Partial<MinistryNumbers> = {}): MinistryNumbers {
  return {
    reachedOnline: 0,
    reachedOffline: 0,
    attendance: 0,
    saved: 0,
    notSaved: 0,
    filled: 0,
    healed: 0,
    followUps: 0,
    ...overrides,
  };
}

function kinds(overrides: Partial<Record<ActivityKind, number>> = {}) {
  const counts = {} as Record<ActivityKind, number>;
  for (const kind of ALL_ACTIVITY_KINDS) counts[kind.key] = overrides[kind.key] ?? 0;
  return counts;
}

function activity(overrides: Partial<MemberActivity> = {}): MemberActivity {
  return {
    id: 1,
    activityDate: "2026-12-13",
    kind: "outreach",
    title: null,
    mode: "offline",
    platform: null,
    location: "Yaba market",
    note: "Met at the bus stop",
    peopleCount: 2,
    ...numbers({ reachedOffline: 5, saved: 2 }),
    ...overrides,
  };
}

const rows: StaffMinistryRow[] = [
  {
    userId: "u-ada",
    name: "Ada Obi",
    unitName: "Lekki",
    activities: [activity()],
    totals: numbers({ reachedOffline: 5, saved: 2 }),
    activity: {
      ...NO_DAY_ACTIVITY,
      bible: { chapters: 2, book: "John", chapter: 3 },
      prayerWatch: ["morning"],
    },
  },
  {
    userId: "u-tunde",
    name: "Tunde Bello",
    unitName: null,
    activities: [],
    totals: null,
    activity: NO_DAY_ACTIVITY,
  },
];

const totalsByDay: MinistryDayTotals[] = [
  {
    dateKey: "2026-12-13",
    members: 1,
    activities: 1,
    byKind: kinds({ outreach: 1 }),
    ...numbers({ reachedOffline: 5, saved: 2 }),
  },
  {
    dateKey: "2026-12-10",
    members: 2,
    activities: 3,
    byKind: kinds({ outreach: 1, follow_up: 2 }),
    ...numbers({ reachedOnline: 20, attendance: 4, followUps: 2 }),
  },
];

const totalsByMember: MinistryMemberTotals[] = [
  {
    userId: "u-ada",
    name: "Ada Obi",
    unitName: "Lekki",
    days: 2,
    activities: 2,
    byKind: kinds({ outreach: 2 }),
    ...numbers({ reachedOffline: 5, saved: 2, reachedOnline: 1 }),
  },
  {
    userId: "u-zainab",
    name: "Zainab Musa",
    unitName: null,
    days: 1,
    activities: 2,
    byKind: kinds({ follow_up: 2 }),
    ...numbers({ reachedOnline: 19, attendance: 4, followUps: 2 }),
  },
];

const member: AdminMinistryMember = {
  userId: "u-ada",
  name: "Ada Obi",
  unitName: "Lekki",
  days: [
    {
      dateKey: "2026-12-13",
      activities: [activity({ id: 9, note: "Prayed with a trader" })],
      activity: { bible: true, prayerWatch: true, podcastEpisodes: 0, sogp: null },
    },
    { dateKey: "2026-12-12", activities: [], activity: null },
  ],
};

const contacts = [
  { id: 1, name: "Kemi Ade" },
  { id: 2, name: "Bola Ige" },
] as unknown as StaffOutreachContact[];

type Props = ComponentProps<typeof AdminMinistryPage>;

function renderPage(overrides: Partial<Props> = {}) {
  const props: Props = {
    today: TODAY,
    dateKey: "2026-12-13",
    range: RANGE,
    unitId: null,
    units: [
      { id: 3, name: "Lekki" },
      { id: 4, name: "Ikeja" },
    ],
    rows,
    totalsByDay,
    totalsByMember,
    contacts,
    contactLimitReached: false,
    member: null,
    viewer: { userId: "admin-1", isAdmin: true },
    ...overrides,
  };
  return render(<AdminMinistryPage {...props} />);
}

function markup(container: HTMLElement) {
  return container.innerHTML.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, "<id>");
}

function section(name: RegExp) {
  const heading = screen.getByRole("heading", { level: 2, name });
  return heading.closest("section") as HTMLElement;
}

function bodyRows(table: HTMLElement) {
  return within(table.querySelector("tbody") as HTMLElement).getAllByRole("row") as HTMLTableRowElement[];
}

beforeEach(() => {
  push.mockReset();
  browserProps.last = null;
});

describe("AdminMinistryPage markup", () => {
  test("a full range with one member open", () => {
    const { container } = renderPage({ member, unitId: 3, contactLimitReached: true });
    expect(markup(container)).toMatchSnapshot();
  });

  test("an empty range", () => {
    const { container } = renderPage({
      rows: [],
      totalsByDay: [],
      totalsByMember: [],
      contacts: [],
      dateKey: TODAY,
    });
    expect(markup(container)).toMatchSnapshot();
  });

  test("a day where nobody logged anything, with everyone shown", async () => {
    const user = userEvent.setup();
    const { container } = renderPage({
      rows: [rows[1]],
      totalsByDay: [],
      totalsByMember: [],
    });
    await user.click(screen.getByLabelText("Show members who logged nothing"));
    expect(markup(container)).toMatchSnapshot();
  });
});

describe("the date range", () => {
  test("changing From, To or the location group goes to the new address", () => {
    renderPage({ unitId: 3 });
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-12-01" } });
    expect(push).toHaveBeenLastCalledWith(
      "/admin/ministry?date=2026-12-13&from=2026-12-01&to=2026-12-14&unit=3",
    );
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-12" } });
    expect(push).toHaveBeenLastCalledWith(
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-12&unit=3",
    );
    fireEvent.change(screen.getByLabelText("Location group"), { target: { value: "" } });
    expect(push).toHaveBeenLastCalledWith(
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14",
    );
    fireEvent.change(screen.getByLabelText("Location group"), { target: { value: "4" } });
    expect(push).toHaveBeenLastCalledWith(
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14&unit=4",
    );
    expect(push).toHaveBeenCalledTimes(4);
  });

  test("the date inputs are bounded by the range and today", () => {
    renderPage();
    const from = screen.getByLabelText("From");
    const to = screen.getByLabelText("To");
    expect(from).toHaveAttribute("max", RANGE.to);
    expect(to).toHaveAttribute("min", RANGE.from);
    expect(to).toHaveAttribute("max", TODAY);
    expect(screen.getByLabelText("Day")).toHaveAttribute("max", TODAY);
  });

  test("presets link to their range and the current one is not a link style", () => {
    renderPage();
    const week = screen.getByRole("link", { name: "Last 7 days" });
    expect(week).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14",
    );
    expect(week).toHaveClass("font-semibold");
    const month = screen.getByRole("link", { name: "This month" });
    expect(month).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-13&from=2026-12-01&to=2026-12-14",
    );
    expect(month).not.toHaveClass("font-semibold");
    expect(screen.getByText(/· 7 days/)).toBeInTheDocument();
  });

  test("totals add up the range and list it by kind", () => {
    renderPage();
    const range = screen.getByLabelText("From").closest("section") as HTMLElement;
    expect(within(range).getByText("Activities").nextSibling).toHaveTextContent("4");
    // 5 offline + 20 online + 4 present.
    expect(within(range).getByText("Reached").nextSibling).toHaveTextContent("29");
    expect(within(range).getByText("By kind: Evangelism 2 · Discipleship 2")).toBeInTheDocument();
  });
});

describe("the exports stay on the admin route", () => {
  test("range and day exports carry the location group", () => {
    renderPage({ unitId: 3 });
    expect(screen.getByRole("link", { name: "Export this range" })).toHaveAttribute(
      "href",
      "/api/admin/ministry/export?from=2026-12-08&to=2026-12-14&unit=3",
    );
    expect(screen.getByRole("link", { name: "Export this day" })).toHaveAttribute(
      "href",
      "/api/admin/ministry/export?date=2026-12-13&unit=3",
    );
  });

  test("without a group the exports cover everyone", () => {
    renderPage();
    expect(screen.getByRole("link", { name: "Export this range" })).toHaveAttribute(
      "href",
      "/api/admin/ministry/export?from=2026-12-08&to=2026-12-14",
    );
  });
});

describe("by member", () => {
  test("starts with the most reached first and sorts by any column", async () => {
    const user = userEvent.setup();
    renderPage();
    const table = section(/By member \(2\)/).querySelector("table") as HTMLElement;
    const names = () => bodyRows(table).map((row) => row.cells[0].textContent);
    expect(names()).toEqual(["Zainab Musa", "Ada Obi"]);
    expect(within(table).getByRole("columnheader", { name: /Reached/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );

    await user.click(within(table).getByRole("button", { name: /Member/ }));
    expect(names()).toEqual(["Ada Obi", "Zainab Musa"]);
    expect(within(table).getByRole("columnheader", { name: /Member/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    expect(within(table).getByRole("columnheader", { name: /Reached/ })).toHaveAttribute(
      "aria-sort",
      "none",
    );

    await user.click(within(table).getByRole("button", { name: /Member/ }));
    expect(names()).toEqual(["Zainab Musa", "Ada Obi"]);

    await user.click(within(table).getByRole("button", { name: /Days/ }));
    expect(names()).toEqual(["Ada Obi", "Zainab Musa"]);

    // Equal activities fall back to the name.
    await user.click(within(table).getByRole("button", { name: /Activities/ }));
    expect(names()).toEqual(["Zainab Musa", "Ada Obi"]);
    await user.click(within(table).getByRole("button", { name: /Activities/ }));
    expect(names()).toEqual(["Ada Obi", "Zainab Musa"]);

    await user.click(within(table).getByRole("button", { name: /Saved/ }));
    expect(names()).toEqual(["Ada Obi", "Zainab Musa"]);
  });

  test("names open the member, with their kinds on the activities count", () => {
    renderPage();
    const table = section(/By member/).querySelector("table") as HTMLElement;
    expect(within(table).getByRole("link", { name: "Ada Obi" })).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14&member=u-ada",
    );
    const zainab = bodyRows(table)[0];
    expect(zainab.cells[1]).toHaveTextContent("—");
    expect(zainab.cells[3]).toHaveAttribute("title", "Discipleship 2");
  });

  test("an empty range says so", () => {
    renderPage({ totalsByMember: [], totalsByDay: [] });
    for (const name of [/By member/, /Day by day/]) {
      expect(within(section(name)).getByText("No activities in this range.")).toBeInTheDocument();
    }
  });
});

describe("day by day", () => {
  test("newest first, sortable, each day opening the one-day table", async () => {
    const user = userEvent.setup();
    renderPage();
    const table = section(/Day by day/).querySelector("table") as HTMLElement;
    const days = () => bodyRows(table).map((row) => row.cells[0].textContent);
    const [first, second] = days();
    expect(bodyRows(table)[0].querySelector("a")).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14",
    );
    await user.click(within(table).getByRole("button", { name: /Members/ }));
    expect(days()).toEqual([second, first]);
    await user.click(within(table).getByRole("button", { name: /Day/ }));
    expect(days()).toEqual([second, first]);
    expect(within(table).getByRole("columnheader", { name: /Day/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    expect(bodyRows(table)[0].cells[2]).toHaveAttribute(
      "title",
      "Evangelism 1 · Discipleship 2",
    );
  });
});

describe("one member's days", () => {
  test("shows each day, greys empty ones and opens a day's activities with notes", async () => {
    const user = userEvent.setup();
    renderPage({ member });
    const panel = section(/Ada Obi · Lekki · day by day/);
    expect(within(panel).getByRole("link", { name: "Close" })).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14",
    );
    const table = panel.querySelector("table") as HTMLElement;
    const [busy, empty] = bodyRows(table);
    expect(busy.cells[busy.cells.length - 2].textContent).toBe("Bible reading · Prayer Watch");
    expect(empty).toHaveClass("text-zinc-400");
    expect(within(empty).queryByRole("button")).toBeNull();

    const toggle = within(busy).getByRole("button", { name: /Show activities on/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(within(table).getByText("Prayed with a trader")).toBeInTheDocument();
    expect(document.getElementById("member-day-2026-12-13")).not.toBeNull();
    await user.click(toggle);
    expect(within(table).queryByText("Prayed with a trader")).toBeNull();
  });

  test("names the member on the people met", () => {
    renderPage({ member });
    expect(section(/People met in ministry/)).toHaveTextContent("People met in ministry · by Ada Obi");
  });
});

describe("people met in ministry", () => {
  test("the list goes to the staff browser with the viewer, starting on to follow up", () => {
    renderPage();
    expect(within(section(/People met in ministry/)).getByText("Kemi Ade")).toBeInTheDocument();
    expect(browserProps.last).toMatchObject({
      contacts,
      today: TODAY,
      viewer: { userId: "admin-1", isAdmin: true },
      staff: true,
      defaultStatus: "pending",
      emptyText: "No one has been recorded in this range.",
    });
  });

  test("warns only when the range holds more people than were loaded", () => {
    renderPage();
    expect(screen.queryByText(/more people than can be listed/)).toBeNull();
    renderPage({ contactLimitReached: true });
    expect(screen.getByText(/export it to get\s+everyone/)).toBeInTheDocument();
  });
});

describe("one day, every member", () => {
  test("moves between days, never past today", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: /One day:/ })).not.toHaveTextContent("(today)");
    expect(screen.getByRole("link", { name: "Previous day" })).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-12&from=2026-12-08&to=2026-12-14",
    );
    expect(screen.getByRole("link", { name: "Next day" })).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-14&from=2026-12-08&to=2026-12-14",
    );
    fireEvent.change(screen.getByLabelText("Day"), { target: { value: "2026-12-01" } });
    expect(push).toHaveBeenCalledWith(
      "/admin/ministry?date=2026-12-01&from=2026-12-08&to=2026-12-14",
    );
  });

  test("today has no next day", () => {
    renderPage({ dateKey: TODAY });
    expect(screen.getByRole("heading", { name: /One day:/ })).toHaveTextContent("(today)");
    expect(screen.queryByRole("link", { name: "Next day" })).toBeNull();
  });

  test("counts who reported and adds up their day", () => {
    renderPage();
    const day = section(/One day:/);
    expect(within(day).getByText("Reported").nextSibling).toHaveTextContent("1 of 2");
    expect(within(day).getByText("By kind: Evangelism 1")).toBeInTheDocument();
  });

  test("hides members who logged nothing until asked, and opens a member's activities", async () => {
    const user = userEvent.setup();
    renderPage();
    const day = section(/One day:/);
    const table = day.querySelector("table") as HTMLElement;
    expect(bodyRows(table)).toHaveLength(1);
    const ada = bodyRows(table)[0];
    expect(ada.cells[ada.cells.length - 2]).toHaveTextContent("Bible reading · Prayer Watch");
    expect(ada.cells[ada.cells.length - 2]).toHaveAttribute(
      "title",
      expect.stringContaining("Prayer Watch: morning"),
    );
    expect(within(ada).getByRole("link", { name: "Ada Obi" })).toHaveAttribute(
      "href",
      "/admin/ministry?date=2026-12-13&from=2026-12-08&to=2026-12-14&member=u-ada",
    );

    await user.click(within(ada).getByRole("button", { name: "Show activities for Ada Obi" }));
    expect(within(table).getByText("Met at the bus stop")).toBeInTheDocument();
    expect(document.getElementById("day-member-u-ada")).not.toBeNull();

    await user.click(within(day).getByLabelText("Show members who logged nothing"));
    const tunde = within(table).getByRole("link", { name: "Tunde Bello" }).closest("tr") as HTMLTableRowElement;
    expect(tunde).toHaveClass("text-zinc-400");
    expect(within(tunde).queryByRole("button")).toBeNull();
    expect(tunde.cells[tunde.cells.length - 2]).toHaveTextContent("—");
  });

  test("empty days say why", async () => {
    const user = userEvent.setup();
    renderPage({ rows: [] });
    expect(screen.getByText("No members in this group.")).toBeInTheDocument();
    renderPage({ rows: [rows[1]] });
    expect(screen.getByText("No activities for this day yet.")).toBeInTheDocument();
    await user.click(screen.getAllByLabelText("Show members who logged nothing")[1]);
    expect(screen.queryByText("No activities for this day yet.")).toBeNull();
  });
});
