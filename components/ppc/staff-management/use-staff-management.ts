"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  createStaffInviteAction,
  grantExistingUserStaffRole,
  removeStaffRole,
  revokeStaffInviteAction,
} from "@/app/ppc/_actions/staff-invite-actions";
import { ADMIN_QUERY_KEYS } from "@/lib/admin-query";

import {
  accessGrantedMessage,
  errorMessage,
  inviteSentFeedback,
  type Feedback,
  type StaffRole,
} from "./staff-management-model";
import { useCandidateSearch } from "./use-candidate-search";

/** The invite form's fields and its submit. */
function useInviteForm(
  run: (task: () => Promise<void>) => void,
  refresh: () => Promise<void>,
  setFeedback: (feedback: Feedback | null) => void,
) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("admin");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    run(async () => {
      try {
        const invite = await createStaffInviteAction({ email, role });
        if (invite.error || !invite.email) {
          setFeedback({ tone: "error", message: invite.error ?? "Invite could not be created." });
          return;
        }
        await refresh();
        setEmail("");
        setRole("admin");
        setFeedback(inviteSentFeedback({ ...invite, email: invite.email }));
      } catch (error) {
        setFeedback({ tone: "error", message: errorMessage(error, "Invite could not be created.") });
      }
    });
  };

  return { email, setEmail, role, setRole, submit };
}

/** The grant-access form: the account search, the role and its submit, with its own feedback. */
function useGrantForm(run: (task: () => Promise<void>) => void, refresh: () => Promise<void>) {
  const search = useCandidateSearch();
  const [role, setRole] = useState<StaffRole>("admin");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    const selected = search.selected;
    if (!selected) {
      setFeedback({ tone: "error", message: "Search and select an account first." });
      return;
    }

    run(async () => {
      try {
        const result = await grantExistingUserStaffRole({ userId: selected.id, role });
        if (result.error) {
          setFeedback({ tone: "error", message: result.error });
          return;
        }
        await refresh();
        search.clear();
        setFeedback({ tone: "default", message: accessGrantedMessage(result.emailVerified) });
      } catch (error) {
        setFeedback({ tone: "error", message: errorMessage(error, "Could not grant access.") });
      }
    });
  };

  return { search, role, setRole, feedback, submit };
}

/** Everything the staff screen does. One transition covers every save, so all actions wait together. */
export function useStaffManagement() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (task: () => Promise<void>) => startTransition(task);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.staff });
  const inviteForm = useInviteForm(run, refresh, setFeedback);
  const grant = useGrantForm(run, refresh);

  /** Runs a list action, then says it worked or why it didn't in the invite form's feedback. */
  const runListAction = (action: () => Promise<unknown>, success: string, failure: string) => {
    setFeedback(null);

    run(async () => {
      try {
        await action();
        await refresh();
        setFeedback({ tone: "default", message: success });
      } catch (error) {
        setFeedback({ tone: "error", message: errorMessage(error, failure) });
      }
    });
  };

  const revokeInvite = (inviteId: number) =>
    runListAction(() => revokeStaffInviteAction(inviteId), "Invite revoked.", "Invite could not be revoked.");

  const removeRole = (userId: string) =>
    runListAction(() => removeStaffRole({ userId }), "Pastor access removed.", "Could not remove access.");

  return {
    isPending,
    invite: { ...inviteForm, feedback },
    grant,
    revokeInvite,
    removeRole,
  };
}

export type InviteForm = ReturnType<typeof useStaffManagement>["invite"];
export type GrantForm = ReturnType<typeof useStaffManagement>["grant"];
