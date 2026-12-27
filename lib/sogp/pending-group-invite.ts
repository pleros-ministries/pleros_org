import { cookies } from "next/headers";

import { getSogpEnrollmentByUserId } from "@/lib/db/queries/sogp";
import { evaluateJoinForViewer, getDiscipleshipInvite } from "@/lib/db/queries/sogp-discipleship";
import { listOwnPendingInvitations } from "@/lib/db/queries/sogp-group-invitations";
import { DISCIPLESHIP_INVITE_COOKIE, buildDiscipleshipInvitePath, isValidInviteCode } from "@/lib/sogp/discipleship";

/** One Home row: a group link still to confirm, or an invitation still to answer. */
export type PendingGroupInvite = { href: string; title: string; detail: string };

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
    return decision.ok ? { href: buildDiscipleshipInvitePath(code), title: `Finish joining ${invite.groupName}`, detail: `${invite.leaderFirstName} invited you. Confirm to join` } : null;
  } catch (error) {
    console.error("Pending group invite read failed:", error);
    return null;
  }
}

/**
 * You Home's row: the group link they came through first, else the invitations a leader sent them
 * (user, 27 December 2026: they showed only on Community Home, so people missed them).
 */
export async function getHomeGroupInvite(userId: string): Promise<PendingGroupInvite | null> {
  const [link, invitations] = await Promise.all([
    getPendingGroupInvite(userId),
    listOwnPendingInvitations(userId).catch((error) => {
      console.error("Waiting group invitations read failed:", error);
      return [];
    }),
  ]);
  if (link) return link;
  const waiting = invitations.filter(invitation => invitation.groupAvailable);
  const [first] = waiting;
  if (!first) return null;
  return {
    href: `/dashboard/sogp/invitations/${first.id}`,
    title: waiting.length === 1 ? `You’re invited to ${first.groupName}` : `${waiting.length} group invitations`,
    detail: waiting.length === 1 ? `${first.leaderName} invited you. Accept or decline` : "Open to accept or decline",
  };
}
