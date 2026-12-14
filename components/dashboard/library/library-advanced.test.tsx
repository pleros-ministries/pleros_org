// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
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
  { lessonId: 41, title: "Teaching one", heard: true },
  { lessonId: 42, title: "Teaching two", heard: false },
  { lessonId: 43, title: "Teaching three", heard: false },
];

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

  test("lists the teachings in order, counts what's listened and links each to its page", () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered />);
    expect(screen.getByText("PPC 5 · 1 of 3 listened")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map(item => item.textContent)).toEqual(["1Teaching one", "2Teaching two", "3Teaching three"]);
    expect(screen.getByRole("link", { name: "Teaching two" })).toHaveAttribute("href", "/dashboard/library/advanced-ppc/42");
    expect(screen.queryByText("Coming soon")).not.toBeInTheDocument();
  });

  test("a tick shows at once and saves", async () => {
    markAdvancedTeachingHeardAction.mockResolvedValue({ ok: true });
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark Teaching two as listened" }));
    expect(screen.getByRole("button", { name: "Teaching two: listened" })).toBeInTheDocument();
    expect(screen.getByText("PPC 5 · 2 of 3 listened")).toBeInTheDocument();
    expect(markAdvancedTeachingHeardAction).toHaveBeenCalledWith({ lessonId: 42, heard: true });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed save rolls the tick back with a message", async () => {
    markAdvancedTeachingHeardAction.mockResolvedValue({ ok: false, error: "Couldn’t save that." });
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered={false} />);
    await userEvent.click(screen.getByRole("button", { name: "Teaching one: listened" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByRole("button", { name: "Teaching one: listened" })).toBeInTheDocument();
    expect(screen.getByText("PPC 5 · 1 of 3 listened")).toBeInTheDocument();
  });

  test("the preview keeps ticks on the page and saves nothing", async () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled registered={false} preview linkBase="/preview?lesson=" />);
    await userEvent.click(screen.getByRole("button", { name: "Mark Teaching three as listened" }));
    expect(screen.getByRole("button", { name: "Teaching three: listened" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Teaching three" })).toHaveAttribute("href", "/preview?lesson=43");
    expect(markAdvancedTeachingHeardAction).not.toHaveBeenCalled();
  });

  test("someone not enrolled sees the titles and how to enrol, with no ticks or links", () => {
    render(<LibraryAdvanced teachings={TEACHINGS} enrolled={false} registered={false} />);
    expect(screen.getByText("PPC 5 · 3 teachings")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Enrol in SOGP" })).toHaveAttribute("href", "/sogp/enrol");
    expect(screen.queryByRole("link", { name: "Teaching two" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /listened/ })).not.toBeInTheDocument();
  });
});
