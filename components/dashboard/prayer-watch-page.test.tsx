// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({
  togglePrayerWatchAttendanceAction: vi.fn(),
  saveBibleReadingLogAction: vi.fn(),
}));
vi.mock("@/app/_actions/prayer-watch-actions", () => actions);

import { PrayerWatchPage } from "./prayer-watch-page";

type Props = Parameters<typeof PrayerWatchPage>[0];

const BASE: Props = {
  year: 2026,
  month: 6,
  todayKey: "2026-07-13",
  attendanceRecords: [
    { dateKey: "2026-07-01", session: "morning" },
    { dateKey: "2026-07-01", session: "evening" },
    { dateKey: "2026-07-03", session: "afternoon" },
  ],
  bibleReadingLogs: [
    { dateKey: "2026-07-01", chaptersRead: 4, currentBook: "Matthew", currentChapter: 4 },
    { dateKey: "2026-07-03", chaptersRead: 5, currentBook: "Mark", currentChapter: 9 },
  ],
};

function renderPage(overrides: Partial<Props> = {}) {
  return render(<PrayerWatchPage {...BASE} {...overrides} />);
}

// React and Base UI generate ids per render; normalise them so snapshots only catch real markup changes.
function normalise(html: string): string {
  return html
    .replace(/_r_[0-9a-z]+_/g, "_r_ID_")
    .replace(/«r[0-9a-z]+»/g, "«rID»")
    .replace(/:r[0-9a-z]+:/g, ":rID:")
    .replace(/base-ui-[\w:«»-]+/g, "base-ui-ID");
}

function dialog() {
  return screen.getByRole("dialog");
}

function formValues(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}

beforeEach(() => {
  actions.togglePrayerWatchAttendanceAction.mockReset();
  actions.saveBibleReadingLogAction.mockReset();
});

describe("PrayerWatchPage calendar", () => {
  test("shows the month, the count of days logged and the legend", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Prayer Watch" })).toBeInTheDocument();
    expect(screen.getByText("July 2026")).toBeInTheDocument();
    expect(screen.getByText("2 days logged")).toBeInTheDocument();
    for (const label of ["Attended", "Missed", "Upcoming"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    for (const day of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]) {
      expect(screen.getByText(day)).toBeInTheDocument();
    }
  });

  test("says one day in the singular", () => {
    renderPage({ attendanceRecords: [{ dateKey: "2026-07-02", session: "unspecified" }] });
    expect(screen.getByText("1 day logged")).toBeInTheDocument();
  });

  test("labels each day with its state and disables the days still to come", () => {
    renderPage();
    expect(screen.getByRole("button", { name: "2026-07-01: attended" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "2026-07-02: missed" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "2026-07-13: missed" })).toHaveClass("ring-2");
    expect(screen.getByRole("button", { name: "2026-07-14: future" })).toBeDisabled();
  });

  test("full markup with no day open", () => {
    const { container } = renderPage();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });
});

describe("PrayerWatchPage day dialog: Prayer", () => {
  test("opens a day with its date in UTC and the morning watch chosen", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-02: missed" }));
    expect(within(dialog()).getByRole("heading", { name: "Thursday, July 2" })).toBeInTheDocument();
    expect(within(dialog()).getByText("Log your Prayer Watch attendance or Bible reading for this day.")).toBeInTheDocument();
    expect(within(dialog()).getByText("Did you join the morning Prayer Watch live?")).toBeInTheDocument();
    expect(within(dialog()).getByRole("button", { name: "Log attendance" })).toBeInTheDocument();
    const stream = within(dialog()).getByText("Pray with recorded stream").closest("a");
    expect(stream).toHaveAttribute("href", "https://youtube.com/@PlerosLive");
    expect(stream).toHaveAttribute("target", "_blank");
    expect(formValues(dialog().querySelector("form")!)).toEqual({
      date: "2026-07-02",
      session: "morning",
      attended: "false",
    });
  });

  test("shows each session's time, or Logged when it was kept", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-01: attended" }));
    const d = within(dialog());
    expect(d.getByRole("button", { name: /Morning\s*Logged/ })).toBeInTheDocument();
    expect(d.getByRole("button", { name: /Afternoon\s*12:30 pm/ })).toBeInTheDocument();
    expect(d.getByRole("button", { name: /Evening\s*Logged/ })).toBeInTheDocument();
    expect(d.getByText("You logged the morning Prayer Watch.")).toBeInTheDocument();
    expect(d.getByRole("button", { name: "Undo log" })).toBeInTheDocument();
    expect(d.queryByText("Pray with recorded stream")).not.toBeInTheDocument();
    expect(formValues(dialog().querySelector("form")!)).toMatchObject({ attended: "true" });
  });

  test("choosing another session changes the question and what's sent", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-01: attended" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: /Afternoon/ }));
    expect(within(dialog()).getByText("Did you join the afternoon Prayer Watch live?")).toBeInTheDocument();
    expect(within(dialog()).getByRole("button", { name: "Log attendance" })).toBeInTheDocument();
    expect(formValues(dialog().querySelector("form")!)).toEqual({
      date: "2026-07-01",
      session: "afternoon",
      attended: "false",
    });
  });

  test("logging sends the form, shows Saving while it runs and shows an error", async () => {
    let resolve!: (value: { error: string | null }) => void;
    actions.togglePrayerWatchAttendanceAction.mockImplementation(
      () => new Promise((r) => { resolve = r; }),
    );
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-02: missed" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: /Evening/ }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Log attendance" }));
    expect(await within(dialog()).findByRole("button", { name: "Saving..." })).toBeDisabled();
    const [, formData] = actions.togglePrayerWatchAttendanceAction.mock.calls[0];
    expect(Object.fromEntries((formData as FormData).entries())).toEqual({
      date: "2026-07-02",
      session: "evening",
      attended: "false",
    });
    resolve({ error: "Couldn't save that. Check your connection and try again." });
    expect(await within(dialog()).findByText("Couldn't save that. Check your connection and try again.")).toBeInTheDocument();
    await vi.waitFor(() => expect(within(dialog()).getByRole("button", { name: "Log attendance" })).toBeEnabled());
  });

  test("full markup of the Prayer tab", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-01: attended" }));
    expect(normalise(document.body.innerHTML)).toMatchSnapshot();
  });
});

