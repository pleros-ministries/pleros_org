import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";

import { db } from "@/lib/db";
import { deriveSogpLearnerState } from "@/lib/sogp/status";
import { normalizeSogpAssessmentPolicy } from "@/lib/sogp/assessment";
import { toLagosDateKey } from "@/lib/sogp/formation-progress";
import { summarizeSogpLevels } from "@/lib/sogp/progression";
import { canAccessSogpDay } from "@/lib/sogp/day-access";
import { sogpLearningWritesEnabled } from "./sogp-learning-gate";
import type { SogpCurriculumLevel } from "@/lib/sogp/curriculum";
import type {
  SogpDashboardData,
  SogpEnrollmentCreateInput,
} from "@/lib/sogp/types";
import type { SogpEnrollmentValues } from "@/lib/sogp/enrollment";
import type { SogpOtpPurpose } from "@/lib/sogp/enrollment-auth";
import { DEFAULT_DISCIPLESHIP_GROUP_NAME, generateInviteCode } from "@/lib/sogp/discipleship";

import * as schema from "../schema";

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

async function ensureDefaultSogpGroup(enrollmentId: number) {
  const [existing] = await db.select({ id: schema.discipleshipGroups.id })
    .from(schema.discipleshipGroups)
    .where(and(
      eq(schema.discipleshipGroups.leaderEnrollmentId, enrollmentId),
      eq(schema.discipleshipGroups.isDefault, true),
    ))
    .limit(1);
  if (existing) return;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await db.insert(schema.discipleshipGroups).values({
      leaderEnrollmentId: enrollmentId,
      name: DEFAULT_DISCIPLESHIP_GROUP_NAME,
      inviteCode: generateInviteCode(),
      isDefault: true,
    }).onConflictDoNothing();
    const [created] = await db.select({ id: schema.discipleshipGroups.id })
      .from(schema.discipleshipGroups)
      .where(and(
        eq(schema.discipleshipGroups.leaderEnrollmentId, enrollmentId),
        eq(schema.discipleshipGroups.isDefault, true),
      ))
      .limit(1);
    if (created) return;
  }
  throw new Error("Could not create the default SOGP discipleship group.");
}

export async function getOpenSogpCohort() {
  const [cohort] = await db
    .select()
    .from(schema.sogpCohorts)
    .where(
      and(
        inArray(schema.sogpCohorts.status, [
          "enrollment_open",
          "preparing",
        ]),
        or(
          isNull(schema.sogpCohorts.enrollmentClosesAt),
          gt(schema.sogpCohorts.enrollmentClosesAt, new Date()),
        ),
      ),
    )
    .orderBy(asc(schema.sogpCohorts.startsAt))
    .limit(1);

  return cohort ?? null;
}

export async function getSogpCohortBySlug(slug: string) {
  return (
    (await db.query.sogpCohorts.findFirst({
      where: (cohort, { eq: equal }) => equal(cohort.slug, slug),
    })) ?? null
  );
}

export async function getSogpCohortById(id: number) {
  return (
    (await db.query.sogpCohorts.findFirst({
      where: (cohort, { eq: equal }) => equal(cohort.id, id),
    })) ?? null
  );
}

export async function getSogpEnrollmentByUserId(userId: string) {
  const [enrollment] = await db
    .select()
    .from(schema.sogpEnrollments)
    .where(eq(schema.sogpEnrollments.userId, userId))
    .orderBy(desc(schema.sogpEnrollments.createdAt))
    .limit(1);

  return enrollment ?? null;
}

export async function getSogpEnrollmentByEmail(email: string) {
  const [enrollment] = await db
    .select()
    .from(schema.sogpEnrollments)
    .where(eq(schema.sogpEnrollments.email, email.trim().toLowerCase()))
    .limit(1);

  return enrollment ?? null;
}

/**
 * All of a user's enrollments (any cohort), newest first, each joined to its
 * cohort. Used to gate the "join another cohort" opt-in: that decision needs
 * every enrollment's cohort status, not just the most recent one.
 */
export async function getSogpEnrollmentsWithCohortByUserId(userId: string) {
  return db
    .select({ enrollment: schema.sogpEnrollments, cohort: schema.sogpCohorts })
    .from(schema.sogpEnrollments)
    .innerJoin(
      schema.sogpCohorts,
      eq(schema.sogpEnrollments.cohortId, schema.sogpCohorts.id),
    )
    .where(eq(schema.sogpEnrollments.userId, userId))
    .orderBy(desc(schema.sogpEnrollments.createdAt));
}

