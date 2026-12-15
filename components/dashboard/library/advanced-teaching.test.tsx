// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const markAdvancedTeachingHeardAction = vi.fn();
vi.mock("@/app/(site)/dashboard/library/_actions/library-actions", () => ({
  markAdvancedTeachingHeardAction: (input: unknown) => markAdvancedTeachingHeardAction(input),
}));
// "Do you have a question?" is its own component's business; here it only needs to be asked.
const prompt = vi.fn();
vi.mock("@/components/sogp/ask-after-teaching", () => ({ useAskAfterTeaching: () => ({ prompt, ui: null }) }));
// Cleaning notes is safe-html's own business (its DOMPurify needs jsdom, which happy-dom can't load).
vi.mock("@/lib/safe-html", () => ({ safeHtml: (html: string | null) => html ?? "" }));

import { AdvancedTeachingView } from "./advanced-teaching";

const props = {
  lessonId: 42, title: "God – His Mind 1", shortTitle: "His Mind 1", course: "God", audioUrl: null, notesContent: null, heard: false, position: 2, total: 3,
  previous: { lessonId: 41, title: "God – Introduction to Theology", course: "God", cdo: 2 }, next: { lessonId: 43, title: "God – His Mind 2", course: "God", cdo: 2 },
};

beforeEach(() => {
  refresh.mockReset();
  markAdvancedTeachingHeardAction.mockReset();
  prompt.mockReset();
});

describe("AdvancedTeachingView", () => {
  test("says where the teaching sits in its course and steps either side", () => {
    render(<AdvancedTeachingView {...props} />);
    expect(screen.getByRole("heading", { name: "His Mind 1" })).toBeInTheDocument();
    expect(screen.getByText("God · Teaching 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous teaching: God – Introduction to Theology" })).toHaveAttribute("href", "/dashboard/library/advanced-ppc/41");
    expect(screen.getByRole("link", { name: /Continue to teaching 3/ })).toHaveAttribute("href", "/dashboard/library/advanced-ppc/43");
  });

  test("the last teaching of a course continues into the next course", () => {
    render(<AdvancedTeachingView {...props} position={3} next={{ lessonId: 50, title: "Sin and Its Implication – Part 1", course: "Sin and its implication", cdo: 4 }} />);
    expect(screen.getByRole("link", { name: /Continue to CDO 4/ })).toHaveAttribute("href", "/dashboard/library/advanced-ppc/50");
  });

  test("the last teaching steps back to Advanced PPC", () => {
    render(<AdvancedTeachingView {...props} position={3} next={null} />);
    expect(screen.getByRole("link", { name: /Back to Advanced PPC/ })).toHaveAttribute("href", "/dashboard/library/advanced-ppc");
  });

  test("Mark listened shows at once, saves and asks for a question", async () => {
    markAdvancedTeachingHeardAction.mockResolvedValue({ ok: true });
    render(<AdvancedTeachingView {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark listened" }));
    expect(screen.getByRole("button", { name: "Listened" })).toHaveAttribute("aria-pressed", "true");
    expect(markAdvancedTeachingHeardAction).toHaveBeenCalledWith({ lessonId: 42, heard: true });
    expect(prompt).toHaveBeenCalledWith({ guid: "sogp-lesson-42", title: "God – His Mind 1" });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed save rolls back with a message", async () => {
    markAdvancedTeachingHeardAction.mockResolvedValue({ ok: false, error: "Couldn’t save that." });
    render(<AdvancedTeachingView {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark listened" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByRole("button", { name: "Mark listened" })).toHaveAttribute("aria-pressed", "false");
  });

  test("shows real notes, and keeps a one-line holding message out", () => {
    const notes = "<p>These notes run long enough to be the teaching’s real notes rather than a line saying they’re coming.</p>";
    const { rerender } = render(<AdvancedTeachingView {...props} notesContent={notes} />);
    expect(screen.getByRole("heading", { name: "Notes" })).toBeInTheDocument();
    rerender(<AdvancedTeachingView {...props} notesContent="<p>Notes coming soon.</p>" />);
    expect(screen.queryByRole("heading", { name: "Notes" })).not.toBeInTheDocument();
  });
});
