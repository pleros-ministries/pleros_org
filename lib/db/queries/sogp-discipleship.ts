import { and, asc, count, desc, eq, gte, inArray, isNull, lte, max, ne, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { transactionDb } from "@/lib/db/transaction";
import { notifyDiscipleship } from "@/lib/community/notify";
import { firstNameOf } from "@/lib/community/visibility";
import { PRE_SOGP_PREPARATION_DAYS, resolvePreparationStartsAt } from "@/lib/sogp/calendar";
import { getPreparationTotalsByCohort } from "./sogp-preparation-length";
import { getSogpLevel, type SogpCurriculumLevel } from "@/lib/sogp/curriculum";
import {
  buildCurriculumPromptSuggestions,
  buildStatusAlertBody,
  buildWeeklyDigest,
  isDigestDay,
  shouldAlertStatusChange,
  buildDiscipleshipInviteUrl,
  buildWhatsAppUrl,
  defaultDiscipleshipGroupName,
  discipleshipGroupBlockMessage,
  evaluateCloseDiscipleshipGroup,
  evaluateCreateDiscipleshipGroup,
  evaluateDiscipleshipJoin,
  findDiscipleshipNudge,
  generateInviteCode,
  validateDiscipleshipGroupName,
  type DiscipleshipGroupStatus,
  type DiscipleshipJoinDecision,
  type DiscipleshipManualContactKind,
} from "@/lib/sogp/discipleship";
import { toLagosDateKey } from "@/lib/sogp/formation-progress";
import type { StudentStatus } from "@/lib/sogp/student-status";
import { resolvePublicSiteUrl } from "@/lib/welcome-campaign";
import { wouldCreateLoop } from "@/lib/oversight/tree";
import { loadOverseerChain, lockOversightTree } from "./oversight-tree";

import { getSogpDailyParticipation, getStudentStatusesForEnrollments } from "./sogp-daily";
import { getActiveSogpJourney } from "./sogp-journey";
import { ensureSogpReferralCode } from "./sogp-referrals";

const PROMPT_HISTORY_LIMIT = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
const ANSWERED_PRAYER_WINDOW_DAYS = 30;

function nudgeCheckpointKey(membershipId: number, dateKey: string) {
  return `discipleship-nudge:${membershipId}:${dateKey}`;
}

export class DiscipleshipError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscipleshipError";
  }
}

// ─── Groups and invites ─────────────────────────────────────────────────────

type Tx = Parameters<Parameters<typeof transactionDb.transaction>[0]>[0];

type GroupRow = typeof schema.discipleshipGroups.$inferSelect;
/** A group its leader still has: active, or paused by an admin. */
type OpenGroupRow = GroupRow & { status: "active" | "archived" };

const GROUP_UNAVAILABLE = "This discipleship group isn't available.";

/** A leader's groups that have not been closed. */
function openGroupsOf(leaderEnrollmentId: number) {
  return and(
    eq(schema.discipleshipGroups.leaderEnrollmentId, leaderEnrollmentId),
    ne(schema.discipleshipGroups.status, "closed"),
  );
}

/** The permanent default first, then the leader's other open groups oldest first. */
async function listLedGroups(leaderEnrollmentId: number): Promise<OpenGroupRow[]> {
  const rows = await db
    .select()
    .from(schema.discipleshipGroups)
    .where(openGroupsOf(leaderEnrollmentId))
    .orderBy(desc(schema.discipleshipGroups.isDefault), asc(schema.discipleshipGroups.createdAt), asc(schema.discipleshipGroups.id));
  return rows as OpenGroupRow[];
}

async function getLedGroup(
  leaderEnrollmentId: number,
  groupId: number,
): Promise<OpenGroupRow | null> {
  const [group] = await db
    .select()
    .from(schema.discipleshipGroups)
    .where(and(eq(schema.discipleshipGroups.id, groupId), openGroupsOf(leaderEnrollmentId)))
    .limit(1);
  return (group as OpenGroupRow | undefined) ?? null;
}

/** One of the leader's own groups, or a friendly error when it is paused or not theirs. */
export async function requireActiveLedGroup(leaderEnrollmentId: number, groupId: number) {
  const group = await getLedGroup(leaderEnrollmentId, groupId);
  if (!group || group.status !== "active") throw new DiscipleshipError(GROUP_UNAVAILABLE);
  return group;
}

/**
 * Serialises a leader's group creation and closing. Nothing in the schema caps
 * how many groups one enrolment leads, so the count is only safe while this
 * row is held. `NO KEY UPDATE` is enough for that and, unlike `FOR UPDATE`,
 * doesn't hold up unrelated rows being inserted against the same enrolment.
 */
async function lockLeader(tx: Tx, leaderEnrollmentId: number) {
  await tx
    .select({ id: schema.sogpEnrollments.id })
    .from(schema.sogpEnrollments)
    .where(eq(schema.sogpEnrollments.id, leaderEnrollmentId))
    .for("no key update");
}

/** Inserts a group with a fresh invite code, retrying on a code collision. */
async function insertGroup(tx: Tx, values: { leaderEnrollmentId: number; name: string; isDefault?: boolean }) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [created] = await tx
      .insert(schema.discipleshipGroups)
      .values({ ...values, inviteCode: generateInviteCode() })
      .onConflictDoNothing()
      .returning();
    if (created) return created;
  }
  throw new Error("Could not create a discipleship group.");
}

/**
 * Returns the enrolment's open discipleship groups. New enrolments and the
 * backfill create the permanent default eagerly; this repairs any missing row.
 */
export async function ensureDiscipleshipGroups(enrollment: {
  id: number;
  firstName: string;
  name: string;
}): Promise<OpenGroupRow[]> {
  const existing = await listLedGroups(enrollment.id);
  if (existing.some((group) => group.isDefault)) return existing;

  const name = defaultDiscipleshipGroupName(
    firstNameOf(enrollment.firstName || enrollment.name),
  );
  await transactionDb.transaction(async (tx) => {
    await lockLeader(tx, enrollment.id);
    // A concurrent enrolment or first visit may have created it while this one waited.
    const [defaultGroup] = await tx
      .select({ id: schema.discipleshipGroups.id })
      .from(schema.discipleshipGroups)
      .where(and(openGroupsOf(enrollment.id), eq(schema.discipleshipGroups.isDefault, true)))
      .limit(1);
    if (!defaultGroup) await insertGroup(tx, { leaderEnrollmentId: enrollment.id, name, isDefault: true });
  });
  return listLedGroups(enrollment.id);
}

/** Starts another group for the leader, within the limit on groups led. */
export async function createDiscipleshipGroup(input: {
  leaderEnrollmentId: number;
  name: unknown;
}) {
  return transactionDb.transaction(async (tx) => {
    await lockLeader(tx, input.leaderEnrollmentId);
    const open = await tx
      .select({
        name: schema.discipleshipGroups.name,
        status: schema.discipleshipGroups.status,
      })
      .from(schema.discipleshipGroups)
      .where(openGroupsOf(input.leaderEnrollmentId));

    const decision = evaluateCreateDiscipleshipGroup({
      openGroupCount: open.length,
      hasPausedGroup: open.some((group) => group.status === "archived"),
    });
    if (!decision.ok) throw new DiscipleshipError(discipleshipGroupBlockMessage(decision.reason));

    const checked = validateDiscipleshipGroupName(
      input.name,
      open.map((group) => group.name),
    );
    if (!checked.ok) throw new DiscipleshipError(checked.error);

    return insertGroup(tx, { leaderEnrollmentId: input.leaderEnrollmentId, name: checked.name });
  });
}

export async function renameDiscipleshipGroup(input: {
  leaderEnrollmentId: number;
  groupId: number;
  name: unknown;
}) {
  const groups = await listLedGroups(input.leaderEnrollmentId);
  const group = groups.find((candidate) => candidate.id === input.groupId);
  if (!group || group.status !== "active") throw new DiscipleshipError(GROUP_UNAVAILABLE);
  // The default group is renamable (groups as oversight, 19 October); it still can't be closed.

  const checked = validateDiscipleshipGroupName(
    input.name,
    groups.filter((other) => other.id !== group.id).map((other) => other.name),
  );
  if (!checked.ok) throw new DiscipleshipError(checked.error);

  await db
    .update(schema.discipleshipGroups)
    .set({ name: checked.name, updatedAt: new Date() })
    .where(eq(schema.discipleshipGroups.id, group.id));
}

/**
 * Closes one of the leader's groups for good: its link stops working and its
 * disciples are released, but check-ins, prayer requests and discussions stay
 * in the database. The same lock as creation keeps the last group from closing.
 */
export async function closeDiscipleshipGroup(input: {
  leaderEnrollmentId: number;
  groupId: number;
}) {
  await transactionDb.transaction(async (tx) => {
    await lockLeader(tx, input.leaderEnrollmentId);
    const open = await tx
      .select({
        id: schema.discipleshipGroups.id,
        status: schema.discipleshipGroups.status,
        isDefault: schema.discipleshipGroups.isDefault,
      })
      .from(schema.discipleshipGroups)
      .where(openGroupsOf(input.leaderEnrollmentId));
    const group = open.find((candidate) => candidate.id === input.groupId);
    if (!group) throw new DiscipleshipError(GROUP_UNAVAILABLE);
    if (group.isDefault) throw new DiscipleshipError("The default SOGP discipleship group cannot be closed.");

    const decision = evaluateCloseDiscipleshipGroup({
      status: group.status,
      openGroupCount: open.length,
    });
    if (!decision.ok) throw new DiscipleshipError(discipleshipGroupBlockMessage(decision.reason));

    const now = new Date();
    await tx
      .update(schema.discipleshipGroups)
      .set({ status: "closed", updatedAt: now })
      .where(eq(schema.discipleshipGroups.id, group.id));
    // Ending the memberships frees each disciple to join another group.
    await tx
      .update(schema.discipleshipMemberships)
      .set({ status: "removed", endedAt: now })
      .where(
        and(
          eq(schema.discipleshipMemberships.groupId, group.id),
          eq(schema.discipleshipMemberships.status, "active"),
        ),
      );
  });
}