export async function upsertSogpEnrollment(input: SogpEnrollmentCreateInput) {
  const now = new Date();
  const whatsappOptedInAt = input.whatsappConsent ? now : null;
  const [enrollment] = await db
    .insert(schema.sogpEnrollments)
    .values({
      ...input,
      reason: input.reason || null,
      utmSource: input.utmSource || null,
      utmMedium: input.utmMedium || null,
      utmCampaign: input.utmCampaign || null,
      utmContent: input.utmContent || null,
      utmTerm: input.utmTerm || null,
      whatsappOptedInAt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        schema.sogpEnrollments.cohortId,
        schema.sogpEnrollments.userId,
      ],
      set: {
        firstName: input.firstName,
        lastName: input.lastName,
        name: input.name,
        email: input.email,
        phone: input.phone,
        countryCode: input.countryCode,
        country: input.country,
        region: input.region,
        birthYear: input.birthYear ?? null,
        gender: input.gender ?? null,
        referralSource: input.referralSource,
        whatsappConsent: input.whatsappConsent,
        whatsappOptedInAt,
        reason: input.reason || null,
        utmSource: input.utmSource || null,
        utmMedium: input.utmMedium || null,
        utmCampaign: input.utmCampaign || null,
        utmContent: input.utmContent || null,
        utmTerm: input.utmTerm || null,
        updatedAt: now,
      },
    })
    .returning();

  if (!enrollment) throw new Error("SOGP enrolment could not be saved.");
  await ensureDefaultSogpGroup(enrollment.id);
  return enrollment;
}

export async function createPendingSogpEnrollment(input: {
  flowTokenHash: string;
  cohortId: number;
  email: string;
  payload: SogpEnrollmentValues;
  authUserId: string | null;
  otpPurpose: SogpOtpPurpose;
  expiresAt: Date;
}) {
  const [pending] = await db
    .insert(schema.sogpPendingEnrollments)
    .values(input)
    .returning();

  if (!pending) throw new Error("Pending SOGP enrolment could not be created.");
  return pending;
}

export async function getPendingSogpEnrollmentByTokenHash(tokenHash: string) {
  return (
    (await db.query.sogpPendingEnrollments.findFirst({
      where: (pending, { eq: equal }) =>
        equal(pending.flowTokenHash, tokenHash),
    })) ?? null
  );
}

export async function getLatestPendingSogpEnrollmentByEmail(email: string) {
  const [pending] = await db
    .select()
    .from(schema.sogpPendingEnrollments)
    .where(eq(schema.sogpPendingEnrollments.email, email.trim().toLowerCase()))
    .orderBy(desc(schema.sogpPendingEnrollments.createdAt))
    .limit(1);

  return pending ?? null;
}

export async function recordPendingSogpCodeSent(id: number, sentAt = new Date()) {
  await db
    .update(schema.sogpPendingEnrollments)
    .set({
      codeSentAt: sentAt,
      codeSendCount: sql`${schema.sogpPendingEnrollments.codeSendCount} + 1`,
      updatedAt: sentAt,
    })
    .where(eq(schema.sogpPendingEnrollments.id, id));
}

export async function markPendingSogpVerified(id: number, verifiedAt = new Date()) {
  await db
    .update(schema.sogpPendingEnrollments)
    .set({ verifiedAt, updatedAt: verifiedAt })
    .where(eq(schema.sogpPendingEnrollments.id, id));
}

export async function markPendingSogpCompleted(id: number, completedAt = new Date()) {
  await db
    .update(schema.sogpPendingEnrollments)
    .set({ completedAt, updatedAt: completedAt })
    .where(eq(schema.sogpPendingEnrollments.id, id));
}

export async function deleteExpiredPendingSogpEnrollments(now = new Date()) {
  await db
    .delete(schema.sogpPendingEnrollments)
    .where(lt(schema.sogpPendingEnrollments.expiresAt, now));
}

export async function storeSogpTelegramLinkTokenHash(
  enrollmentId: number,
  tokenHash: string,
) {
  await db
    .update(schema.sogpEnrollments)
    .set({ telegramLinkTokenHash: tokenHash, updatedAt: new Date() })
    .where(eq(schema.sogpEnrollments.id, enrollmentId));
}

