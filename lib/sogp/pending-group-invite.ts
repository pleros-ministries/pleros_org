import { cookies } from "next/headers";

import { getSogpEnrollmentByUserId } from "@/lib/db/queries/sogp";
import { evaluateJoinForViewer, getDiscipleshipInvite } from "@/lib/db/queries/sogp-discipleship";
import { DISCIPLESHIP_INVITE_COOKIE, buildDiscipleshipInvitePath, isValidInviteCode } from "@/lib/sogp/discipleship";

export type PendingGroupInvite = { href: string; leaderFirstName: string; groupName: string };

/**
 * The group whose link brought someone in, while they still have to confirm joining it.
 * Reads nothing more than a cookie for everyone else, and never fails the page it sits on.
 */
export async function getPendingGroupInvite(userId: string): Promise<PendingGroupInvite | null> {
  const code = (await cookies()).get(DISCIPLESHIP_INVITE_COOKIE)?.value;
  if (!isValidInviteCode(code)) return null;
  try {
    const [invite, enrollment] = await Promise.all([getDiscipleshipInvite(code), getSogpEnrollmentByUserId(userId)]);
    if (!invite || !enrollment) return null;
    const decision = await evaluateJoinForViewer(invite, enrollment.id);
    return decision.ok ? { href: buildDiscipleshipInvitePath(code), leaderFirstName: invite.leaderFirstName, groupName: invite.groupName } : null;
  } catch (error) {
    console.error("Pending group invite read failed:", error);
    return null;
  }
}