export type DiscipleshipInvite = {
  groupId: number;
  groupName: string;
  status: DiscipleshipGroupStatus;
  leaderEnrollmentId: number;
  leaderUserId: string;
  leaderFirstName: string;
  leaderReferralCode: string;
  activeMemberCount: number;
};

export async function getDiscipleshipInvite(
  code: string,
): Promise<DiscipleshipInvite | null> {
  const [row] = await db
    .select({
      groupId: schema.discipleshipGroups.id,
      groupName: schema.discipleshipGroups.name,
      status: schema.discipleshipGroups.status,
      leaderEnrollmentId: schema.discipleshipGroups.leaderEnrollmentId,
      leaderUserId: schema.sogpEnrollments.userId,
      leaderFirstName: schema.sogpEnrollments.firstName,
      leaderName: schema.sogpEnrollments.name,
    })
    .from(schema.discipleshipGroups)
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipGroups.inviteCode, code),
        // A closed group's link is dead, the same as a link that never existed.
        ne(schema.discipleshipGroups.status, "closed"),
      ),
    )
    .limit(1);
  if (!row) return null;

  const [{ n }, leaderReferralCode] = await Promise.all([
    countActiveMembers(row.groupId),
    ensureSogpReferralCode(row.leaderEnrollmentId),
  ]);

  return {
    groupId: row.groupId,
    groupName: row.groupName,
    status: row.status,
    leaderEnrollmentId: row.leaderEnrollmentId,
    leaderUserId: row.leaderUserId,
    leaderFirstName: firstNameOf(row.leaderFirstName || row.leaderName),
    leaderReferralCode,
    activeMemberCount: n,
  };
}

