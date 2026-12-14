import { RotateCcw, ShieldCheck, XCircle } from "lucide-react";

import { StatusBadge } from "@/components/ppc/status-badge";
import { getAppRoleLabel } from "@/lib/app-role";

import {
  formatDate,
  inviteStatusVariant,
  type StaffInvite,
  type StaffUser,
} from "./staff-management-model";
import { RowTitle, StaffList, StaffSection } from "./staff-management-parts";

const LIST_SECTION = "rounded-sm border border-zinc-200 bg-white p-4";

function StaffRow({
  user,
  isPending,
  onRemoveRole,
}: {
  user: StaffUser;
  isPending: boolean;
  onRemoveRole: (userId: string) => void;
}) {
  return (
    <div className="grid gap-2 border-b border-zinc-100 px-3 py-2 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_120px_110px_auto]">
      <RowTitle title={user.name} detail={user.email} />
      <div>
        <StatusBadge status={getAppRoleLabel(user.role)} />
      </div>
      <p className="text-[11px] text-zinc-400">{formatDate(user.createdAt)}</p>
      <div className="flex items-center justify-end">
        {user.role === "pastor" ? (
          <button
            type="button"
            onClick={() => onRemoveRole(user.id)}
            disabled={isPending}
            title="Remove pastor access"
            className="inline-flex h-7 items-center gap-1 rounded-sm border border-zinc-200 px-2 text-[11px] font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
          >
            <XCircle className="size-3.5" />
            Remove pastor access
          </button>
        ) : null}
      </div>
    </div>
  );
}

function InviteRow({
  invite,
  isPending,
  onRevoke,
}: {
  invite: StaffInvite;
  isPending: boolean;
  onRevoke: (inviteId: number) => void;
}) {
  return (
    <div className="grid gap-2 border-b border-zinc-100 px-3 py-2 last:border-b-0 md:grid-cols-[minmax(0,1fr)_100px_100px_120px]">
      <RowTitle title={invite.email} detail={`Invited by ${invite.invitedByName ?? "staff"}`} />
      <StatusBadge status={getAppRoleLabel(invite.role)} />
      <StatusBadge status={invite.status} variant={inviteStatusVariant(invite.status)} />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-zinc-400">{formatDate(invite.expiresAt)}</p>
        {invite.status === "pending" ? (
          <button
            type="button"
            onClick={() => onRevoke(invite.id)}
            disabled={isPending}
            title="Revoke invite"
            className="inline-flex size-7 items-center justify-center rounded-sm border border-zinc-200 text-zinc-500 hover:bg-zinc-50 disabled:opacity-50"
          >
            <XCircle className="size-3.5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CurrentStaffSection({
  staffUsers,
  isPending,
  onRemoveRole,
}: {
  staffUsers: StaffUser[];
  isPending: boolean;
  onRemoveRole: (userId: string) => void;
}) {
  return (
    <StaffSection icon={ShieldCheck} title="Current staff" className={LIST_SECTION}>
      <StaffList items={staffUsers} empty="No staff accounts yet.">
        {(user) => (
          <StaffRow key={user.id} user={user} isPending={isPending} onRemoveRole={onRemoveRole} />
        )}
      </StaffList>
    </StaffSection>
  );
}

export function InvitesSection({
  invites,
  isPending,
  onRevoke,
}: {
  invites: StaffInvite[];
  isPending: boolean;
  onRevoke: (inviteId: number) => void;
}) {
  return (
    <StaffSection icon={RotateCcw} title="Invites" className={LIST_SECTION}>
      <StaffList items={invites} empty="No invites yet.">
        {(invite) => (
          <InviteRow key={invite.id} invite={invite} isPending={isPending} onRevoke={onRevoke} />
        )}
      </StaffList>
    </StaffSection>
  );
}
