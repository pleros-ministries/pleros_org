// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ code: undefined as string | undefined, invite: vi.fn(), enrollment: vi.fn(), evaluate: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => mocks.code ? { value: mocks.code } : undefined }) }));
vi.mock("@/lib/db/queries/sogp", () => ({ getSogpEnrollmentByUserId: mocks.enrollment }));
vi.mock("@/lib/db/queries/sogp-discipleship", () => ({ getDiscipleshipInvite: mocks.invite, evaluateJoinForViewer: mocks.evaluate }));

import { getPendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import { FinishJoiningRow } from "./finish-joining-row";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.code = "ab12cd34";
  mocks.invite.mockResolvedValue({ leaderFirstName: "Ada", groupName: "Yaba group" });
  mocks.enrollment.mockResolvedValue({ id: 7 });
  mocks.evaluate.mockResolvedValue({ ok: true });
});

describe("finishing joining a group after its link", () => {
  test("someone who came through a link is led back to confirm", async () => {
    const invite = await getPendingGroupInvite("user");
    render(<FinishJoiningRow invite={invite!} />);
    expect(screen.getByRole("link", { name: /Finish joining Yaba group/ })).toHaveAttribute("href", "/sogp/discipleship/ab12cd34");
  });

  test("everyone else costs no database read", async () => {
    mocks.code = undefined;
    expect(await getPendingGroupInvite("user")).toBeNull();
    expect(mocks.invite).not.toHaveBeenCalled();
    expect(mocks.enrollment).not.toHaveBeenCalled();
  });

  test("nothing shows once they're in, or when the link has died", async () => {
    mocks.evaluate.mockResolvedValue({ ok: false, reason: "already_in_group" });
    expect(await getPendingGroupInvite("user")).toBeNull();
    mocks.invite.mockResolvedValue(null);
    expect(await getPendingGroupInvite("user")).toBeNull();
  });

  test("a failed read never breaks the page", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.invite.mockRejectedValue(new Error("down"));
    expect(await getPendingGroupInvite("user")).toBeNull();
  });
});
