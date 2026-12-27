import Link from "next/link";
import { ChevronRightIcon, UsersIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { PendingGroupInvite } from "@/lib/sogp/pending-group-invite";

/**
 * A group waiting on someone's answer (user, 27 December 2026), as one of the Homes' rows: "Finish
 * joining" after a group's link, or on You Home an invitation a leader sent. Joining always needs
 * their own confirmation, so this only leads to the page that asks for it.
 */
export function FinishJoiningRow({ invite, className }: { invite: PendingGroupInvite; className?: string }) {
  return <div className={`${rows.row} ${className ?? ""}`}>
    <Link href={invite.href} prefetch={false} className={rows.main} style={{ color: "inherit", textDecoration: "none" }}>
      <span className={rows.tile} style={{ background: "#efeaff", color: "#6b4fd8" }} aria-hidden="true"><UsersIcon strokeWidth={2} /></span>
      <span className={rows.words}><b>{invite.title}</b><span>{invite.detail}</span></span>
      <span className={rows.control} data-kind="go" aria-hidden="true"><i><ChevronRightIcon strokeWidth={2.4} /></i></span>
    </Link>
  </div>;
}
