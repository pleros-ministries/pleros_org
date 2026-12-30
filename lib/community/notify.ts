import { eq, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";

type Kind =
  | "official_post"
  | "post_comment"
  | "comment_reply"
  | "made_leader"
  | "flag_resolved"
  | "leader_nudge"
  | "discipleship_joined"
  | "discipleship_prompt"
  | "discipleship_response"
  | "discipleship_reply"
  | "discipleship_nudge"
  | "discipleship_alert"
  | "discipleship_digest"
  | "discipleship_prayer_request"
  | "discipleship_prayed"
  | "discipleship_prayer_answered"
  | "discipleship_post"
  | "discipleship_question"
  | "discipleship_question_reply"
  | "group_join_request"
  | "group_join_approved"
  | "pleros_reply"
  | "enrollee_handed_over"
  | "follow_up_changed"
  | "unit_workers_added"
  | "group_invitation"
  | "daily_report_seen";

/**
 * Writes an in-app notification (the bell) for each recipient. De-duplicates
 * recipients and never notifies the actor. The web app sends no push: that waits
 * for the mobile app (user, 14 December 2026).
 */
export async function notify(input: {
  userIds: string[];
  kind: Kind;
  payload: Record<string, unknown>;
  exclude?: string;
}) {
  const recipients = [...new Set(input.userIds)].filter(
    (id) => id && id !== input.exclude,
  );
  if (recipients.length === 0) return;

  await db.insert(schema.communityNotifications).values(
    recipients.map((userId) => ({
      userId,
      kind: input.kind,
      payload: input.payload,
    })),
  );

}

/** Fan a new global post out to every enrolled learner. */
export async function notifyGlobalPost(input: {
  postId: number;
  title: string | null;
  authorId: string;
}) {
  const rows = await db
    .selectDistinct({ userId: schema.sogpEnrollments.userId })
    .from(schema.sogpEnrollments);
  await notify({
    userIds: rows.map((r) => r.userId),
    kind: "official_post",
    payload: { postId: input.postId, title: input.title },
    exclude: input.authorId,
  });
}

/** Notify a post's author that someone commented on it. */
export async function notifyPostComment(input: {
  postId: number;
  postTitle: string | null;
  postAuthorId: string;
  actorId: string;
}) {
  if (!input.postAuthorId || input.postAuthorId === input.actorId) return;
  await notify({
    userIds: [input.postAuthorId],
    kind: "post_comment",
    payload: { postId: input.postId, title: input.postTitle },
    exclude: input.actorId,
  });
}

/** Notify the author of a comment that someone replied to it. */
export async function notifyCommentReply(input: {
  postId: number;
  postTitle: string | null;
  parentAuthorId: string | null;
  actorId: string;
}) {
  if (!input.parentAuthorId || input.parentAuthorId === input.actorId) return;
  await notify({
    userIds: [input.parentAuthorId],
    kind: "comment_reply",
    payload: { postId: input.postId, title: input.postTitle },
    exclude: input.actorId,
  });
}

export async function notifyMadeLeader(input: {
  enrollmentId: number;
  unitName: string;
}) {
  const [enrolment] = await db
    .select({ userId: schema.sogpEnrollments.userId })
    .from(schema.sogpEnrollments)
    .where(eq(schema.sogpEnrollments.id, input.enrollmentId))
    .limit(1);
  if (!enrolment) return;
  await notify({
    userIds: [enrolment.userId],
    kind: "made_leader",
    payload: { unitName: input.unitName },
  });
}

/** A church unit leader appointment (user request, 19 October): the unit and branch names only. */
export async function notifyChurchUnitLeader(input: { userId: string; unitId: number }) {
  const [unit] = await db
    .select({ name: schema.churchUnits.name, branchName: schema.churchBranches.name })
    .from(schema.churchUnits)
    .innerJoin(schema.churchBranches, eq(schema.churchBranches.id, schema.churchUnits.branchId))
    .where(eq(schema.churchUnits.id, input.unitId))
    .limit(1);
  if (!unit) return;
  await notify({
    userIds: [input.userId],
    kind: "made_leader",
    payload: { unitName: unit.name, branchName: unit.branchName, church: true },
  });
}

/**
 * A group invitation (user request, 20 October: invitations had no notification).
 * The leader's first name and the group's name, which the invitation page shows
 * the recipient anyway.
 */
export async function notifyGroupInvitation(input: { invitationId: number }) {
  const [row] = await db
    .select({
      recipientUserId: schema.discipleshipGroupInvitations.recipientUserId,
      groupName: schema.discipleshipGroups.name,
      leaderName: schema.users.name,
    })
    .from(schema.discipleshipGroupInvitations)
    .innerJoin(schema.discipleshipGroups, eq(schema.discipleshipGroups.id, schema.discipleshipGroupInvitations.groupId))
    .innerJoin(schema.users, eq(schema.users.id, schema.discipleshipGroups.leaderUserId))
    .where(eq(schema.discipleshipGroupInvitations.id, input.invitationId))
    .limit(1);
  if (!row?.recipientUserId) return;
  const leader = row.leaderName?.trim().split(/\s+/)[0] || "A leader";
  await notify({
    userIds: [row.recipientUserId],
    kind: "group_invitation",
    payload: { invitationId: input.invitationId, name: leader, groupName: row.groupName },
  });
}

export async function notifyFlagResolved(input: {
  reporterId: string;
  outcome: "actioned" | "dismissed";
}) {
  await notify({
    userIds: [input.reporterId],
    kind: "flag_resolved",
    payload: { outcome: input.outcome },
  });
}

export async function notifyLeaderNudge(input: {
  enrollmentIds: number[];
  unitName: string;
  message: string;
}) {
  if (input.enrollmentIds.length === 0) return;
  const rows = await db
    .select({
      userId: schema.sogpEnrollments.userId,
      id: schema.sogpEnrollments.id,
    })
    .from(schema.sogpEnrollments)
    .where(inArray(schema.sogpEnrollments.id, input.enrollmentIds));
  await notify({
    userIds: rows.map((r) => r.userId),
    kind: "leader_nudge",
    payload: { unitName: input.unitName, message: input.message },
  });
}

/**
 * Discipleship notifications. Payloads carry first names and preset copy only —
 * never answer or prayer text — because notification rows outlive a disciple
 * leaving the group.
 */
export async function notifyDiscipleship(input: {
  kind: Extract<Kind, `discipleship_${string}`>;
  recipientUserIds: string[];
  /** Null for system notifications (cron alerts and digests). */
  actorUserId: string | null;
  actorFirstName: string;
  /** Extra non-sensitive payload, e.g. a preset nudge's text. */
  payload?: Record<string, unknown>;
}) {
  await notify({
    userIds: input.recipientUserIds,
    kind: input.kind,
    payload: { name: input.actorFirstName, ...input.payload },
    exclude: input.actorUserId ?? undefined,
  });
}

/**
 * Tells a discipleship group that a member posted in its discussion space.
 * Names the author only: the post's title and text never leave the group.
 */
export async function notifyDiscipleshipPost(input: {
  postId: number;
  recipientUserIds: string[];
  actorUserId: string;
  actorFirstName: string;
}) {
  await notify({
    userIds: input.recipientUserIds,
    kind: "discipleship_post",
    payload: { name: input.actorFirstName, postId: input.postId },
    exclude: input.actorUserId,
  });
}

/** Tells a private group's owner and moderators that someone asked to join. */
export async function notifyGroupJoinRequest(input: {
  groupId: number;
  groupName: string;
  managerUserIds: string[];
  requesterUserId: string;
  requesterFirstName: string;
}) {
  await notify({
    userIds: input.managerUserIds,
    kind: "group_join_request",
    payload: {
      name: input.requesterFirstName,
      groupId: input.groupId,
      groupName: input.groupName,
    },
    exclude: input.requesterUserId,
  });
}

/** Tells a learner their request to join a private group was approved. */
export async function notifyGroupJoinApproved(input: {
  groupId: number;
  groupName: string;
  userId: string;
}) {
  await notify({
    userIds: [input.userId],
    kind: "group_join_approved",
    payload: { groupId: input.groupId, groupName: input.groupName },
  });
}

/**
 * Tells the asker that Pleros has replied to their private question. The
 * notification carries only the question id — never its text or the answer.
 */
export async function notifyPlerosReply(input: {
  userId: string;
  questionId: number;
}) {
  await notify({
    userIds: [input.userId],
    kind: "pleros_reply",
    payload: { questionId: input.questionId },
  });
}
