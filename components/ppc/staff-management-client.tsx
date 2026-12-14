"use client";

import type { StaffManagementClientProps } from "@/components/ppc/staff-management/staff-management-model";
import { GrantAccessForm, InviteStaffForm } from "@/components/ppc/staff-management/staff-forms";
import { CurrentStaffSection, InvitesSection } from "@/components/ppc/staff-management/staff-lists";
import { useStaffManagement } from "@/components/ppc/staff-management/use-staff-management";

/** PPC staff management: invite staff, grant access to an existing account, and the staff and invite lists. */
export function StaffManagementClient({ staffUsers, invites }: StaffManagementClientProps) {
  const { isPending, invite, grant, revokeInvite, removeRole } = useStaffManagement();

  return (
    <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
      <div className="grid gap-4">
        <InviteStaffForm form={invite} isPending={isPending} />
        <GrantAccessForm form={grant} isPending={isPending} />
      </div>

      <div className="grid gap-4">
        <CurrentStaffSection staffUsers={staffUsers} isPending={isPending} onRemoveRole={removeRole} />
        <InvitesSection invites={invites} isPending={isPending} onRevoke={revokeInvite} />
      </div>
    </div>
  );
}
