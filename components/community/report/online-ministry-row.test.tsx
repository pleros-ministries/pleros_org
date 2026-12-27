// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const actions = vi.hoisted(() => ({ saveNoReasonAction: vi.fn(), saveOnlineMinistryAction: vi.fn() }));
vi.mock("@/app/(site)/dashboard/community/_actions/report-answer-actions", () => ({ saveNoReasonAction: actions.saveNoReasonAction }));
vi.mock("@/app/(site)/dashboard/community/_actions/report-popup-actions", () => ({ saveOnlineMinistryAction: actions.saveOnlineMinistryAction }));
// The share pop-up is its own component: a stand-in says when it's open.
vi.mock("@/components/sogp/share-learning-progress-dialog", () => ({
  ShareLearningProgressDialog: ({ open }: { open: boolean }) => open ? <div data-testid="share">Share dialog</div> : null,
}));
vi.mock("@/components/sogp/sogp-query-provider", () => ({ SogpQueryProvider: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

import { OnlineMinistryRow } from "./online-ministry-row";

const row = (props: Partial<ComponentProps<typeof OnlineMinistryRow>> = {}) =>
  render(<ol><OnlineMinistryRow number={5} dateKey="2026-12-16" saved={[]} writable dayWord="today" canShare {...props} /></ol>);

beforeEach(() => {
  vi.clearAllMocks();
  actions.saveNoReasonAction.mockResolvedValue({ ok: true });
  actions.saveOnlineMinistryAction.mockResolvedValue({ ok: true });
});

describe("Online ministry answers Yes or No (user, 16 December 2026)", () => {
  test("asks the question with No and Yes until it's answered", () => {
    row();
    expect(screen.getByText("Did you do any online ministry today?")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Did you do any online ministry today?" })).toHaveTextContent("NoYes");
    expect(screen.queryByText("Share what you learnt")).not.toBeInTheDocument();
  });

  test("Yes asks where, offers Share what you learnt, and saves what's picked", async () => {
    const onAnswered = vi.fn();
    row({ onAnswered });
    await userEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.getByText("Where did you share the word online today?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Share what you learnt/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "WhatsApp" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Shared on WhatsApp")).toBeInTheDocument();
    expect(onAnswered).toHaveBeenLastCalledWith(true);
    expect(actions.saveOnlineMinistryAction).toHaveBeenCalledWith({ dateKey: "2026-12-16", platforms: ["whatsapp"] });
  });

  test("No asks for a reason, offers Share what you learnt, and shows the reason once saved", async () => {
    row();
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    expect(screen.getByText("Why no online ministry today?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Share what you learnt/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Failed to engage in online ministry" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Failed to engage in online ministry")).toBeInTheDocument();
    expect(actions.saveNoReasonAction).toHaveBeenCalledWith({ dateKey: "2026-12-16", part: "online", reason: "Failed to engage in online ministry" });
    // Answered, it still offers Share what you learnt under its words.
    expect(screen.getByRole("button", { name: "Share what you learnt" })).toBeInTheDocument();
  });

  test("sharing from the No sheet saves a ready reason on the way and opens the share pop-up", async () => {
    row();
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    await userEvent.click(screen.getByRole("button", { name: "Failed to engage in online ministry" }));
    await userEvent.click(screen.getByRole("button", { name: /Share what you learnt/ }));
    expect(screen.getByTestId("share")).toBeInTheDocument();
    expect(actions.saveNoReasonAction).toHaveBeenCalledWith({ dateKey: "2026-12-16", part: "online", reason: "Failed to engage in online ministry" });
  });

  test("a failed No comes back to the question with a message", async () => {
    actions.saveNoReasonAction.mockResolvedValueOnce({ ok: false, error: "Couldn’t save that. Check your connection and try again." });
    const onAnswered = vi.fn();
    row({ onAnswered });
    await userEvent.click(screen.getByRole("button", { name: "No" }));
    await userEvent.click(screen.getByRole("button", { name: "Failed to engage in online ministry" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByText("Did you do any online ministry today?")).toBeInTheDocument();
    expect(onAnswered).toHaveBeenLastCalledWith(false);
  });

  test("a saved No and a view-only day", () => {
    const { unmount } = row({ reason: "Failed to engage in online ministry" });
    expect(screen.getByRole("button", { name: "Change your answer" })).toBeInTheDocument();
    unmount();
    row({ writable: false });
    expect(screen.getByText("Not answered")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Yes" })).not.toBeInTheDocument();
  });

  test("without a teaching to share, the sheets don't offer it", async () => {
    row({ canShare: false });
    await userEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.queryByRole("button", { name: /Share what you learnt/ })).not.toBeInTheDocument();
  });
});
