// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { AdvancedTeaching } from "@/lib/dashboard/library";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const markAdvancedTeachingHeardAction = vi.fn();
vi.mock("@/app/(site)/dashboard/library/_actions/library-actions", () => ({
  markAdvancedTeachingHeardAction: (input: unknown) => markAdvancedTeachingHeardAction(input),
}));
const registerAdvancedSogpInterestAction = vi.fn();
vi.mock("@/app/(site)/dashboard/_actions/advanced-sogp", () => ({
  registerAdvancedSogpInterestAction: () => registerAdvancedSogpInterestAction(),
}));

import { LibraryAdvanced } from "./library-advanced";

const TEACHINGS: AdvancedTeaching[] = [
  { lessonId: 41, lessonNumber: 201, title: "God – Introduction to Theology", heard: true },
  { lessonId: 42, lessonNumber: 202, title: "God – His Mind 1", heard: false },
  { lessonId: 43, lessonNumber: 901, title: "Eschatology – Introduction to the Last Days 1", heard: false },
];

const course = (name: string) => screen.getByText(name).closest("li")!;

beforeEach(() => {
  refresh.mockReset();
  markAdvancedTeachingHeardAction.mockReset();
  registerAdvancedSogpInterestAction.mockReset();
});

describe("LibraryAdvanced", () => {
  test("says Coming soon and offers to tell the person while nothing is published", () => {
    render(<LibraryAdvanced teachings={[]} enrolled registered={false} />);
    expect(screen.getByText("Coming soon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tell me when it’s ready" })).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  test("groups the teachings into their courses, counts what's listened and links each to its page", () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered />);
    expect(screen.getByText("PPC 5 · 1 of 3 listened")).toBeInTheDocument();
    expect(within(course("CDO 2 · God")).getByText("1 of 2 listened")).toBeInTheDocument();
    expect(within(course("CDO 9 · Eschatology")).getByText("1 teaching")).toBeInTheDocument();
    // Titles leave the course's name off, in order.
    expect(within(course("CDO 2 · God")).getAllByRole("listitem").map(item => item.textContent)).toEqual(["1Introduction to Theology", "2His Mind 1"]);
    expect(screen.getByRole("link", { name: "His Mind 1" })).toHaveAttribute("href", "/dashboard/library/advanced-ppc/42");
    expect(screen.queryByText("Coming soon")).not.toBeInTheDocument();
  });

  test("the first course not yet finished starts open, and each course folds on its own", async () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered />);
    expect(screen.getByRole("button", { name: "Hide God" })).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: "Show Eschatology" }));
    expect(screen.getByRole("button", { name: "Hide Eschatology" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Hide God" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Hide God" }));
    expect(screen.getByRole("button", { name: "Show God" })).toHaveAttribute("aria-expanded", "false");
  });

  test("once a course is finished, the next one starts open", () => {
    render(<LibraryAdvanced teachings={TEACHINGS.map(item => ({ ...item, heard: item.lessonNumber < 300 }))} enrolled registered />);
    expect(screen.getByRole("button", { name: "Show God" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Eschatology" })).toBeInTheDocument();
    expect(within(course("CDO 2 · God")).getByText("All listened")).toBeInTheDocument();
  });

  test("a tick shows at once and saves", async () => {
    markAdvancedTeachingHeardAction.mockResolvedValue({ ok: true });
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark God – His Mind 1 as listened" }));
    expect(screen.getByRole("button", { name: "God – His Mind 1: listened" })).toBeInTheDocument();
    expect(screen.getByText("PPC 5 · 2 of 3 listened")).toBeInTheDocument();
    expect(markAdvancedTeachingHeardAction).toHaveBeenCalledWith({ lessonId: 42, heard: true });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed save rolls the tick back with a message", async () => {
    markAdvancedTeachingHeardAction.mockResolvedValue({ ok: false, error: "Couldn’t save that." });
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered={false} />);
    await userEvent.click(screen.getByRole("button", { name: "God – Introduction to Theology: listened" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByRole("button", { name: "God – Introduction to Theology: listened" })).toBeInTheDocument();
    expect(screen.getByText("PPC 5 · 1 of 3 listened")).toBeInTheDocument();
  });

  test("the preview keeps ticks on the page and saves nothing", async () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered={false} preview linkBase="/preview?lesson=" />);
    await userEvent.click(screen.getByRole("button", { name: "Mark God – His Mind 1 as listened" }));
    expect(screen.getByRole("button", { name: "God – His Mind 1: listened" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "His Mind 1" })).toHaveAttribute("href", "/preview?lesson=42");
    expect(markAdvancedTeachingHeardAction).not.toHaveBeenCalled();
  });

  test("someone not enrolled sees the courses and titles and how to enrol, with no ticks or links", () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled={false} registered={false} />);
    expect(screen.getByText("PPC 5 · 3 teachings")).toBeInTheDocument();
    expect(within(course("CDO 2 · God")).getByText("2 teachings")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Enrol in SOGP" })).toHaveAttribute("href", "/sogp/enrol");
    expect(screen.queryByRole("link", { name: "His Mind 1" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /listened/ })).not.toBeInTheDocument();
  });
});