async function countActiveMembers(groupId: number) {
  const [row] = await db
    .select({ n: count() })
    .from(schema.discipleshipMemberships)
    .where(
      and(
        eq(schema.discipleshipMemberships.groupId, groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    );
  return { n: row?.n ?? 0 };
}

/**
 * The learner's active membership: in `groupId` when given, else their oldest
 * (multi-group membership, 29 October: someone can be in up to five groups).
 */
async function getActiveMembership(discipleEnrollmentId: number, groupId?: number) {
  const [membership] = await db
    .select()
    .from(schema.discipleshipMemberships)
    .where(
      and(
        eq(schema.discipleshipMemberships.discipleEnrollmentId, discipleEnrollmentId),
        eq(schema.discipleshipMemberships.status, "active"),
        groupId != null ? eq(schema.discipleshipMemberships.groupId, groupId) : undefined,
      ),
    )
    .orderBy(asc(schema.discipleshipMemberships.joinedAt))
    .limit(1);
  return membership ?? null;
}

/** Every group the learner is in, oldest first. */
async function getActiveGroupIds(executor: Pick<typeof db, "select">, discipleEnrollmentId: number) {
  const rows = await executor
    .select({ groupId: schema.discipleshipMemberships.groupId })
    .from(schema.discipleshipMemberships)
    .where(and(eq(schema.discipleshipMemberships.discipleEnrollmentId, discipleEnrollmentId), eq(schema.discipleshipMemberships.status, "active")))
    .orderBy(asc(schema.discipleshipMemberships.joinedAt));
  return rows.map(row => row.groupId);
}

/** True when `discipleEnrollmentId` is currently in the group led by `leaderEnrollmentId`. */
async function isActiveDiscipleOf(discipleEnrollmentId: number, leaderEnrollmentId: number) {
  const [row] = await db
    .select({ id: schema.discipleshipMemberships.id })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.discipleshipGroups,
      eq(schema.discipleshipGroups.id, schema.discipleshipMemberships.groupId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.discipleEnrollmentId, discipleEnrollmentId),
        eq(schema.discipleshipMemberships.status, "active"),
        eq(schema.discipleshipGroups.leaderEnrollmentId, leaderEnrollmentId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function evaluateJoinForViewer(
  invite: DiscipleshipInvite,
  viewerEnrollmentId: number,
): Promise<DiscipleshipJoinDecision> {
  const [groupIds, leaderIsViewersDisciple] = await Promise.all([
    getActiveGroupIds(db, viewerEnrollmentId),
    isActiveDiscipleOf(invite.leaderEnrollmentId, viewerEnrollmentId),
  ]);
  return evaluateDiscipleshipJoin({
    viewerEnrollmentId,
    group: { id: invite.groupId, leaderEnrollmentId: invite.leaderEnrollmentId, status: invite.status },
    viewerActiveGroupIds: groupIds,
    leaderIsViewersDisciple,
  });
}

/**
 * Locks the group and applies every join rule inside the caller's transaction;
 * the partial unique index guards one active membership per group. Joining
 * adds the group and keeps the others (multi-group membership, 29 October).
 * Groups have no size cap. Shared by invite links and in-app invitations.
 */
export async function joinGroupInTransaction(
  tx: Tx,
  input: {
    groupId: number;
    viewerEnrollmentId: number;
    sharesPhone: boolean;
  },
): Promise<DiscipleshipJoinDecision> {
  // One lock for every change to who oversees whom, so two joins can't build a loop between them.
  await lockOversightTree(tx);
  const [group] = await tx
    .select({
      id: schema.discipleshipGroups.id,
      status: schema.discipleshipGroups.status,
      leaderEnrollmentId: schema.discipleshipGroups.leaderEnrollmentId,
      leaderUserId: schema.discipleshipGroups.leaderUserId,
    })
    .from(schema.discipleshipGroups)
    .where(eq(schema.discipleshipGroups.id, input.groupId))
    .for("update");
  if (!group) throw new DiscipleshipError("This invite link isn't valid.");

  const [viewerGroupIds, [circular], [viewer]] = await Promise.all([
    getActiveGroupIds(tx, input.viewerEnrollmentId),
    tx
      .select({ id: schema.discipleshipMemberships.id })
      .from(schema.discipleshipMemberships)
      .innerJoin(
        schema.discipleshipGroups,
        eq(schema.discipleshipGroups.id, schema.discipleshipMemberships.groupId),
      )
      .where(
        and(
          eq(schema.discipleshipMemberships.discipleEnrollmentId, group.leaderEnrollmentId),
          eq(schema.discipleshipMemberships.status, "active"),
          eq(schema.discipleshipGroups.leaderEnrollmentId, input.viewerEnrollmentId),
        ),
      )
      .limit(1),
    tx
      .select({ userId: schema.sogpEnrollments.userId })
      .from(schema.sogpEnrollments)
      .where(eq(schema.sogpEnrollments.id, input.viewerEnrollmentId))
      .limit(1),
  ]);

  const decision = evaluateDiscipleshipJoin({
    viewerEnrollmentId: input.viewerEnrollmentId,
    group,
    viewerActiveGroupIds: viewerGroupIds,
    leaderIsViewersDisciple: Boolean(circular),
  });
  if (!decision.ok) return decision;
  // Any depth, not just a direct pair: the joiner must not already oversee the leader.
  if (viewer && group.leaderUserId && wouldCreateLoop(await loadOverseerChain(tx, group.leaderUserId), viewer.userId, group.leaderUserId)) {
    return { ok: false, reason: "circular" };
  }

  await tx.insert(schema.discipleshipMemberships).values({
    groupId: group.id,
    discipleEnrollmentId: input.viewerEnrollmentId,
    sharesPhone: input.sharesPhone,
  });
  return { ok: true };
}

/** Joins through an invite link. */
export async function joinDiscipleshipGroup(input: {
  code: string;
  viewerEnrollmentId: number;
  sharesPhone: boolean;
}): Promise<DiscipleshipJoinDecision & { invite?: DiscipleshipInvite }> {
  const invite = await getDiscipleshipInvite(input.code);
  if (!invite) throw new DiscipleshipError("This invite link isn't valid.");

  try {
    return await transactionDb.transaction(async (tx) => {
      const decision = await joinGroupInTransaction(tx, {
        groupId: invite.groupId,
        viewerEnrollmentId: input.viewerEnrollmentId,
        sharesPhone: input.sharesPhone,
      });
      return decision.ok ? { ok: true as const, invite } : decision;
    });
  } catch (error) {
    // A concurrent join of the same group lost the partial unique index race.
    if ((error as { code?: string }).code === "23505") {
      return { ok: false, reason: "already_in_group" };
    }
    throw error;
  }
}

// ─── Membership and settings mutations ──────────────────────────────────────

/** Leaves one group; the others stay (multi-group membership, 29 October). Returns that group's leader to tell. */
export async function leaveDiscipleshipGroup(discipleEnrollmentId: number, groupId: number) {
  const [left] = await db
    .update(schema.discipleshipMemberships)
    .set({ status: "left", endedAt: new Date() })
    .where(
      and(
        eq(schema.discipleshipMemberships.discipleEnrollmentId, discipleEnrollmentId),
        eq(schema.discipleshipMemberships.groupId, groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .returning({ groupId: schema.discipleshipMemberships.groupId });
  return left ? { leaderUserId: await getLeaderUserIdForGroup(left.groupId) } : null;
}

export async function removeDisciple(input: {
  leaderEnrollmentId: number;
  membershipId: number;
}) {
  const membership = await requireLeaderMembership(input.leaderEnrollmentId, input.membershipId);
  await db
    .update(schema.discipleshipMemberships)
    .set({ status: "removed", endedAt: new Date() })
    .where(
      and(
        eq(schema.discipleshipMemberships.id, membership.membershipId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    );
}

/** WhatsApp consent is per group for members too (multi-group membership): one leader may reach them and not another. */
export async function setDiscipleSharesPhone(input: {
  discipleEnrollmentId: number;
  groupId: number;
  sharesPhone: boolean;
}) {
  await db
    .update(schema.discipleshipMemberships)
    .set({ sharesPhone: input.sharesPhone })
    .where(
      and(
        eq(schema.discipleshipMemberships.discipleEnrollmentId, input.discipleEnrollmentId),
        eq(schema.discipleshipMemberships.groupId, input.groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    );
}

/** WhatsApp consent is per group: a leader may share their number with one and not another. */
export async function setLeaderSharesPhone(input: {
  leaderEnrollmentId: number;
  groupId: number;
  sharesPhone: boolean;
}) {
  await db
    .update(schema.discipleshipGroups)
    .set({ leaderSharesPhone: input.sharesPhone, updatedAt: new Date() })
    .where(
      and(
        eq(schema.discipleshipGroups.id, input.groupId),
        openGroupsOf(input.leaderEnrollmentId),
      ),
    );
}

export async function regenerateDiscipleshipInviteCode(
  leaderEnrollmentId: number,
  groupId: number,
) {
  const group = await requireActiveLedGroup(leaderEnrollmentId, groupId);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const [updated] = await db
        .update(schema.discipleshipGroups)
        .set({ inviteCode: generateInviteCode(), updatedAt: new Date() })
        .where(eq(schema.discipleshipGroups.id, group.id))
        .returning({ inviteCode: schema.discipleshipGroups.inviteCode });
      if (updated) return updated.inviteCode;
    } catch (error) {
      if ((error as { code?: string }).code !== "23505" || attempt === 4) throw error;
    }
  }
  throw new Error("Could not create a new invite link.");
}

// ─── Check-in prompts ───────────────────────────────────────────────────────

/** Creates a prompt and returns the active disciples' user ids to notify. */
export async function createDiscipleshipPrompt(input: {
  leaderEnrollmentId: number;
  groupId: number;
  body: string;
}) {
  const group = await requireActiveLedGroup(input.leaderEnrollmentId, input.groupId);
  const [prompt] = await db
    .insert(schema.discipleshipPrompts)
    .values({ groupId: group.id, body: input.body })
    .returning({ id: schema.discipleshipPrompts.id });

  const recipients = await db
    .select({ userId: schema.sogpEnrollments.userId })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipMemberships.discipleEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.groupId, group.id),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    );
  return { promptId: prompt!.id, groupId: group.id, recipientUserIds: recipients.map((r) => r.userId) };
}

/** Saves a disciple's answer (editable) and returns the leader's user id. */
export async function upsertDiscipleshipResponse(input: {
  discipleEnrollmentId: number;
  promptId: number;
  body: string;
}) {
  // The check-in's own group decides which membership answers it.
  const [promptGroup] = await db.select({ groupId: schema.discipleshipPrompts.groupId }).from(schema.discipleshipPrompts).where(eq(schema.discipleshipPrompts.id, input.promptId)).limit(1);
  const membership = promptGroup ? await getActiveMembership(input.discipleEnrollmentId, promptGroup.groupId) : null;
  if (!membership) throw new DiscipleshipError("You're not in this check-in's group.");

  const [prompt] = await db
    .select({ id: schema.discipleshipPrompts.id, leaderUserId: schema.sogpEnrollments.userId })
    .from(schema.discipleshipPrompts)
    .innerJoin(
      schema.discipleshipGroups,
      eq(schema.discipleshipGroups.id, schema.discipleshipPrompts.groupId),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipPrompts.id, input.promptId),
        eq(schema.discipleshipPrompts.groupId, membership.groupId),
      ),
    )
    .limit(1);
  if (!prompt) throw new DiscipleshipError("This check-in isn't available.");

  const [existing] = await db
    .select({ id: schema.discipleshipPromptResponses.id })
    .from(schema.discipleshipPromptResponses)
    .where(
      and(
        eq(schema.discipleshipPromptResponses.promptId, input.promptId),
        eq(schema.discipleshipPromptResponses.discipleEnrollmentId, input.discipleEnrollmentId),
      ),
    )
    .limit(1);

  await db
    .insert(schema.discipleshipPromptResponses)
    .values({
      promptId: input.promptId,
      discipleEnrollmentId: input.discipleEnrollmentId,
      body: input.body,
    })
    .onConflictDoUpdate({
      target: [
        schema.discipleshipPromptResponses.promptId,
        schema.discipleshipPromptResponses.discipleEnrollmentId,
      ],
      set: { body: input.body, updatedAt: new Date() },
    });

  return { leaderUserId: prompt.leaderUserId, isFirstAnswer: !existing };
}

/** Saves the leader's reply to one answer and returns the disciple's user id. */
export async function replyToDiscipleshipResponse(input: {
  leaderEnrollmentId: number;
  responseId: number;
  reply: string;
}) {
  // The answer must sit in an active group this leader runs, from a current disciple.
  const [row] = await db
    .select({
      responseId: schema.discipleshipPromptResponses.id,
      discipleUserId: schema.sogpEnrollments.userId,
    })
    .from(schema.discipleshipPromptResponses)
    .innerJoin(
      schema.discipleshipPrompts,
      eq(schema.discipleshipPrompts.id, schema.discipleshipPromptResponses.promptId),
    )
    .innerJoin(
      schema.discipleshipGroups,
      and(
        eq(schema.discipleshipGroups.id, schema.discipleshipPrompts.groupId),
        eq(schema.discipleshipGroups.leaderEnrollmentId, input.leaderEnrollmentId),
        eq(schema.discipleshipGroups.status, "active"),
      ),
    )
    .innerJoin(
      schema.discipleshipMemberships,
      and(
        eq(
          schema.discipleshipMemberships.discipleEnrollmentId,
          schema.discipleshipPromptResponses.discipleEnrollmentId,
        ),
        eq(schema.discipleshipMemberships.groupId, schema.discipleshipPrompts.groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipPromptResponses.discipleEnrollmentId),
    )
    .where(eq(schema.discipleshipPromptResponses.id, input.responseId))
    .limit(1);
  if (!row) throw new DiscipleshipError("This answer isn't available.");

  await db
    .update(schema.discipleshipPromptResponses)
    .set({ leaderReply: input.reply, leaderRepliedAt: new Date() })
    .where(eq(schema.discipleshipPromptResponses.id, row.responseId));

  return { discipleUserId: row.discipleUserId };
}

// ─── Dashboard read model ───────────────────────────────────────────────────

export type DiscipleSummary = {
  membershipId: number;
  enrollmentId: number;
  name: string;
  firstName: string;
  joinedAt: string;
  status: StudentStatus | null;
  preparationDaysComplete: number;
  preparationDaysTotal: number;
  coreCompleted: number | null;
  coreTotal: number | null;
  prayerCompleted: number | null;
  prayerTotal: number | null;
  prayerPercent: number | null;
  reviewsCompleted: number | null;
  reviewsTotal: number | null;
  averageQuizScore: number | null;
  eligible: boolean;
  lastActiveAt: string | null;
  whatsappUrl: string | null;
  lastContactedAt: string | null;
  contactCount: number;
  nudgedToday: boolean;
  openPrayerCount: number;
  recentContacts: Array<{ id: number; kind: ContactKind; note: string | null; createdAt: string }>;
};

type ContactKind = (typeof schema.discipleshipContactKindEnum.enumValues)[number];

export type DiscipleshipPrayerRequest = {
  id: number;
  discipleEnrollmentId: number;
  discipleFirstName: string;
  body: string;
  status: "open" | "answered";
  answerNote: string | null;
  prayedAt: string | null;
  answeredAt: string | null;
  createdAt: string;
};

export type LeaderPrompt = {
  id: number;
  body: string;
  createdAt: string;
  responses: Array<{
    id: number;
    discipleEnrollmentId: number;
    discipleFirstName: string;
    body: string;
    updatedAt: string;
    leaderReply: string | null;
    leaderRepliedAt: string | null;
  }>;
};

export type DisciplerView = {
  groupId: number;
  groupName: string;
  leaderFirstName: string;
  leaderName: string;
  whatsappUrl: string | null;
  sharesPhone: boolean;
  joinedAt: string;
  prompts: Array<{
    id: number;
    body: string;
    createdAt: string;
    response: null | {
      body: string;
      updatedAt: string;
      leaderReply: string | null;
      leaderRepliedAt: string | null;
    };
  }>;
  prayerRequests: DiscipleshipPrayerRequest[];
};

/** One of the viewer's own groups, as listed in the group switcher. */
export type LedGroupSummary = {
  id: number;
  name: string;
  /** `archived` means paused by the Pleros team. */
  status: "active" | "archived";
  discipleCount: number;
};

export type DiscipleshipDashboardData = {
  viewer: { enrollmentId: number; firstName: string };
  /** Every open group the viewer leads, oldest first; never empty. */
  ledGroups: LedGroupSummary[];
  /** Why the viewer can't start another group right now, or null when they can. */
  createGroupBlock: string | null;
  /** The led group on screen: its own link, disciples, check-ins and requests. */
  selectedGroup: {
    id: number;
    name: string;
    inviteUrl: string;
    leaderSharesPhone: boolean;
    status: "active" | "archived";
    disciples: DiscipleSummary[];
    prompts: LeaderPrompt[];
    prayerRequests: DiscipleshipPrayerRequest[];
    promptSuggestions: { levelTitle: string | null; suggestions: string[] };
  };
  /** The one group the viewer belongs to as a disciple, if any. */
  myDiscipler: DisciplerView | null;
  /** Date-picker bounds for the selected group's participation table: the earliest
   * Pre-SOGP start among the disciples' cohorts through today (Lagos). */
  participationRange: { start: string; end: string } | null;
};

/** One disciple's activity on one day — deliberately limited to activity
 * flags, since this reaches a fellow learner (no email, pastor or alias). */
export type DiscipleDayParticipation = {
  membershipId: number;
  prayerWatch: boolean;
  /** null when no teaching was released that day. */
  listened: boolean | null;
  quizAttempted: boolean;
  writtenSubmitted: boolean;
  reviewAttended: boolean;
};

async function getActiveDiscipleEnrollments(groupId: number) {
  return db
    .select({
      membershipId: schema.discipleshipMemberships.id,
      enrollmentId: schema.sogpEnrollments.id,
      cohortId: schema.sogpEnrollments.cohortId,
      cohortStartsAt: schema.sogpCohorts.startsAt,
      cohortPreparationStartsAt: schema.sogpCohorts.preparationStartsAt,
    })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipMemberships.discipleEnrollmentId),
    )
    .innerJoin(schema.sogpCohorts, eq(schema.sogpCohorts.id, schema.sogpEnrollments.cohortId))
    .where(
      and(
        eq(schema.discipleshipMemberships.groupId, groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    );
}

async function getDiscipleParticipationRange(
  groupId: number,
): Promise<{ start: string; end: string } | null> {
  const members = await getActiveDiscipleEnrollments(groupId);
  if (!members.length) return null;
  const starts = members.map((member) =>
    toLagosDateKey(resolvePreparationStartsAt(member.cohortStartsAt, member.cohortPreparationStartsAt)),
  );
  const end = toLagosDateKey(new Date());
  const start = starts.reduce((earliest, key) => (key < earliest ? key : earliest));
  return { start: start < end ? start : end, end };
}

/**
 * One group's active disciples' activity on `dateKey`. The group is matched
 * against the leader's own enrolment, so a learner can only ever read a group
 * they lead.
 */
export async function getDiscipleDailyParticipation(
  leaderEnrollmentId: number,
  groupId: number,
  dateKey: string,
): Promise<DiscipleDayParticipation[]> {
  const group = await getLedGroup(leaderEnrollmentId, groupId);
  if (!group) return [];
  const members = await getActiveDiscipleEnrollments(group.id);
  if (!members.length) return [];

  const cohortIds = [...new Set(members.map((member) => member.cohortId))];
  const enrollmentIds = members.map((member) => member.enrollmentId);
  const rows = (
    await Promise.all(
      cohortIds.map((cohortId) =>
        getSogpDailyParticipation(cohortId, dateKey, undefined, enrollmentIds),
      ),
    )
  ).flat();
  const byEnrollment = new Map(rows.map((row) => [row.enrollmentId, row]));

  return members.flatMap((member) => {
    const row = byEnrollment.get(member.enrollmentId);
    if (!row) return [];
    return [
      {
        membershipId: member.membershipId,
        prayerWatch: row.prayerWatch,
        listened: row.listened,
        quizAttempted: row.quizAttempted,
        writtenSubmitted: row.writtenSubmitted,
        reviewAttended: row.reviewAttended,
      },
    ];
  });
}

async function countActiveMembersByGroup(groupIds: number[]) {
  const rows = await db
    .select({ groupId: schema.discipleshipMemberships.groupId, n: count() })
    .from(schema.discipleshipMemberships)
    .where(
      and(
        inArray(schema.discipleshipMemberships.groupId, groupIds),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .groupBy(schema.discipleshipMemberships.groupId);
  return new Map(rows.map((row) => [row.groupId, row.n]));
}

/**
 * The discipleship page for one learner. `requestedGroupId` picks which of
 * their own groups to show in full; anything that isn't theirs falls back to
 * their first group. The per-disciple reads run for that one group only.
 */
export async function getDiscipleshipDashboard(
  userId: string,
  requestedGroupId?: number | null,
  /** A group the viewer is in, for `myDiscipler` (multi-group membership); their oldest when not given. */
  memberGroupId?: number | null,
): Promise<DiscipleshipDashboardData | null> {
  const [enrollment] = await db
    .select()
    .from(schema.sogpEnrollments)
    .where(eq(schema.sogpEnrollments.userId, userId))
    .orderBy(desc(schema.sogpEnrollments.createdAt))
    .limit(1);
  if (!enrollment) return null;

  const groups = await ensureDiscipleshipGroups(enrollment);
  const group = groups.find((candidate) => candidate.id === requestedGroupId) ?? groups[0];
  if (!group) throw new Error("Could not load a discipleship group.");

  const [
    memberCounts,
    disciples,
    prompts,
    myDiscipler,
    prayerRequests,
    promptSuggestions,
    participationRange,
  ] = await Promise.all([
    countActiveMembersByGroup(groups.map((candidate) => candidate.id)),
    getDiscipleSummaries(group.id),
    getLeaderPrompts(group.id),
    getDisciplerView(enrollment.id, memberGroupId),
    getGroupPrayerRequests(group.id),
    getPromptSuggestions(group.id, enrollment.cohortId),
    getDiscipleParticipationRange(group.id),
  ]);

  const createDecision = evaluateCreateDiscipleshipGroup({
    openGroupCount: groups.length,
    hasPausedGroup: groups.some((candidate) => candidate.status === "archived"),
  });

  return {
    viewer: {
      enrollmentId: enrollment.id,
      firstName: firstNameOf(enrollment.firstName || enrollment.name),
    },
    ledGroups: groups.map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      status: candidate.status,
      discipleCount: memberCounts.get(candidate.id) ?? 0,
    })),
    createGroupBlock: createDecision.ok
      ? null
      : discipleshipGroupBlockMessage(createDecision.reason),
    selectedGroup: {
      id: group.id,
      name: group.name,
      inviteUrl: buildDiscipleshipInviteUrl(resolvePublicSiteUrl(process.env), group.inviteCode),
      leaderSharesPhone: group.leaderSharesPhone,
      status: group.status,
      disciples,
      prompts,
      prayerRequests,
      promptSuggestions,
    },
    myDiscipler,
    participationRange,
  };
}

async function getDiscipleSummaries(groupId: number): Promise<DiscipleSummary[]> {
  const members = await db
    .select({
      membershipId: schema.discipleshipMemberships.id,
      sharesPhone: schema.discipleshipMemberships.sharesPhone,
      joinedAt: schema.discipleshipMemberships.joinedAt,
      enrollmentId: schema.sogpEnrollments.id,
      userId: schema.sogpEnrollments.userId,
      cohortId: schema.sogpEnrollments.cohortId,
      enrollmentCreatedAt: schema.sogpEnrollments.createdAt,
      name: schema.sogpEnrollments.name,
      firstName: schema.sogpEnrollments.firstName,
      phone: schema.sogpEnrollments.phone,
      countryCode: schema.sogpEnrollments.countryCode,
      lastContactedAt: schema.discipleshipMemberships.lastContactedAt,
      contactCount: schema.discipleshipMemberships.contactCount,
    })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipMemberships.discipleEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.groupId, groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .orderBy(asc(schema.discipleshipMemberships.joinedAt));
  if (members.length === 0) return [];

  const enrollmentIds = members.map((m) => m.enrollmentId);
  const userIds = members.map((m) => m.userId);
  const membershipIds = members.map((m) => m.membershipId);
  const todayKey = toLagosDateKey(new Date());

  const [contactRows, prayerCountRows, nudgeRows] = await Promise.all([
    db
      .select({
        id: schema.discipleshipContactLogs.id,
        membershipId: schema.discipleshipContactLogs.membershipId,
        kind: schema.discipleshipContactLogs.kind,
        note: schema.discipleshipContactLogs.note,
        createdAt: schema.discipleshipContactLogs.createdAt,
      })
      .from(schema.discipleshipContactLogs)
      .where(
        and(
          inArray(schema.discipleshipContactLogs.membershipId, membershipIds),
          // Totals live on the membership row; the list only needs recent entries.
          gte(schema.discipleshipContactLogs.createdAt, new Date(Date.now() - 90 * DAY_MS)),
        ),
      ),
    db
      .select({
        enrollmentId: schema.discipleshipPrayerRequests.discipleEnrollmentId,
        n: count(),
      })
      .from(schema.discipleshipPrayerRequests)
      .where(
        and(
          eq(schema.discipleshipPrayerRequests.groupId, groupId),
          eq(schema.discipleshipPrayerRequests.status, "open"),
        ),
      )
      .groupBy(schema.discipleshipPrayerRequests.discipleEnrollmentId),
    db
      .select({ key: schema.notificationCheckpoints.key })
      .from(schema.notificationCheckpoints)
      .where(inArray(schema.notificationCheckpoints.key, membershipIds.map((id) => nudgeCheckpointKey(id, todayKey)))),
  ]);
  const contactsByMembership = new Map<number, DiscipleSummary["recentContacts"]>();
  for (const row of [...contactRows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())) {
    const list = contactsByMembership.get(row.membershipId) ?? [];
    if (list.length >= 5) continue;
    list.push({ id: row.id, kind: row.kind, note: row.note, createdAt: row.createdAt.toISOString() });
    contactsByMembership.set(row.membershipId, list);
  }
  const openPrayerByEnrollment = new Map(prayerCountRows.map((r) => [r.enrollmentId, r.n]));
  const nudgedKeys = new Set(nudgeRows.map((r) => r.key));

  const [statuses, journeys, prepRows, quizRows, activity] = await Promise.all([
    getStudentStatusesForEnrollments(
      members.map((m) => ({
        enrollmentId: m.enrollmentId,
        cohortId: m.cohortId,
        enrollmentCreatedAt: m.enrollmentCreatedAt,
      })),
    ),
    // One read per disciple of this one group; each call reuses the learner's own
    // dashboard read model so numbers match what the disciple sees.
    Promise.all(members.map((m) => getActiveSogpJourney(m.userId).catch(() => null))),
    db
      .select({
        enrollmentId: schema.sogpPreparationCompletions.enrollmentId,
        completed: count(),
        lastAt: max(schema.sogpPreparationCompletions.completedAt),
      })
      .from(schema.sogpPreparationCompletions)
      // Only published days count, so unpublished (rescheduled) days don't inflate progress.
      .innerJoin(
        schema.sogpPreparationDays,
        and(
          eq(schema.sogpPreparationDays.id, schema.sogpPreparationCompletions.preparationDayId),
          eq(schema.sogpPreparationDays.status, "published"),
        ),
      )
      .where(inArray(schema.sogpPreparationCompletions.enrollmentId, enrollmentIds))
      .groupBy(schema.sogpPreparationCompletions.enrollmentId),
    // Best score per lesson, limited to lessons in each disciple's own cohort.
    db
      .select({
        enrollmentId: schema.sogpEnrollments.id,
        lessonId: schema.quizAttempts.lessonId,
        best: sql<number>`max(${schema.quizAttempts.score})::int`,
      })
      .from(schema.quizAttempts)
      .innerJoin(
        schema.sogpEnrollments,
        eq(schema.sogpEnrollments.userId, schema.quizAttempts.userId),
      )
      .innerJoin(
        schema.sogpCohortTracks,
        and(
          eq(schema.sogpCohortTracks.cohortId, schema.sogpEnrollments.cohortId),
          eq(schema.sogpCohortTracks.lessonId, schema.quizAttempts.lessonId),
        ),
      )
      .where(inArray(schema.sogpEnrollments.id, enrollmentIds))
      .groupBy(schema.sogpEnrollments.id, schema.quizAttempts.lessonId),
    getLastActivityByUser(userIds),
  ]);

  const prepByEnrollment = new Map(prepRows.map((r) => [r.enrollmentId, r]));
  const prepTotalByCohort = await getPreparationTotalsByCohort(members.map((m) => m.cohortId));
  const scoresByEnrollment = new Map<number, number[]>();
  for (const row of quizRows) {
    const list = scoresByEnrollment.get(row.enrollmentId) ?? [];
    list.push(row.best);
    scoresByEnrollment.set(row.enrollmentId, list);
  }

  return members.map((member, index) => {
    // Journeys read the learner's latest enrolment — the progress that matters now.
    const progress = journeys[index]?.progress ?? null;
    const prep = prepByEnrollment.get(member.enrollmentId);
    const scores = scoresByEnrollment.get(member.enrollmentId) ?? [];
    const lastActive = latest([activity.get(member.userId) ?? null, prep?.lastAt ?? null]);
    const firstName = firstNameOf(member.firstName || member.name);

    return {
      membershipId: member.membershipId,
      enrollmentId: member.enrollmentId,
      name: member.name,
      firstName,
      joinedAt: member.joinedAt.toISOString(),
      status: statuses.get(member.enrollmentId) ?? null,
      preparationDaysComplete: prep?.completed ?? 0,
      preparationDaysTotal: prepTotalByCohort.get(member.cohortId) ?? PRE_SOGP_PREPARATION_DAYS,
      coreCompleted: progress?.coreCompleted ?? null,
      coreTotal: progress?.coreTotal ?? null,
      prayerCompleted: progress?.prayerCompleted ?? null,
      prayerTotal: progress?.prayerTotal ?? null,
      prayerPercent: progress?.prayerPercent ?? null,
      reviewsCompleted: progress?.reviewsCompleted ?? null,
      reviewsTotal: progress?.reviewsTotal ?? null,
      averageQuizScore: scores.length
        ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
        : null,
      eligible: progress?.eligible ?? false,
      lastActiveAt: lastActive?.toISOString() ?? null,
      whatsappUrl: member.sharesPhone
        ? buildWhatsAppUrl(member.phone, member.countryCode, `Hi ${firstName}, `)
        : null,
      lastContactedAt: member.lastContactedAt?.toISOString() ?? null,
      contactCount: member.contactCount,
      nudgedToday: nudgedKeys.has(nudgeCheckpointKey(member.membershipId, todayKey)),
      openPrayerCount: openPrayerByEnrollment.get(member.enrollmentId) ?? 0,
      recentContacts: contactsByMembership.get(member.membershipId) ?? [],
    };
  });
}

function latest(dates: Array<Date | string | null>): Date | null {
  let result: Date | null = null;
  for (const value of dates) {
    if (!value) continue;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) continue;
    if (!result || date > result) result = date;
  }
  return result;
}

async function getLastActivityByUser(userIds: string[]): Promise<Map<string, Date>> {
  const [quiz, prayer, reviews] = await Promise.all([
    db
      .select({ userId: schema.quizAttempts.userId, at: max(schema.quizAttempts.createdAt) })
      .from(schema.quizAttempts)
      .where(inArray(schema.quizAttempts.userId, userIds))
      .groupBy(schema.quizAttempts.userId),
    db
      .select({
        userId: schema.prayerWatchAttendance.userId,
        at: max(schema.prayerWatchAttendance.createdAt),
      })
      .from(schema.prayerWatchAttendance)
      .where(inArray(schema.prayerWatchAttendance.userId, userIds))
      .groupBy(schema.prayerWatchAttendance.userId),
    db
      .select({
        userId: schema.sogpLiveClassAttendance.userId,
        at: max(schema.sogpLiveClassAttendance.attendedAt),
      })
      .from(schema.sogpLiveClassAttendance)
      .where(inArray(schema.sogpLiveClassAttendance.userId, userIds))
      .groupBy(schema.sogpLiveClassAttendance.userId),
  ]);

  const result = new Map<string, Date>();
  for (const row of [...quiz, ...prayer, ...reviews]) {
    const date = latest([row.at]);
    if (!date) continue;
    const current = result.get(row.userId);
    if (!current || date > current) result.set(row.userId, date);
  }
  return result;
}

async function getLeaderPrompts(groupId: number): Promise<LeaderPrompt[]> {
  const prompts = await db
    .select()
    .from(schema.discipleshipPrompts)
    .where(eq(schema.discipleshipPrompts.groupId, groupId))
    .orderBy(desc(schema.discipleshipPrompts.createdAt))
    .limit(PROMPT_HISTORY_LIMIT);
  if (prompts.length === 0) return [];

  // Only answers from current disciples: leaving the group hides past answers.
  const responses = await db
    .select({
      id: schema.discipleshipPromptResponses.id,
      promptId: schema.discipleshipPromptResponses.promptId,
      discipleEnrollmentId: schema.discipleshipPromptResponses.discipleEnrollmentId,
      body: schema.discipleshipPromptResponses.body,
      updatedAt: schema.discipleshipPromptResponses.updatedAt,
      leaderReply: schema.discipleshipPromptResponses.leaderReply,
      leaderRepliedAt: schema.discipleshipPromptResponses.leaderRepliedAt,
      name: schema.sogpEnrollments.name,
      firstName: schema.sogpEnrollments.firstName,
    })
    .from(schema.discipleshipPromptResponses)
    .innerJoin(
      schema.discipleshipMemberships,
      and(
        eq(
          schema.discipleshipMemberships.discipleEnrollmentId,
          schema.discipleshipPromptResponses.discipleEnrollmentId,
        ),
        eq(schema.discipleshipMemberships.groupId, groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipPromptResponses.discipleEnrollmentId),
    )
    .where(
      inArray(
        schema.discipleshipPromptResponses.promptId,
        prompts.map((p) => p.id),
      ),
    )
    .orderBy(asc(schema.discipleshipPromptResponses.createdAt));

  return prompts.map((prompt) => ({
    id: prompt.id,
    body: prompt.body,
    createdAt: prompt.createdAt.toISOString(),
    responses: responses
      .filter((r) => r.promptId === prompt.id)
      .map((r) => ({
        id: r.id,
        discipleEnrollmentId: r.discipleEnrollmentId,
        discipleFirstName: firstNameOf(r.firstName || r.name),
        body: r.body,
        updatedAt: r.updatedAt.toISOString(),
        leaderReply: r.leaderReply,
        leaderRepliedAt: r.leaderRepliedAt?.toISOString() ?? null,
      })),
  }));
}

/** The member's view of one group they're in: `groupId` when given, else their oldest. */
async function getDisciplerView(discipleEnrollmentId: number, groupId?: number | null): Promise<DisciplerView | null> {
  const [row] = await db
    .select({
      groupId: schema.discipleshipGroups.id,
      groupName: schema.discipleshipGroups.name,
      groupStatus: schema.discipleshipGroups.status,
      leaderSharesPhone: schema.discipleshipGroups.leaderSharesPhone,
      sharesPhone: schema.discipleshipMemberships.sharesPhone,
      joinedAt: schema.discipleshipMemberships.joinedAt,
      leaderName: schema.sogpEnrollments.name,
      leaderFirstName: schema.sogpEnrollments.firstName,
      leaderPhone: schema.sogpEnrollments.phone,
      leaderCountryCode: schema.sogpEnrollments.countryCode,
    })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.discipleshipGroups,
      eq(schema.discipleshipGroups.id, schema.discipleshipMemberships.groupId),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.discipleEnrollmentId, discipleEnrollmentId),
        eq(schema.discipleshipMemberships.status, "active"),
        eq(schema.discipleshipGroups.status, "active"),
        groupId != null ? eq(schema.discipleshipGroups.id, groupId) : undefined,
      ),
    )
    .orderBy(asc(schema.discipleshipMemberships.joinedAt))
    .limit(1);
  if (!row) return null;

  const [prompts, prayerRequests] = await Promise.all([
    db
    .select({
      id: schema.discipleshipPrompts.id,
      body: schema.discipleshipPrompts.body,
      createdAt: schema.discipleshipPrompts.createdAt,
      responseBody: schema.discipleshipPromptResponses.body,
      responseUpdatedAt: schema.discipleshipPromptResponses.updatedAt,
      leaderReply: schema.discipleshipPromptResponses.leaderReply,
      leaderRepliedAt: schema.discipleshipPromptResponses.leaderRepliedAt,
    })
    .from(schema.discipleshipPrompts)
    .leftJoin(
      schema.discipleshipPromptResponses,
      and(
        eq(schema.discipleshipPromptResponses.promptId, schema.discipleshipPrompts.id),
        eq(schema.discipleshipPromptResponses.discipleEnrollmentId, discipleEnrollmentId),
      ),
    )
    .where(
      and(
        eq(schema.discipleshipPrompts.groupId, row.groupId),
        // Only check-ins sent since this learner joined.
        gte(schema.discipleshipPrompts.createdAt, row.joinedAt),
      ),
    )
    .orderBy(desc(schema.discipleshipPrompts.createdAt))
    .limit(PROMPT_HISTORY_LIMIT),
    listPrayerRequests({
      groupId: row.groupId,
      discipleEnrollmentId,
    }),
  ]);


  const leaderFirstName = firstNameOf(row.leaderFirstName || row.leaderName);
  return {
    groupId: row.groupId,
    groupName: row.groupName,
    leaderFirstName,
    leaderName: row.leaderName,
    // Every discipler is reachable by their disciples (user decision, 17 October):
    // the leader-side consent no longer gates this link.
    whatsappUrl: buildWhatsAppUrl(row.leaderPhone, row.leaderCountryCode, `Hi ${leaderFirstName}, `),
    sharesPhone: row.sharesPhone,
    joinedAt: row.joinedAt.toISOString(),
    prompts: prompts.map((prompt) => ({
      id: prompt.id,
      body: prompt.body,
      createdAt: prompt.createdAt.toISOString(),
      response:
        prompt.responseBody != null && prompt.responseUpdatedAt
          ? {
              body: prompt.responseBody,
              updatedAt: prompt.responseUpdatedAt.toISOString(),
              leaderReply: prompt.leaderReply,
              leaderRepliedAt: prompt.leaderRepliedAt?.toISOString() ?? null,
            }
          : null,
    })),
    prayerRequests,
  };
}

// ─── Admin ──────────────────────────────────────────────────────────────────

export type DiscipleshipAdminOverview = {
  groupCount: number;
  groupsWithDisciples: number;
  activeDisciples: number;
  averageGroupSize: number;
  largestGroups: Array<{
    groupId: number;
    groupName: string;
    leaderName: string;
    leaderEmail: string;
    status: "active" | "archived";
    disciples: number;
    prompts: number;
  }>;
};

export async function getDiscipleshipAdminOverview(): Promise<DiscipleshipAdminOverview> {
  const [groupTotals, sizes, promptCounts] = await Promise.all([
    // Groups a leader has closed are history, not groups in use.
    db
      .select({ n: count() })
      .from(schema.discipleshipGroups)
      .where(ne(schema.discipleshipGroups.status, "closed")),
    db
      .select({
        groupId: schema.discipleshipMemberships.groupId,
        n: count(),
      })
      .from(schema.discipleshipMemberships)
      .where(eq(schema.discipleshipMemberships.status, "active"))
      .groupBy(schema.discipleshipMemberships.groupId),
    db
      .select({ groupId: schema.discipleshipPrompts.groupId, n: count() })
      .from(schema.discipleshipPrompts)
      .groupBy(schema.discipleshipPrompts.groupId),
  ]);

  const activeDisciples = sizes.reduce((sum, row) => sum + row.n, 0);
  const top = [...sizes].sort((a, b) => b.n - a.n).slice(0, 10);
  const promptsByGroup = new Map(promptCounts.map((row) => [row.groupId, row.n]));

  const leaders = top.length
    ? await db
        .select({
          groupId: schema.discipleshipGroups.id,
          groupName: schema.discipleshipGroups.name,
          status: schema.discipleshipGroups.status,
          leaderName: schema.sogpEnrollments.name,
          leaderEmail: schema.sogpEnrollments.email,
        })
        .from(schema.discipleshipGroups)
        .innerJoin(
          schema.sogpEnrollments,
          eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId),
        )
        .where(
          inArray(
            schema.discipleshipGroups.id,
            top.map((row) => row.groupId),
          ),
        )
    : [];
  const leaderByGroup = new Map(leaders.map((row) => [row.groupId, row]));

  return {
    groupCount: groupTotals[0]?.n ?? 0,
    groupsWithDisciples: sizes.length,
    activeDisciples,
    averageGroupSize: sizes.length ? Math.round((activeDisciples / sizes.length) * 10) / 10 : 0,
    largestGroups: top.flatMap((row) => {
      const leader = leaderByGroup.get(row.groupId);
      if (!leader || leader.status === "closed") return [];
      return [
        {
          groupId: row.groupId,
          groupName: leader.groupName,
          leaderName: leader.leaderName,
          leaderEmail: leader.leaderEmail,
          status: leader.status,
          disciples: row.n,
          prompts: promptsByGroup.get(row.groupId) ?? 0,
        },
      ];
    }),
  };
}

/** Admin pause or restore. A group its leader closed stays closed. */
export async function setDiscipleshipGroupStatus(
  groupId: number,
  status: "active" | "archived",
) {
  await db
    .update(schema.discipleshipGroups)
    .set({ status, updatedAt: new Date() })
    .where(
      and(
        eq(schema.discipleshipGroups.id, groupId),
        ne(schema.discipleshipGroups.status, "closed"),
      ),
    );
}

// ─── Nudges and contact log ─────────────────────────────────────────────────

/**
 * The active disciple for `membershipId` in any active group this leader runs,
 * or a friendly error. Every leader action on a disciple goes through here.
 */
async function requireLeaderMembership(leaderEnrollmentId: number, membershipId: number) {
  const [row] = await db
    .select({
      membershipId: schema.discipleshipMemberships.id,
      discipleUserId: schema.sogpEnrollments.userId,
      name: schema.sogpEnrollments.name,
      firstName: schema.sogpEnrollments.firstName,
    })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.discipleshipGroups,
      and(
        eq(schema.discipleshipGroups.id, schema.discipleshipMemberships.groupId),
        eq(schema.discipleshipGroups.leaderEnrollmentId, leaderEnrollmentId),
        eq(schema.discipleshipGroups.status, "active"),
      ),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipMemberships.discipleEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.id, membershipId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .limit(1);
  if (!row) throw new DiscipleshipError("This disciple is no longer in your group.");
  return { ...row, firstName: firstNameOf(row.firstName || row.name) };
}

async function recordContact(input: {
  membershipId: number;
  kind: ContactKind;
  note: string | null;
}) {
  await db.insert(schema.discipleshipContactLogs).values(input);
  await db
    .update(schema.discipleshipMemberships)
    .set({
      lastContactedAt: new Date(),
      contactCount: sql`${schema.discipleshipMemberships.contactCount} + 1`,
    })
    .where(eq(schema.discipleshipMemberships.id, input.membershipId));
}

/** One preset nudge per disciple per Lagos day; returns what to send. */
export async function sendDiscipleNudge(input: {
  leaderEnrollmentId: number;
  membershipId: number;
  nudgeKey: string;
  personalNote: string;
}) {
  const nudge = findDiscipleshipNudge(input.nudgeKey);
  if (!nudge) throw new DiscipleshipError("Choose an encouragement to send.");
  const membership = await requireLeaderMembership(input.leaderEnrollmentId, input.membershipId);

  const [claimed] = await db
    .insert(schema.notificationCheckpoints)
    .values({
      key: nudgeCheckpointKey(membership.membershipId, toLagosDateKey(new Date())),
      value: nudge.key,
    })
    .onConflictDoNothing()
    .returning({ key: schema.notificationCheckpoints.key });
  if (!claimed) {
    throw new DiscipleshipError(
      `You've already encouraged ${membership.firstName} today. Try again tomorrow.`,
    );
  }

  const message = input.personalNote ? `${nudge.text} ${input.personalNote}` : nudge.text;
  await recordContact({ membershipId: membership.membershipId, kind: "nudge", note: message });
  return { discipleUserId: membership.discipleUserId, message };
}

export async function logDiscipleContact(input: {
  leaderEnrollmentId: number;
  membershipId: number;
  kind: DiscipleshipManualContactKind | "whatsapp";
  note: string | null;
}) {
  const membership = await requireLeaderMembership(input.leaderEnrollmentId, input.membershipId);
  await recordContact({ membershipId: membership.membershipId, kind: input.kind, note: input.note });
}

// ─── Prayer requests ────────────────────────────────────────────────────────

/**
 * Open requests plus recently answered ones. The leader's list is limited to
 * current disciples, so leaving the group hides a disciple's requests.
 */
async function listPrayerRequests(input: {
  groupId: number;
  discipleEnrollmentId?: number;
}): Promise<DiscipleshipPrayerRequest[]> {
  const answeredSince = new Date(Date.now() - ANSWERED_PRAYER_WINDOW_DAYS * DAY_MS);
  const rows = await db
    .select({
      id: schema.discipleshipPrayerRequests.id,
      body: schema.discipleshipPrayerRequests.body,
      status: schema.discipleshipPrayerRequests.status,
      answerNote: schema.discipleshipPrayerRequests.answerNote,
      prayedAt: schema.discipleshipPrayerRequests.prayedAt,
      answeredAt: schema.discipleshipPrayerRequests.answeredAt,
      createdAt: schema.discipleshipPrayerRequests.createdAt,
      discipleEnrollmentId: schema.discipleshipPrayerRequests.discipleEnrollmentId,
      name: schema.sogpEnrollments.name,
      firstName: schema.sogpEnrollments.firstName,
    })
    .from(schema.discipleshipPrayerRequests)
    .innerJoin(
      schema.discipleshipMemberships,
      and(
        eq(
          schema.discipleshipMemberships.discipleEnrollmentId,
          schema.discipleshipPrayerRequests.discipleEnrollmentId,
        ),
        eq(schema.discipleshipMemberships.groupId, input.groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipPrayerRequests.discipleEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipPrayerRequests.groupId, input.groupId),
        input.discipleEnrollmentId
          ? eq(schema.discipleshipPrayerRequests.discipleEnrollmentId, input.discipleEnrollmentId)
          : undefined,
        or(
          eq(schema.discipleshipPrayerRequests.status, "open"),
          gte(schema.discipleshipPrayerRequests.answeredAt, answeredSince),
        ),
      ),
    )
    .orderBy(desc(schema.discipleshipPrayerRequests.createdAt))
    .limit(30);

  return rows.map((row) => ({
    id: row.id,
    discipleEnrollmentId: row.discipleEnrollmentId,
    discipleFirstName: firstNameOf(row.firstName || row.name),
    body: row.body,
    status: row.status,
    answerNote: row.answerNote,
    prayedAt: row.prayedAt?.toISOString() ?? null,
    answeredAt: row.answeredAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }));
}

function getGroupPrayerRequests(groupId: number) {
  return listPrayerRequests({ groupId });
}

async function getLeaderUserIdForGroup(groupId: number) {
  const [row] = await db
    .select({ userId: schema.sogpEnrollments.userId })
    .from(schema.discipleshipGroups)
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId),
    )
    .where(eq(schema.discipleshipGroups.id, groupId))
    .limit(1);
  return row?.userId ?? null;
}