describe("PrayerWatchPage day dialog: Bible reading", () => {
  test("opens on the Bible tab from the address with that day's reading", async () => {
    renderPage({ initialDateKey: "2026-07-03", initialTab: "bible" });
    const d = within(await screen.findByRole("dialog"));
    expect(d.getByRole("heading", { name: "Friday, July 3" })).toBeInTheDocument();
    expect(d.getByRole("spinbutton", { name: "Chapters read" })).toHaveValue(5);
    expect(d.getByRole("combobox", { name: "Current book" })).toHaveValue("Mark");
    expect(d.getByRole("spinbutton", { name: "Current chapter" })).toHaveValue(9);
    expect(d.getByRole("spinbutton", { name: "Current chapter" })).toHaveAttribute("max", "16");
    expect(d.getByRole("button", { name: "Save Bible reading" })).toBeInTheDocument();
  });

  test("a day with no reading starts at Matthew 1 and switching tabs keeps the day", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-02: missed" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Bible reading" }));
    const d = within(dialog());
    expect(d.getByRole("spinbutton", { name: "Chapters read" })).toHaveValue(1);
    expect(d.getByRole("combobox", { name: "Current book" })).toHaveValue("Matthew");
    expect(d.getByRole("spinbutton", { name: "Current chapter" })).toHaveValue(1);
    await userEvent.click(d.getByRole("button", { name: "Prayer" }));
    expect(d.getByText("Did you join the morning Prayer Watch live?")).toBeInTheDocument();
  });

  test("changing the book resets the chapter and updates the projection", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-03: attended" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Bible reading" }));
    const d = within(dialog());
    const before = d.getByText(/./, { selector: "p.border-t" }).textContent;
    await userEvent.selectOptions(d.getByRole("combobox", { name: "Current book" }), "Genesis");
    expect(d.getByRole("spinbutton", { name: "Current chapter" })).toHaveValue(1);
    expect(d.getByRole("spinbutton", { name: "Current chapter" })).toHaveAttribute("max", "50");
    const after = d.getByText(/./, { selector: "p.border-t" }).textContent;
    expect(after).not.toEqual(before);
  });

  test("saving sends the form, shows Saving and then the error", async () => {
    let resolve!: (value: { error: string | null }) => void;
    actions.saveBibleReadingLogAction.mockImplementation(
      () => new Promise((r) => { resolve = r; }),
    );
    renderPage({ initialDateKey: "2026-07-01", initialTab: "bible" });
    const d = within(await screen.findByRole("dialog"));
    const chapters = d.getByRole("spinbutton", { name: "Chapters read" });
    await userEvent.clear(chapters);
    await userEvent.type(chapters, "3");
    await userEvent.click(d.getByRole("button", { name: "Save Bible reading" }));
    expect(await d.findByRole("button", { name: "Saving..." })).toBeDisabled();
    const [, formData] = actions.saveBibleReadingLogAction.mock.calls[0];
    expect(Object.fromEntries((formData as FormData).entries())).toEqual({
      date: "2026-07-01",
      chaptersRead: "3",
      currentBook: "Matthew",
      currentChapter: "4",
    });
    resolve({ error: "Couldn't save that reading." });
    expect(await d.findByText("Couldn't save that reading.")).toBeInTheDocument();
    await vi.waitFor(() => expect(d.getByRole("button", { name: "Save Bible reading" })).toBeEnabled());
  });

  test("full markup of the Bible reading tab", async () => {
    renderPage({ initialDateKey: "2026-07-01", initialTab: "bible" });
    await screen.findByRole("dialog");
    expect(normalise(document.body.innerHTML)).toMatchSnapshot();
  });
});

describe("PrayerWatchPage reopening and closing", () => {
  test("opening a new day resets the tab, session and reading fields", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "2026-07-01: attended" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: /Evening/ }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Bible reading" }));
    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "2026-07-03: attended" }));
    expect(within(dialog()).getByText("Did you join the morning Prayer Watch live?")).toBeInTheDocument();
    await userEvent.click(within(dialog()).getByRole("button", { name: "Bible reading" }));
    expect(within(dialog()).getByRole("combobox", { name: "Current book" })).toHaveValue("Mark");
  });

  test("the close button shuts the dialog", async () => {
    renderPage({ initialDateKey: "2026-07-02" });
    await screen.findByRole("dialog");
    await userEvent.click(within(dialog()).getByRole("button", { name: /close/i }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
