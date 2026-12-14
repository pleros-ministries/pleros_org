import { MailPlus, UserPlus } from "lucide-react";

import { CandidateField } from "./candidate-picker";
import {
  FeedbackMessage,
  FieldCaption,
  RoleField,
  StaffSection,
  SubmitButton,
} from "./staff-management-parts";
import type { GrantForm, InviteForm } from "./use-staff-management";

const FORM_SECTION = "max-w-md rounded-sm border border-zinc-200 bg-white p-4";

export function InviteStaffForm({ form, isPending }: { form: InviteForm; isPending: boolean }) {
  return (
    <StaffSection icon={MailPlus} title="Invite staff" className={FORM_SECTION}>
      <form onSubmit={form.submit} className="mt-4 grid gap-3">
        <label className="grid gap-1">
          <FieldCaption>Email</FieldCaption>
          <input
            type="email"
            required
            value={form.email}
            onChange={(event) => form.setEmail(event.target.value)}
            placeholder="admin@example.com"
            className="h-8 rounded-sm border border-zinc-300 px-2.5 text-xs outline-none focus:border-zinc-700"
          />
        </label>

        <RoleField value={form.role} onChange={form.setRole} />

        <FeedbackMessage feedback={form.feedback} />

        <SubmitButton icon={MailPlus} disabled={isPending}>
          {isPending ? "Creating..." : "Send invite"}
        </SubmitButton>
      </form>
    </StaffSection>
  );
}

export function GrantAccessForm({ form, isPending }: { form: GrantForm; isPending: boolean }) {
  return (
    <StaffSection icon={UserPlus} title="Grant access to an existing account" className={FORM_SECTION}>
      <p className="mt-1 text-[11px] text-zinc-500">
        For someone who already has an account (e.g. registered for SOGP) —
        skips the invite email and sets their role directly.
      </p>

      <form onSubmit={form.submit} className="mt-4 grid gap-3">
        <CandidateField search={form.search} />

        <RoleField value={form.role} onChange={form.setRole} />

        <FeedbackMessage feedback={form.feedback} />

        <SubmitButton icon={UserPlus} disabled={isPending}>
          {isPending ? "Granting..." : "Grant access"}
        </SubmitButton>
      </form>
    </StaffSection>
  );
}