export async function createPrayerRequest(input: {
  discipleEnrollmentId: number;
  body: string;
  /** The group it's shared in; the oldest group when not given. */
  groupId?: number;
}) {
  const membership = await getActiveMembership(input.discipleEnrollmentId, input.groupId);
  if (!membership) throw new DiscipleshipError("Join a discipleship group to share prayer requests.");
  await db.insert(schema.discipleshipPrayerRequests).values({
    groupId: membership.groupId,
    discipleEnrollmentId: input.discipleEnrollmentId,
    body: input.body,
  });
  return { leaderUserId: await getLeaderUserIdForGroup(membership.groupId) };
}

export async function markPrayerRequestPrayed(input: {
  leaderEnrollmentId: number;
  requestId: number;
}) {
  // The request must sit in an active group this leader runs, from a current disciple.
  const [row] = await db
    .select({ discipleUserId: schema.sogpEnrollments.userId })
    .from(schema.discipleshipPrayerRequests)
    .innerJoin(
      schema.discipleshipGroups,
      and(
        eq(schema.discipleshipGroups.id, schema.discipleshipPrayerRequests.groupId),
        eq(schema.discipleshipGroups.leaderEnrollmentId, input.leaderEnrollmentId),
        eq(schema.discipleshipGroups.status, "active"),
      ),
    )
    .innerJoin(
      schema.discipleshipMemberships,
      and(
        eq(
          schema.discipleshipMemberships.discipleEnrollmentId,
          schema.discipleshipPrayerRequests.discipleEnrollmentId,
        ),
        eq(
          schema.discipleshipMemberships.groupId,
          schema.discipleshipPrayerRequests.groupId,
        ),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipPrayerRequests.discipleEnrollmentId),
    )
    .where(eq(schema.discipleshipPrayerRequests.id, input.requestId))
    .limit(1);
  if (!row) throw new DiscipleshipError("This prayer request isn't available.");

  const [updated] = await db
    .update(schema.discipleshipPrayerRequests)
    .set({ prayedAt: new Date(), updatedAt: new Date() })
    .where(
      and(
        eq(schema.discipleshipPrayerRequests.id, input.requestId),
        isNull(schema.discipleshipPrayerRequests.prayedAt),
      ),
    )
    .returning({ id: schema.discipleshipPrayerRequests.id });
  // Only the first "prayed" notifies the disciple.
  return { discipleUserId: updated ? row.discipleUserId : null };
}

