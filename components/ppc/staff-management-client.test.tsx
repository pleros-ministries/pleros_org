// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({
  createStaffInviteAction: vi.fn(),
  grantExistingUserStaffRole: vi.fn(),
  removeStaffRole: vi.fn(),
  revokeStaffInviteAction: vi.fn(),
  searchStaffCandidatesAction: vi.fn(),
}));
vi.mock("@/app/ppc/_actions/staff-invite-actions", () => ({
  createStaffInviteAction: (input: unknown) => actions.createStaffInviteAction(input),
  grantExistingUserStaffRole: (input: unknown) => actions.grantExistingUserStaffRole(input),
  removeStaffRole: (input: unknown) => actions.removeStaffRole(input),
  revokeStaffInviteAction: (id: number) => actions.revokeStaffInviteAction(id),
  searchStaffCandidatesAction: (query: string) => actions.searchStaffCandidatesAction(query),
}));

import { StaffManagementClient } from "@/components/ppc/staff-management-client";
import { ADMIN_QUERY_KEYS } from "@/lib/admin-query";

type Props = ComponentProps<typeof StaffManagementClient>;

const STAFF: Props["staffUsers"] = [
  {
    id: "u-1",
    name: "Ada Obi",
    email: "ada@example.com",
    role: "admin",
    createdAt: "2026-10-01T12:00:00.000Z",
  },
  {
    id: "u-2",
    name: "Bola Ade",
    email: "bola@example.com",
    role: "pastor",
    createdAt: "2026-11-15T12:00:00.000Z",
  },
];

const INVITES: Props["invites"] = [
  {
    id: 11,
    email: "pending@example.com",
    role: "instructor",
    invitedByName: "Ada Obi",
    status: "pending",
    expiresAt: "2026-12-20T12:00:00.000Z",
    createdAt: "2026-12-13T12:00:00.000Z",
  },
  {
    id: 12,
    email: "accepted@example.com",
    role: "admin",
    invitedByName: null,
    status: "accepted",
    expiresAt: "2026-12-01T12:00:00.000Z",
    createdAt: "2026-11-24T12:00:00.000Z",
  },
  {
    id: 13,
    email: "revoked@example.com",
    role: "admin",
    invitedByName: "Ada Obi",
    status: "revoked",
    expiresAt: "2026-11-01T12:00:00.000Z",
    createdAt: "2026-10-25T12:00:00.000Z",
  },
];

const CANDIDATES = [
  { id: "c-1", name: "Chidi Eze", email: "chidi@example.com", role: "student", emailVerified: true },
  { id: "c-2", name: "Dayo Fola", email: "dayo@example.com", role: "student", emailVerified: false },
];

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup(props: Partial<Props> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const view = render(
    <QueryClientProvider client={queryClient}>
      <StaffManagementClient staffUsers={STAFF} invites={INVITES} {...props} />
    </QueryClientProvider>,
  );
  return { ...view, invalidate, user: userEvent.setup() };
}

const inviteForm = () =>
  screen.getByRole("heading", { name: "Invite staff" }).closest("section") as HTMLElement;
const grantForm = () =>
  screen
    .getByRole("heading", { name: "Grant access to an existing account" })
    .closest("section") as HTMLElement;
const staffSection = () =>
  screen.getByRole("heading", { name: "Current staff" }).closest("section") as HTMLElement;
const inviteSection = () =>
  screen.getByRole("heading", { name: "Invites" }).closest("section") as HTMLElement;
const emailInput = () => within(inviteForm()).getByPlaceholderText("admin@example.com");
const inviteRole = () => within(inviteForm()).getByRole("combobox");
const grantRole = () => within(grantForm()).getByRole("combobox");
const sendInvite = () => within(inviteForm()).getByRole("button", { name: /Send invite|Creating/ });
const grantAccess = () => within(grantForm()).getByRole("button", { name: /Grant access|Granting/ });
const searchBox = () => within(grantForm()).getByPlaceholderText("Search by name or email…");

// Candidate buttons sit inside the search <label>, so their accessible names run together; find a
// candidate by its name text instead.
async function pick(name: string) {
  const span = await screen.findByText(name, { selector: "button > span" });
  await userEvent.setup().click(span.closest("button")!);
}

