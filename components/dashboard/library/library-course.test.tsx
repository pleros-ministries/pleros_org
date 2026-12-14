// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { LibraryLevel } from "@/lib/dashboard/library";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const markTeachingHeardAction = vi.fn();
vi.mock("@/app/(site)/dashboard/library/_actions/library-actions", () => ({
  markTeachingHeardAction: (input: unknown) => markTeachingHeardAction(input),
}));

import { LibraryCourse } from "./library-course";

const teaching = (n: number, heard: boolean) => ({ key: `t${n}`, title: `Teaching ${n}`, heard, dayNumber: n, open: true, lessonId: 100 + n });
const LEVELS: LibraryLevel[] = [
  { level: 1, title: "Foundations", teachings: [teaching(1, true), teaching(2, true)], heard: 2, total: 2 },
  { level: 2, title: "Doctrinal summaries", teachings: [teaching(3, true), teaching(4, false)], heard: 1, total: 2 },
];

beforeEach(() => {
  refresh.mockReset();
  markTeachingHeardAction.mockReset();
});

describe("LibraryCourse", () => {
  test("opens the first unfinished level and counts what's listened", () => {
    render(<LibraryCourse levels={LEVELS} enrolled />);
    expect(screen.getByText("PPC 1 to 3 · 3 of 4 listened")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide PPC 2" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Show PPC 1" })).toHaveAttribute("aria-expanded", "false");
  });

  test("a tick shows at once and saves", async () => {
    markTeachingHeardAction.mockResolvedValue({ ok: true });
    render(<LibraryCourse levels={LEVELS} enrolled />);
    await userEvent.click(screen.getByRole("button", { name: "Mark Teaching 4 as listened" }));
    expect(screen.getByRole("button", { name: "Teaching 4: listened" })).toBeInTheDocument();
    expect(screen.getByText("PPC 1 to 3 · 4 of 4 listened")).toBeInTheDocument();
    expect(markTeachingHeardAction).toHaveBeenCalledWith({ lessonId: 104, heard: true });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed save rolls the tick back with a message", async () => {
    markTeachingHeardAction.mockResolvedValue({ ok: false, error: "Couldn’t save that." });
    render(<LibraryCourse levels={LEVELS} enrolled />);
    await userEvent.click(screen.getByRole("button", { name: "Mark Teaching 4 as listened" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByRole("button", { name: "Mark Teaching 4 as listened" })).toBeInTheDocument();
    expect(screen.getByText("PPC 1 to 3 · 3 of 4 listened")).toBeInTheDocument();
  });

  test("the preview keeps ticks on the page and saves nothing", async () => {
    render(<LibraryCourse levels={LEVELS} enrolled preview />);
    await userEvent.click(screen.getByRole("button", { name: "Mark Teaching 4 as listened" }));
    expect(screen.getByRole("button", { name: "Teaching 4: listened" })).toBeInTheDocument();
    expect(markTeachingHeardAction).not.toHaveBeenCalled();
  });

  test("someone not enrolled sees the levels and how to enrol, with no ticks", () => {
    render(<LibraryCourse levels={LEVELS} enrolled={false} />);
    expect(screen.getByText("PPC 1 to 3 · 4 teachings")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Enrol in SOGP" })).toHaveAttribute("href", "/sogp/enrol");
    expect(screen.queryByRole("button", { name: /as listened/ })).not.toBeInTheDocument();
  });
});