export async function markPrayerRequestAnswered(input: {
  discipleEnrollmentId: number;
  requestId: number;
  answerNote: string | null;
}) {
  const [updated] = await db
    .update(schema.discipleshipPrayerRequests)
    .set({
      status: "answered",
      answerNote: input.answerNote,
      answeredAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.discipleshipPrayerRequests.id, input.requestId),
        eq(schema.discipleshipPrayerRequests.discipleEnrollmentId, input.discipleEnrollmentId),
        eq(schema.discipleshipPrayerRequests.status, "open"),
      ),
    )
    .returning({ groupId: schema.discipleshipPrayerRequests.groupId });
  if (!updated) throw new DiscipleshipError("This prayer request isn't available.");

  const membership = await getActiveMembership(input.discipleEnrollmentId, updated.groupId);
  const stillInGroup = Boolean(membership);
  return { leaderUserId: stillInGroup ? await getLeaderUserIdForGroup(updated.groupId) : null };
}

export async function deletePrayerRequest(input: {
  discipleEnrollmentId: number;
  requestId: number;
}) {
  await db
    .delete(schema.discipleshipPrayerRequests)
    .where(
      and(
        eq(schema.discipleshipPrayerRequests.id, input.requestId),
        eq(schema.discipleshipPrayerRequests.discipleEnrollmentId, input.discipleEnrollmentId),
      ),
    );
}