beforeEach(() => {
  for (const fn of Object.values(actions)) fn.mockReset();
  actions.searchStaffCandidatesAction.mockResolvedValue(CANDIDATES);
});

describe("markup", () => {
  test("with staff and invites", () => {
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("empty lists", () => {
    const { container } = setup({ staffUsers: [], invites: [] });
    expect(screen.getByText("No staff accounts yet.")).toBeInTheDocument();
    expect(screen.getByText("No invites yet.")).toBeInTheDocument();
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("a candidate chosen and feedback showing", async () => {
    actions.createStaffInviteAction.mockResolvedValue({
      email: "new@example.com",
      emailSent: false,
      inviteUrl: "https://example.com/invite/abc",
    });
    const { container, user } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.click(sendInvite());
    await screen.findByText("https://example.com/invite/abc");
    await user.type(searchBox(), "chi");
    await pick("Chidi Eze");
    expect(container.innerHTML).toMatchSnapshot();
  });
});

describe("lists", () => {
  test("staff rows show name, email, role label, date and remove only for pastors", () => {
    setup();
    const rows = within(staffSection());
    expect(rows.getByText("Ada Obi")).toBeInTheDocument();
    expect(rows.getByText("ada@example.com")).toBeInTheDocument();
    expect(rows.getByText("Oct 1, 2026")).toBeInTheDocument();
    expect(rows.getByText("Nov 15, 2026")).toBeInTheDocument();
    expect(rows.getAllByRole("button", { name: "Remove pastor access" })).toHaveLength(1);
  });

  test("invites show inviter, status and revoke only when pending", () => {
    setup();
    const list = within(inviteSection());
    expect(list.getAllByText("Invited by Ada Obi")).toHaveLength(2);
    expect(list.getByText("Invited by staff")).toBeInTheDocument();
    expect(list.getByText("pending")).toBeInTheDocument();
    expect(list.getByText("accepted")).toBeInTheDocument();
    expect(list.getByText("Dec 20, 2026")).toBeInTheDocument();
    expect(list.getAllByTitle("Revoke invite")).toHaveLength(1);
  });
});

describe("inviting staff", () => {
  test("sends an invite, refreshes the staff list and resets the form", async () => {
    actions.createStaffInviteAction.mockResolvedValue({ email: "new@example.com", emailSent: true });
    const { user, invalidate } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.selectOptions(inviteRole(), "instructor");
    await user.click(sendInvite());
    expect(await screen.findByText("Invite sent to new@example.com.")).toBeInTheDocument();
    expect(actions.createStaffInviteAction).toHaveBeenCalledWith({
      email: "new@example.com",
      role: "instructor",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ADMIN_QUERY_KEYS.staff });
    expect(emailInput()).toHaveValue("");
    expect(inviteRole()).toHaveValue("admin");
  });

  test("shows the setup link when email isn't configured", async () => {
    actions.createStaffInviteAction.mockResolvedValue({
      email: "new@example.com",
      emailSent: false,
      inviteUrl: "https://example.com/invite/abc",
    });
    const { user } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.click(sendInvite());
    expect(
      await screen.findByText(
        "Invite created for new@example.com. Email delivery is not configured, so use the setup link below.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("https://example.com/invite/abc")).toBeInTheDocument();
  });

  test("shows the action's error and keeps the email", async () => {
    actions.createStaffInviteAction.mockResolvedValue({ error: "Already invited." });
    const { user, invalidate } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.click(sendInvite());
    const message = await screen.findByText("Already invited.");
    expect(message.parentElement).toHaveClass("bg-red-50");
    expect(emailInput()).toHaveValue("new@example.com");
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("falls back to a generic error with no email back", async () => {
    actions.createStaffInviteAction.mockResolvedValue({});
    const { user } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.click(sendInvite());
    expect(await screen.findByText("Invite could not be created.")).toBeInTheDocument();
  });

  test("shows a thrown error", async () => {
    actions.createStaffInviteAction.mockRejectedValue(new Error("Network down"));
    const { user } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.click(sendInvite());
    expect(await screen.findByText("Network down")).toBeInTheDocument();
  });

  test("disables every action while saving", async () => {
    const pending = deferred<{ email: string; emailSent: boolean }>();
    actions.createStaffInviteAction.mockReturnValue(pending.promise);
    const { user } = setup();
    await user.type(emailInput(), "new@example.com");
    await user.click(sendInvite());
    expect(await within(inviteForm()).findByRole("button", { name: "Creating..." })).toBeDisabled();
    expect(within(grantForm()).getByRole("button", { name: "Granting..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove pastor access" })).toBeDisabled();
    expect(screen.getByTitle("Revoke invite")).toBeDisabled();
    pending.resolve({ email: "new@example.com", emailSent: true });
    expect(await screen.findByText("Invite sent to new@example.com.")).toBeInTheDocument();
    // The button can re-enable a moment after the message on a slow runner.
    await vi.waitFor(() => expect(sendInvite()).toBeEnabled());
  });
});

describe("revoking and removing", () => {
  test("revokes a pending invite", async () => {
    actions.revokeStaffInviteAction.mockResolvedValue(undefined);
    const { user, invalidate } = setup();
    await user.click(screen.getByTitle("Revoke invite"));
    expect(await screen.findByText("Invite revoked.")).toBeInTheDocument();
    expect(actions.revokeStaffInviteAction).toHaveBeenCalledWith(11);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ADMIN_QUERY_KEYS.staff });
  });

  test("shows a revoke failure", async () => {
    actions.revokeStaffInviteAction.mockRejectedValue("nope");
    const { user } = setup();
    await user.click(screen.getByTitle("Revoke invite"));
    expect(await screen.findByText("Invite could not be revoked.")).toBeInTheDocument();
  });

  test("removes pastor access", async () => {
    actions.removeStaffRole.mockResolvedValue(undefined);
    const { user, invalidate } = setup();
    await user.click(screen.getByRole("button", { name: "Remove pastor access" }));
    expect(await screen.findByText("Pastor access removed.")).toBeInTheDocument();
    expect(actions.removeStaffRole).toHaveBeenCalledWith({ userId: "u-2" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ADMIN_QUERY_KEYS.staff });
  });

  test("shows a remove failure", async () => {
    actions.removeStaffRole.mockRejectedValue(new Error("Not allowed"));
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Remove pastor access" }));
    expect(await screen.findByText("Not allowed")).toBeInTheDocument();
  });

  test("falls back to a generic remove error", async () => {
    actions.removeStaffRole.mockRejectedValue("nope");
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Remove pastor access" }));
    expect(await screen.findByText("Could not remove access.")).toBeInTheDocument();
  });
});

describe("granting access to an existing account", () => {
  test("asks for a selection first", async () => {
    const { user } = setup();
    await user.click(grantAccess());
    expect(screen.getByText("Search and select an account first.")).toBeInTheDocument();
    expect(actions.grantExistingUserStaffRole).not.toHaveBeenCalled();
  });

  test("searches after a pause and lists candidates", async () => {
    const pending = deferred<typeof CANDIDATES>();
    actions.searchStaffCandidatesAction.mockReturnValue(pending.promise);
    const { user } = setup();
    await user.type(searchBox(), "chi");
    expect(screen.getByText("Searching…")).toBeInTheDocument();
    await vi.waitFor(() => expect(actions.searchStaffCandidatesAction).toHaveBeenCalledWith("chi"));
    expect(actions.searchStaffCandidatesAction).toHaveBeenCalledTimes(1);
    pending.resolve(CANDIDATES);
    expect(await screen.findByRole("button", { name: /Chidi Eze/ })).toBeInTheDocument();
    expect(screen.getByText("chidi@example.com · currently Student")).toBeInTheDocument();
  });

  test("says when nothing matches, also when the search fails", async () => {
    actions.searchStaffCandidatesAction.mockResolvedValue([]);
    const { user } = setup();
    await user.type(searchBox(), "zzz");
    expect(
      await screen.findByText("No matching accounts. Make sure they've already signed up."),
    ).toBeInTheDocument();
    actions.searchStaffCandidatesAction.mockRejectedValue(new Error("boom"));
    await user.type(searchBox(), "z");
    await vi.waitFor(() => expect(actions.searchStaffCandidatesAction).toHaveBeenCalledTimes(2));
    expect(
      await screen.findByText("No matching accounts. Make sure they've already signed up."),
    ).toBeInTheDocument();
  });

  test("a blank query shows no dropdown and doesn't search", async () => {
    const { user } = setup();
    await user.type(searchBox(), "   ");
    expect(screen.queryByText("Searching…")).not.toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(actions.searchStaffCandidatesAction).not.toHaveBeenCalled();
  });

  test("choosing and changing a candidate", async () => {
    const { user } = setup();
    await user.type(searchBox(), "chi");
    await pick("Chidi Eze");
    expect(screen.queryByPlaceholderText("Search by name or email…")).not.toBeInTheDocument();
    expect(within(grantForm()).getByText("Chidi Eze")).toBeInTheDocument();
    await user.click(screen.getByText("Change"));
    expect(searchBox()).toHaveValue("");
  });

  test("grants access to a verified account and clears the choice", async () => {
    actions.grantExistingUserStaffRole.mockResolvedValue({ emailVerified: true });
    const { user, invalidate } = setup();
    await user.type(searchBox(), "chi");
    await pick("Chidi Eze");
    await user.selectOptions(grantRole(), "instructor");
    await user.click(grantAccess());
    expect(
      await screen.findByText("Access granted. They can log in now — an email was sent."),
    ).toBeInTheDocument();
    expect(actions.grantExistingUserStaffRole).toHaveBeenCalledWith({
      userId: "c-1",
      role: "instructor",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ADMIN_QUERY_KEYS.staff });
    expect(searchBox()).toHaveValue("");
    expect(grantRole()).toHaveValue("instructor");
  });

  test("warns when the account isn't verified", async () => {
    actions.grantExistingUserStaffRole.mockResolvedValue({ emailVerified: false });
    const { user } = setup();
    await user.type(searchBox(), "day");
    await pick("Dayo Fola");
    await user.click(grantAccess());
    expect(
      await screen.findByText(
        "Access granted, but this account hasn't verified its email yet — it won't take effect until they do.",
      ),
    ).toBeInTheDocument();
  });

  test("shows the action's error and keeps the choice", async () => {
    actions.grantExistingUserStaffRole.mockResolvedValue({ error: "Already staff." });
    const { user, invalidate } = setup();
    await user.type(searchBox(), "chi");
    await pick("Chidi Eze");
    await user.click(grantAccess());
    expect(await screen.findByText("Already staff.")).toBeInTheDocument();
    expect(within(grantForm()).getByText("Chidi Eze")).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("shows a thrown error or a generic one", async () => {
    actions.grantExistingUserStaffRole.mockRejectedValueOnce(new Error("Offline"));
    actions.grantExistingUserStaffRole.mockRejectedValueOnce("nope");
    const { user } = setup();
    await user.type(searchBox(), "chi");
    await pick("Chidi Eze");
    await user.click(grantAccess());
    expect(await screen.findByText("Offline")).toBeInTheDocument();
    await vi.waitFor(() => expect(grantAccess()).toBeEnabled());
    await user.click(grantAccess());
    expect(await screen.findByText("Could not grant access.")).toBeInTheDocument();
  });

  test("invite and grant feedback are separate", async () => {
    actions.revokeStaffInviteAction.mockResolvedValue(undefined);
    const { user } = setup();
    await user.click(grantAccess());
    await user.click(screen.getByTitle("Revoke invite"));
    expect(await screen.findByText("Invite revoked.")).toBeInTheDocument();
    expect(screen.getByText("Search and select an account first.")).toBeInTheDocument();
    expect(within(inviteForm()).getByText("Invite revoked.")).toBeInTheDocument();
  });
});

describe("account search accessibility", () => {
  test("the search box is named by its caption alone, not by the results under it", async () => {
    setup();
    expect(screen.getByRole("textbox", { name: "Name or email" })).toBeInTheDocument();
  });
});
