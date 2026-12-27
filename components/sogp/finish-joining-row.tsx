import Link from "next/link";
import { ChevronRightIcon, UsersIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { PendingGroupInvite } from "@/lib/sogp/pending-group-invite";

/**
 * "Finish joining" for someone a group's link brought in (user, 27 December 2026): one of the Homes'
 * rows, on every page they land on after enrolling. Joining still needs their confirmation on the
 * invite page, so this only leads there.
 */
export function FinishJoiningRow({ invite, className }: { invite: PendingGroupInvite; className?: string }) {
  return <div className={`${rows.row} ${className ?? ""}`}>
    <Link href={invite.href} prefetch={false} className={rows.main} style={{ color: "inherit", textDecoration: "none" }}>
      <span className={rows.tile} style={{ background: "#efeaff", color: "#6b4fd8" }} aria-hidden="true"><UsersIcon strokeWidth={2} /></span>
      <span className={rows.words}><b>Finish joining {invite.groupName}</b><span>{invite.leaderFirstName} invited you. Confirm to join</span></span>
      <span className={rows.control} data-kind="go" aria-hidden="true"><i><ChevronRightIcon strokeWidth={2.4} /></i></span>
    </Link>
  </div>;
}