// ─── Curriculum-aligned check-in suggestions ───────────────────────────────

/**
 * Suggestions from teachings released in the last week, for the cohort most
 * of the group is in (or the leader's own cohort for an empty group).
 */
async function getPromptSuggestions(groupId: number, leaderCohortId: number) {
  const cohortRows = await db
    .select({ cohortId: schema.sogpEnrollments.cohortId, n: count() })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipMemberships.discipleEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.groupId, groupId),
        eq(schema.discipleshipMemberships.status, "active"),
      ),
    )
    .groupBy(schema.sogpEnrollments.cohortId)
    .orderBy(desc(count()))
    .limit(1);
  const cohortId = cohortRows[0]?.cohortId ?? leaderCohortId;

  const now = new Date();
  const tracks = await db
    .select({
      title: schema.lessons.title,
      curriculumLevel: schema.sogpCohortTracks.curriculumLevel,
    })
    .from(schema.sogpCohortTracks)
    .innerJoin(schema.lessons, eq(schema.lessons.id, schema.sogpCohortTracks.lessonId))
    .where(
      and(
        eq(schema.sogpCohortTracks.cohortId, cohortId),
        lte(schema.sogpCohortTracks.releaseAt, now),
        gte(schema.sogpCohortTracks.releaseAt, new Date(now.getTime() - 7 * DAY_MS)),
      ),
    )
    .orderBy(desc(schema.sogpCohortTracks.releaseAt))
    .limit(2);

  const level = tracks[0]?.curriculumLevel;
  const levelTitle =
    level && level >= 1 && level <= 4
      ? (getSogpLevel(level as SogpCurriculumLevel)?.title ?? null)
      : null;
  return {
    levelTitle,
    suggestions: buildCurriculumPromptSuggestions({
      levelTitle,
      teachingTitles: tracks.map((track) => track.title),
    }),
  };
}

