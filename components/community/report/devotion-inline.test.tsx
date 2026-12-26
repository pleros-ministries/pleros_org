// @vitest-environment happy-dom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({ savePrayerOtherTimeAction: vi.fn(), togglePrayerWatchAttendanceAction: vi.fn(), saveBibleReadingLogAction: vi.fn(), removeBibleReadingLogAction: vi.fn() }));
vi.mock("@/app/_actions/prayer-watch-actions", () => actions);
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import { PrayerWatchInline } from "./devotion-inline";

const fill = (start: string, end: string) => {
  fireEvent.change(screen.getByLabelText("Start"), { target: { value: start } });
  fireEvent.change(screen.getByLabelText("End"), { target: { value: end } });
};

describe("Another time, from a start to an end (user, 26 December 2026)", () => {
  beforeEach(() => { vi.clearAllMocks(); actions.savePrayerOtherTimeAction.mockResolvedValue({ error: null }); });

  test("adds a start and end, shown at once", async () => {
    const onChange = vi.fn();
    render(<PrayerWatchInline date="2026-12-18" attended={["morning"]} disabled={false} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
    fill("22:15", "23:00");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("button", { name: "Remove 10:15 to 11:00 pm" })).toBeInTheDocument();
    expect(actions.savePrayerOtherTimeAction).toHaveBeenCalledWith({ date: "2026-12-18", time: "22:15", end: "23:00", remove: false });
    expect(onChange).toHaveBeenLastCalledWith(["morning", "unspecified"], ["22:15-23:00"]);
  });

  test("the same start again corrects its end, and a failed save puts the old one back", async () => {
    actions.savePrayerOtherTimeAction.mockResolvedValue({ error: "That couldn’t be saved. Try again." });
    render(<PrayerWatchInline date="2026-12-18" attended={["unspecified"]} times={["22:15"]} disabled={false} />);
    fill("22:15", "22:45");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("That couldn’t be saved."));
    expect(screen.getByRole("button", { name: "Remove 10:15 pm" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove 10:15 to 10:45 pm" })).not.toBeInTheDocument();
  });

  test("an end equal to the start is refused", async () => {
    render(<PrayerWatchInline date="2026-12-18" attended={[]} disabled={false} />);
    fill("22:15", "22:15");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent("The end needs to be later than the start.");
    expect(actions.savePrayerOtherTimeAction).not.toHaveBeenCalled();
  });
});
