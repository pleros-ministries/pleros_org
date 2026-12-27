// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ code: undefined as string | undefined, invite: vi.fn(), enrollment: vi.fn(), evaluate: vi.fn(), invitations: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => mocks.code ? { value: mocks.code } : undefined }) }));
vi.mock("@/lib/db/queries/sogp", () => ({ getSogpEnrollmentByUserId: mocks.enrollment }));
vi.mock("@/lib/db/queries/sogp-discipleship", () => ({ getDiscipleshipInvite: mocks.invite, evaluateJoinForViewer: mocks.evaluate }));

vi.mock("@/lib/db/queries/sogp-group-invitations", () => ({ listOwnPendingInvitations: mocks.invitations }));

import { getHomeGroupInvite, getPendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import { FinishJoiningRow } from "./finish-joining-row";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.code = "ab12cd34";
  mocks.invite.mockResolvedValue({ leaderFirstName: "Ada", groupName: "Yaba group" });
  mocks.enrollment.mockResolvedValue({ id: 7 });
  mocks.evaluate.mockResolvedValue({ ok: true });
  mocks.invitations.mockResolvedValue([]);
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

describe("You Home's waiting invitations", () => {
  const invitation = (id: number, extra = {}) => ({ id, groupName: "Ife group", leaderName: "Bola Ade", groupAvailable: true, ...extra });

  test("one invitation names the group and leads to its answer page", async () => {
    mocks.code = undefined;
    mocks.invitations.mockResolvedValue([invitation(12)]);
    render(<FinishJoiningRow invite={(await getHomeGroupInvite("user"))!} />);
    expect(screen.getByRole("link", { name: /You’re invited to Ife group/ })).toHaveAttribute("href", "/dashboard/sogp/invitations/12");
    expect(screen.getByText("Bola Ade invited you. Accept or decline")).toBeInTheDocument();
  });

  test("several are counted, leaving out groups that have closed", async () => {
    mocks.code = undefined;
    mocks.invitations.mockResolvedValue([invitation(12), invitation(13), invitation(14, { groupAvailable: false })]);
    expect(await getHomeGroupInvite("user")).toMatchObject({ title: "2 group invitations" });
    mocks.invitations.mockResolvedValue([invitation(14, { groupAvailable: false })]);
    expect(await getHomeGroupInvite("user")).toBeNull();
  });

  test("a group link still to confirm comes first", async () => {
    mocks.invitations.mockResolvedValue([invitation(12)]);
    expect(await getHomeGroupInvite("user")).toMatchObject({ title: "Finish joining Yaba group" });
  });

  test("a failed read never breaks Home", async () => {
    mocks.code = undefined;
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.invitations.mockRejectedValue(new Error("down"));
    expect(await getHomeGroupInvite("user")).toBeNull();
  });
});