// ─── Daily cron: status alerts and Monday digest ────────────────────────────

/** Claims a checkpoint key; false when it was already used. */
async function claimCheckpoint(key: string, value: string) {
  const [claimed] = await db
    .insert(schema.notificationCheckpoints)
    .values({ key, value })
    .onConflictDoNothing()
    .returning({ key: schema.notificationCheckpoints.key });
  return Boolean(claimed);
}

/**
 * Runs from the daily SOGP cron. Alerts disciplers when a disciple slips into
 * (or recovers from) an at-risk / not-active status, and sends a weekly group
 * digest on Mondays. Checkpoints make re-runs on the same day no-ops.
 */
export async function runDiscipleshipCron(now = new Date()) {
  const dateKey = toLagosDateKey(now);
  const members = await db
    .select({
      membershipId: schema.discipleshipMemberships.id,
      groupId: schema.discipleshipMemberships.groupId,
      joinedAt: schema.discipleshipMemberships.joinedAt,
      lastKnownStatus: schema.discipleshipMemberships.lastKnownStatus,
      enrollmentId: schema.sogpEnrollments.id,
      cohortId: schema.sogpEnrollments.cohortId,
      enrollmentCreatedAt: schema.sogpEnrollments.createdAt,
      name: schema.sogpEnrollments.name,
      firstName: schema.sogpEnrollments.firstName,
    })
    .from(schema.discipleshipMemberships)
    .innerJoin(
      schema.discipleshipGroups,
      eq(schema.discipleshipGroups.id, schema.discipleshipMemberships.groupId),
    )
    .innerJoin(
      schema.sogpEnrollments,
      eq(schema.sogpEnrollments.id, schema.discipleshipMemberships.discipleEnrollmentId),
    )
    .where(
      and(
        eq(schema.discipleshipMemberships.status, "active"),
        eq(schema.discipleshipGroups.status, "active"),
      ),
    );
  if (members.length === 0) return { alerts: 0, digests: 0 };

  const groupIds = [...new Set(members.map((m) => m.groupId))];
  const [statuses, leaders] = await Promise.all([
    getStudentStatusesForEnrollments(
      members.map((m) => ({
        enrollmentId: m.enrollmentId,
        cohortId: m.cohortId,
        enrollmentCreatedAt: m.enrollmentCreatedAt,
      })),
    ),
    db
      .select({
        groupId: schema.discipleshipGroups.id,
        groupName: schema.discipleshipGroups.name,
        userId: schema.sogpEnrollments.userId,
      })
      .from(schema.discipleshipGroups)
      .innerJoin(
        schema.sogpEnrollments,
        eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId),
      )
      .where(inArray(schema.discipleshipGroups.id, groupIds)),
  ]);
  const leaderByGroup = new Map(leaders.map((row) => [row.groupId, row.userId]));
  const groupNameById = new Map(leaders.map((row) => [row.groupId, row.groupName]));
  // A leader with several groups in this run gets one digest each, named.
  const groupsInRunByLeader = new Map<string, number>();
  for (const row of leaders) {
    groupsInRunByLeader.set(row.userId, (groupsInRunByLeader.get(row.userId) ?? 0) + 1);
  }

  let alerts = 0;
  // One member at a time on purpose: each claims a checkpoint before notifying,
  // and a run over every member must not flood the shared pool.
  for (const member of members) {
    const status = statuses.get(member.enrollmentId);
    if (!status) continue;
    const leaderUserId = leaderByGroup.get(member.groupId);
    const alert = shouldAlertStatusChange(member.lastKnownStatus, status);

    if (alert && leaderUserId) {
      const claimed = await claimCheckpoint(
        `discipleship-alert:${member.membershipId}:${dateKey}`,
        `${alert}:${status}`,
      );
      if (claimed) {
        const firstName = firstNameOf(member.firstName || member.name);
        const message = buildStatusAlertBody(firstName, status, alert);
        await notifyDiscipleship({
          kind: "discipleship_alert",
          recipientUserIds: [leaderUserId],
          actorUserId: null,
          actorFirstName: firstName,
          payload: { message },
        }).catch((error) => console.error("Discipleship alert failed:", error));
        alerts += 1;
      }
    }

    if (member.lastKnownStatus !== status) {
      await db
        .update(schema.discipleshipMemberships)
        .set({ lastKnownStatus: status })
        .where(eq(schema.discipleshipMemberships.id, member.membershipId));
    }
  }

  let digests = 0;
  if (isDigestDay(now)) {
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const [prompts, responses, prayerCounts] = await Promise.all([
      db
        .select({
          id: schema.discipleshipPrompts.id,
          groupId: schema.discipleshipPrompts.groupId,
          createdAt: schema.discipleshipPrompts.createdAt,
        })
        .from(schema.discipleshipPrompts)
        .where(
          and(
            inArray(schema.discipleshipPrompts.groupId, groupIds),
            gte(schema.discipleshipPrompts.createdAt, weekAgo),
          ),
        ),
      db
        .select({
          promptId: schema.discipleshipPromptResponses.promptId,
          enrollmentId: schema.discipleshipPromptResponses.discipleEnrollmentId,
        })
        .from(schema.discipleshipPromptResponses)
        .innerJoin(
          schema.discipleshipPrompts,
          eq(schema.discipleshipPrompts.id, schema.discipleshipPromptResponses.promptId),
        )
        .where(
          and(
            inArray(schema.discipleshipPrompts.groupId, groupIds),
            gte(schema.discipleshipPrompts.createdAt, weekAgo),
          ),
        ),
      db
        .select({ groupId: schema.discipleshipPrayerRequests.groupId, n: count() })
        .from(schema.discipleshipPrayerRequests)
        .where(
          and(
            inArray(schema.discipleshipPrayerRequests.groupId, groupIds),
            eq(schema.discipleshipPrayerRequests.status, "open"),
          ),
        )
        .groupBy(schema.discipleshipPrayerRequests.groupId),
    ]);
    const answered = new Set(responses.map((r) => `${r.promptId}:${r.enrollmentId}`));
    const openPrayerByGroup = new Map(prayerCounts.map((row) => [row.groupId, row.n]));

    // One group at a time on purpose: each claims its checkpoint before sending,
    // and a run over every group must not flood the shared pool.
    for (const groupId of groupIds) {
      const leaderUserId = leaderByGroup.get(groupId);
      if (!leaderUserId) continue;
      const groupMembers = members.filter((m) => m.groupId === groupId);
      // A check-in answer is outstanding for each current member who was in the
      // group when it was sent and hasn't answered yet.
      const unansweredCheckIns = prompts
        .filter((prompt) => prompt.groupId === groupId)
        .reduce(
          (total, prompt) =>
            total +
            groupMembers.filter(
              (m) => m.joinedAt <= prompt.createdAt && !answered.has(`${prompt.id}:${m.enrollmentId}`),
            ).length,
          0,
        );
      const digest = buildWeeklyDigest({
        statuses: groupMembers.map((m) => statuses.get(m.enrollmentId) ?? null),
        unansweredCheckIns,
        openPrayerRequests: openPrayerByGroup.get(groupId) ?? 0,
        groupName:
          (groupsInRunByLeader.get(leaderUserId) ?? 0) > 1
            ? (groupNameById.get(groupId) ?? null)
            : null,
      });
      if (!digest) continue;
      if (!(await claimCheckpoint(`discipleship-digest:${groupId}:${dateKey}`, "sent"))) continue;

      await notifyDiscipleship({
        kind: "discipleship_digest",
        recipientUserIds: [leaderUserId],
        actorUserId: null,
        actorFirstName: "",
        payload: { message: digest.body },
      }).catch((error) => console.error("Discipleship digest failed:", error));
      digests += 1;
    }
  }

  return { alerts, digests };
}