export async function linkSogpTelegramIdentity(input: {
  tokenHash: string;
  telegramUserId: string;
  telegramChatId: string;
}) {
  const [enrollment] = await db
    .update(schema.sogpEnrollments)
    .set({
      telegramUserId: input.telegramUserId,
      telegramChatId: input.telegramChatId,
      telegramLinkedAt: new Date(),
      telegramLinkTokenHash: null,
      updatedAt: new Date(),
    })
    .where(
      eq(schema.sogpEnrollments.telegramLinkTokenHash, input.tokenHash),
    )
    .returning();

  return enrollment ?? null;
}

function normalizeLearnerCohortStatus(
  status: (typeof schema.sogpCohorts.$inferSelect)["status"],
) {
  if (status === "active" || status === "completed") return status;
  return "preparing" as const;
}

export async function getSogpDashboardData(
  userId: string,
): Promise<SogpDashboardData | null> {
  const [row] = await db
    .select({
      enrollment: schema.sogpEnrollments,
      cohort: schema.sogpCohorts,
    })
    .from(schema.sogpEnrollments)
    .innerJoin(
      schema.sogpCohorts,
      eq(schema.sogpEnrollments.cohortId, schema.sogpCohorts.id),
    )
    .where(eq(schema.sogpEnrollments.userId, userId))
    .orderBy(desc(schema.sogpEnrollments.createdAt))
    .limit(1);

  if (!row) return null;

  const [
    trackRows,
    liveClasses,
    attendanceRows,
    prayerRows,
    certificate,
    rewards,
    preparationRows,
  ] =
    await Promise.all([
      db
        .select({
          track: schema.sogpCohortTracks,
          // Every column but the notes body: notes are 20–50 KB a lesson and
          // only the open lesson needs them (getSogpDayData loads that one).
          // Selecting them here made each dashboard read ~780 KB and ~5 s.
          lesson: {
            id: schema.lessons.id,
            levelId: schema.lessons.levelId,
            lessonNumber: schema.lessons.lessonNumber,
            title: schema.lessons.title,
            audioUrl: schema.lessons.audioUrl,
            responsePrompt: schema.lessons.responsePrompt,
            status: schema.lessons.status,
          },
          progress: schema.studentProgress,
        })
        .from(schema.sogpCohortTracks)
        .innerJoin(
          schema.lessons,
          eq(schema.sogpCohortTracks.lessonId, schema.lessons.id),
        )
        .leftJoin(
          schema.studentProgress,
          and(
            eq(schema.studentProgress.lessonId, schema.lessons.id),
            eq(schema.studentProgress.userId, userId),
          ),
        )
        .where(eq(schema.sogpCohortTracks.cohortId, row.cohort.id))
        .orderBy(asc(schema.sogpCohortTracks.curriculumOrder)),
      db
        .select()
        .from(schema.sogpLiveClasses)
        .where(eq(schema.sogpLiveClasses.cohortId, row.cohort.id))
        .orderBy(asc(schema.sogpLiveClasses.startsAt)),
      db
        .select({ count: count() })
        .from(schema.sogpLiveClassAttendance)
        .innerJoin(
          schema.sogpLiveClasses,
          eq(
            schema.sogpLiveClassAttendance.liveClassId,
            schema.sogpLiveClasses.id,
          ),
        )
        .where(
          and(
            eq(schema.sogpLiveClassAttendance.userId, userId),
            eq(schema.sogpLiveClasses.cohortId, row.cohort.id),
          ),
        ),
      db
        .select({ count: count() })
        .from(schema.prayerWatchAttendance)
        .where(
          and(
            eq(schema.prayerWatchAttendance.userId, userId),
            eq(schema.prayerWatchAttendance.session, "morning"),
            gte(
              schema.prayerWatchAttendance.attendedDate,
              dateKey(row.cohort.startsAt),
            ),
            lte(
              schema.prayerWatchAttendance.attendedDate,
              dateKey(row.cohort.endsAt),
            ),
          ),
        ),
      db.query.sogpCertificates.findFirst({
        where: (item, { eq: equal }) =>
          equal(item.enrollmentId, row.enrollment.id),
      }),
      db
        .select()
        .from(schema.sogpRewardGrants)
        .where(eq(schema.sogpRewardGrants.enrollmentId, row.enrollment.id))
        .orderBy(asc(schema.sogpRewardGrants.grantedAt)),
      db
        .select({
          day: schema.sogpPreparationDays,
          resource: schema.sogpPreparationResources,
        })
        .from(schema.sogpPreparationDays)
        .leftJoin(
          schema.sogpPreparationResources,
          eq(
            schema.sogpPreparationResources.preparationDayId,
            schema.sogpPreparationDays.id,
          ),
        )
        .where(
          and(
            eq(schema.sogpPreparationDays.cohortId, row.cohort.id),
            eq(schema.sogpPreparationDays.status, "published"),
            lte(
              schema.sogpPreparationDays.publishDate,
              toLagosDateKey(new Date()),
            ),
          ),
        )
        .orderBy(
          desc(schema.sogpPreparationDays.publishDate),
          asc(schema.sogpPreparationResources.sortOrder),
        ),
    ]);

  const now = new Date();
  const levelSummaries = summarizeSogpLevels({
    tracks: trackRows.map(({ track, lesson, progress }) => ({
      curriculumLevel: track.curriculumLevel,
      assessmentComplete:
        (progress?.quizPassed ?? false) &&
        (!lesson.responsePrompt || (progress?.writtenApproved ?? false)),
    })),
    startsAt: row.cohort.startsAt,
    now,
  });

  // Teaching unlocks a week at a time, not day by day: use the earliest
  // release date within each track's week rather than its own release date,
  // so the rest of that week opens as soon as the week starts.
  const weekReleaseAt = new Map<number, Date>();
  for (const { track } of trackRows) {
    const current = weekReleaseAt.get(track.weekNumber);
    if (!current || track.releaseAt < current) {
      weekReleaseAt.set(track.weekNumber, track.releaseAt);
    }
  }

  const tracks = trackRows.map(({ track, lesson, progress }) => {
    const normalizedProgress = {
      audioListened: progress?.audioListened ?? false,
      audioListenedAt: progress?.audioListenedAt ?? null,
      notesRead: progress?.notesRead ?? false,
      quizPassed: progress?.quizPassed ?? false,
      writtenApproved: progress?.writtenApproved ?? false,
    };
    const curriculumLevel = track.curriculumLevel as SogpCurriculumLevel;
    const previousLevelComplete =
      curriculumLevel === 1 ||
      levelSummaries.find((level) => level.level === curriculumLevel - 1)
        ?.status === "complete";
    const accessible = canAccessSogpDay({
      learnerState: deriveSogpLearnerState({ cohortStatus: normalizeLearnerCohortStatus(row.cohort.status),enrollmentStatus: row.enrollment.status }),
      immediateStart: sogpLearningWritesEnabled(),
      lessonStatus: lesson.status,
      releaseAt: weekReleaseAt.get(track.weekNumber)!,
      curriculumLevel,
      previousLevelComplete,
      now,
    });
    return {
      id: track.id,
      dayNumber: track.dayNumber,
      weekNumber: track.weekNumber,
      curriculumLevel: track.curriculumLevel,
      curriculumOrder: track.curriculumOrder,
      isRequired: track.isRequired,
      liveSessionNumber: track.liveSessionNumber,
      releaseAt: track.releaseAt,
      lesson: {
        id: lesson.id,
        levelId: lesson.levelId,
        lessonNumber: lesson.lessonNumber,
        title: lesson.title,
        audioUrl: lesson.audioUrl,
        notesContent: null as string | null,
        responsePrompt: lesson.responsePrompt,
        status: lesson.status,
      },
      progress: normalizedProgress,
      completed: Object.values(normalizedProgress).every(Boolean),
      accessible,
    };
  });

  return {
    enrollment: {
      id: row.enrollment.id,
      userId: row.enrollment.userId,
      name: row.enrollment.name,
      firstName: row.enrollment.firstName,
      lastName: row.enrollment.lastName,
      email: row.enrollment.email,
      phone: row.enrollment.phone,
      countryCode: row.enrollment.countryCode,
      country: row.enrollment.country,
      region: row.enrollment.region,
      status: row.enrollment.status,
      telegramLinkedAt: row.enrollment.telegramLinkedAt,
    },
    cohort: {
      id: row.cohort.id,
      slug: row.cohort.slug,
      title: row.cohort.title,
      status: row.cohort.status,
      startsAt: row.cohort.startsAt,
      endsAt: row.cohort.endsAt,
      preparationStartsAt: row.cohort.preparationStartsAt,
      telegramChannelUrl: row.cohort.telegramChannelUrl,
      telegramDiscussionUrl: row.cohort.telegramDiscussionUrl,
      telegramBotUsername: row.cohort.telegramBotUsername,
      assessmentPolicy: normalizeSogpAssessmentPolicy(
        row.cohort.assessmentPolicy,
      ),
    },
    learnerState: deriveSogpLearnerState({
      cohortStatus: normalizeLearnerCohortStatus(row.cohort.status),
      enrollmentStatus: row.enrollment.status,
    }),
    tracks,
    liveClasses,
    prayerDaysAttended: prayerRows[0]?.count ?? 0,
    liveClassesAttended: attendanceRows[0]?.count ?? 0,
    certificate: certificate
      ? {
          verificationCode: certificate.verificationCode,
          issuedAt: certificate.issuedAt,
          revokedAt: certificate.revokedAt,
        }
      : null,
    rewards: rewards.map((reward) => ({
      rewardKey: reward.rewardKey,
      label: reward.label,
      grantedAt: reward.grantedAt,
    })),
    preparationDays: Array.from(
      preparationRows.reduce((days, row) => {
        const current = days.get(row.day.id) ?? {
          id: row.day.id,
          cohortId: row.day.cohortId,
          publishDate: row.day.publishDate,
          countdownLabel: row.day.countdownLabel,
          introduction: row.day.introduction,
          status: row.day.status,
          resources: [],
        };
        if (row.resource) {
          current.resources.push({
            id: row.resource.id,
            type: row.resource.type,
            title: row.resource.title,
            description: row.resource.description,
            url: row.resource.url,
            sortOrder: row.resource.sortOrder,
          });
        }
        days.set(row.day.id, current);
        return days;
      }, new Map<number, SogpDashboardData["preparationDays"][number]>()),
    ).map(([, day]) => day),
  };
}

export async function getSogpDayData(userId: string, dayNumber: number) {
  const dashboard = await getSogpDashboardData(userId);
  if (!dashboard) return null;
  const found = dashboard.tracks.find((item) => item.dayNumber === dayNumber);
  if (!found) return null;
  const [notes] = await db
    .select({ notesContent: schema.lessons.notesContent })
    .from(schema.lessons)
    .where(eq(schema.lessons.id, found.lesson.id))
    .limit(1);
  const track = { ...found, lesson: { ...found.lesson, notesContent: notes?.notesContent ?? null } };

  return {
    dashboard,
    track,
    previousDay: dashboard.tracks.find(
      (item) => item.dayNumber === dayNumber - 1,
    ) ?? null,
    nextDay:
      dashboard.tracks.find((item) => item.dayNumber === dayNumber + 1) ?? null,
  };
}

export async function getAdminSogpData() {
  const [
    cohorts,
    enrollments,
    tracks,
    liveClasses,
    certificates,
    preparationRows,
    orientationSurveys,
  ] =
    await Promise.all([
      db.select().from(schema.sogpCohorts).orderBy(desc(schema.sogpCohorts.startsAt)),
      db.select().from(schema.sogpEnrollments).orderBy(desc(schema.sogpEnrollments.createdAt)),
      db
        .select({ track: schema.sogpCohortTracks, lesson: schema.lessons })
        .from(schema.sogpCohortTracks)
        .innerJoin(
          schema.lessons,
          eq(schema.sogpCohortTracks.lessonId, schema.lessons.id),
        )
        .orderBy(asc(schema.sogpCohortTracks.curriculumOrder)),
      db.select().from(schema.sogpLiveClasses).orderBy(asc(schema.sogpLiveClasses.startsAt)),
      db.select().from(schema.sogpCertificates).orderBy(desc(schema.sogpCertificates.issuedAt)),
      db
        .select({
          day: schema.sogpPreparationDays,
          resource: schema.sogpPreparationResources,
        })
        .from(schema.sogpPreparationDays)
        .leftJoin(
          schema.sogpPreparationResources,
          eq(
            schema.sogpPreparationResources.preparationDayId,
            schema.sogpPreparationDays.id,
          ),
        )
        .orderBy(
          desc(schema.sogpPreparationDays.publishDate),
          asc(schema.sogpPreparationResources.sortOrder),
        ),
      db
        .select()
        .from(schema.sogpOrientationSurveys)
        .orderBy(desc(schema.sogpOrientationSurveys.createdAt)),
    ]);

  const preparationDays = Array.from(
    preparationRows.reduce((days, row) => {
      const current = days.get(row.day.id) ?? {
        ...row.day,
        resources: [] as Array<typeof schema.sogpPreparationResources.$inferSelect>,
      };
      if (row.resource) current.resources.push(row.resource);
      days.set(row.day.id, current);
      return days;
    }, new Map<number, (typeof schema.sogpPreparationDays.$inferSelect) & { resources: Array<typeof schema.sogpPreparationResources.$inferSelect> }>()),
  ).map(([, day]) => day);

  return {
    cohorts,
    enrollments,
    tracks,
    liveClasses,
    certificates,
    preparationDays,
    orientationSurveys,
  };
}