export type HomeDiscipleshipSummary =
  | { kind: "member"; groupName: string; leaderFirstName: string }
  | { kind: "leader"; groups: number; disciples: number }
  | { kind: "none" };

/**
 * The You home's group tile. Read-only on purpose: unlike
 * `getDiscipleshipDashboard` it never creates the default group, and it
 * returns names and counts only.
 */
export async function getHomeDiscipleshipSummary(userId: string): Promise<HomeDiscipleshipSummary> {
  const [enrollment] = await db
    .select({ id: schema.sogpEnrollments.id })
    .from(schema.sogpEnrollments)
    .where(eq(schema.sogpEnrollments.userId, userId))
    .orderBy(desc(schema.sogpEnrollments.createdAt))
    .limit(1);
  if (!enrollment) return { kind: "none" };

  const [[membership], led] = await Promise.all([
    db
      .select({
        groupName: schema.discipleshipGroups.name,
        leaderName: schema.sogpEnrollments.name,
        leaderFirstName: schema.sogpEnrollments.firstName,
      })
      .from(schema.discipleshipMemberships)
      .innerJoin(schema.discipleshipGroups, eq(schema.discipleshipGroups.id, schema.discipleshipMemberships.groupId))
      .innerJoin(schema.sogpEnrollments, eq(schema.sogpEnrollments.id, schema.discipleshipGroups.leaderEnrollmentId))
      .where(
        and(
          eq(schema.discipleshipMemberships.discipleEnrollmentId, enrollment.id),
          eq(schema.discipleshipMemberships.status, "active"),
          eq(schema.discipleshipGroups.status, "active"),
        ),
      )
      .limit(1),
    listLedGroups(enrollment.id),
  ]);
  if (membership) {
    return {
      kind: "member",
      groupName: membership.groupName,
      leaderFirstName: firstNameOf(membership.leaderFirstName || membership.leaderName),
    };
  }
  if (!led.length) return { kind: "none" };
  const counts = await countActiveMembersByGroup(led.map((group) => group.id));
  const disciples = [...counts.values()].reduce((total, n) => total + n, 0);
  return disciples > 0 ? { kind: "leader", groups: led.length, disciples } : { kind: "none" };
}
