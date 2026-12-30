import {
  pgTable,
  pgView,
  check,
  primaryKey,
  foreignKey,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
  serial,
  bigint,
  uniqueIndex,
  index,
  pgEnum,
  date,
  time,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { SogpEnrollmentValues } from "../sogp/enrollment";
import type { SogpAssessmentPolicy } from "../sogp/types";

export const userRoleEnum = pgEnum("user_role", [
  "super_admin",
  "admin",
  "instructor",
  "student",
  "pastor",
]);

export const lessonStatusEnum = pgEnum("lesson_status", [
  "draft",
  "published",
]);

export const questionTypeEnum = pgEnum("question_type", [
  "multiple_choice",
  "short_text",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "draft",
  "submitted",
  "approved",
  "needs_revision",
]);

export const qaStatusEnum = pgEnum("qa_status", [
  "open",
  "answered",
  "closed",
]);

export const qaAuthorRoleEnum = pgEnum("qa_author_role", [
  "student",
  "instructor",
  "admin",
  "super_admin",
]);

export const contactSubmissionStatusEnum = pgEnum("contact_submission_status", [
  "new",
  "read",
  "resolved",
]);

export const sogpCohortStatusEnum = pgEnum("sogp_cohort_status", [
  "draft",
  "enrollment_open",
  "preparing",
  "active",
  "completed",
  "archived",
]);

// Whether an enrollee belongs to Fullness of Christ Church; set by admins.
// Null on the column means "not set yet".
export const sogpFullnessMembershipEnum = pgEnum("sogp_fullness_membership", [
  "fullness",
  "non_fullness",
]);

// A staff offer to move an enrolment into another cohort: asked, then either
// declined or moved. Moving directly skips straight to "moved".
export const sogpCohortTransferStatusEnum = pgEnum("sogp_cohort_transfer_status", [
  "asked",
  "declined",
  "moved",
]);

export const sogpEnrollmentStatusEnum = pgEnum("sogp_enrollment_status", [
  "enrolled",
  "preparing",
  "active",
  "carryover",
  "completed",
  "withdrawn",
]);

export const sogpOrientationReasonEnum = pgEnum("sogp_orientation_reason", [
  "faith_answers",
  "gods_purpose",
  "spiritual_growth_freedom",
  "divine_healing",
  "ministry_supernatural_empowerment",
  "wisdom_career_business_finance",
  "stronger_walk_fulfilling_purpose",
]);

export const sogpSetupOtpPurposeEnum = pgEnum("sogp_setup_otp_purpose", [
  "email_verification",
  "sign_in",
]);

export const sogpLiveClassStatusEnum = pgEnum("sogp_live_class_status", [
  "scheduled",
  "live",
  "completed",
  "cancelled",
]);

export const sogpPreparationStatusEnum = pgEnum("sogp_preparation_status", [
  "draft",
  "published",
]);

export const sogpPreparationResourceTypeEnum = pgEnum(
  "sogp_preparation_resource_type",
  ["teaching", "podcast", "video", "reading", "gift", "announcement"],
);

export const sogpReviewCompletionSourceEnum = pgEnum(
  "sogp_review_completion_source",
  ["live", "recording"],
);

export const prayerWatchSessionEnum = pgEnum("prayer_watch_session", [
  "unspecified",
  "morning",
  "afternoon",
  "evening",
]);

export const unitStatusEnum = pgEnum("unit_status", ["active", "archived"]);

export const unitMemberRoleEnum = pgEnum("unit_member_role", [
  "member",
  "leader",
]);

export const communityPostScopeEnum = pgEnum("community_post_scope", [
  "global",
  "unit",
  "discipleship",
  "group",
]);

export const communityGroupPrivacyEnum = pgEnum("community_group_privacy", [
  "public",
  "private",
]);

export const communityGroupRoleEnum = pgEnum("community_group_role", [
  "owner",
  "moderator",
  "member",
]);

/** `pending` is a request to join a private group; `banned` blocks rejoining. */
export const communityGroupMemberStatusEnum = pgEnum(
  "community_group_member_status",
  ["active", "pending", "banned"],
);

export const communityPostAuthorKindEnum = pgEnum(
  "community_post_author_kind",
  ["ministry", "leader", "member"],
);

export const communityPostStatusEnum = pgEnum("community_post_status", [
  "published",
  "hidden",
  "removed",
]);

/** `official` = ministry/leader announcement; `discussion` = raised by any member. */
export const communityPostKindEnum = pgEnum("community_post_kind", [
  "official",
  "discussion",
]);

/** Also used by community_post_comments.status and dm_messages.status. */
export const communityMessageStatusEnum = pgEnum("community_message_status", [
  "visible",
  "hidden",
  "removed",
]);

export const contentFlagTargetEnum = pgEnum("content_flag_target", [
  "post",
  "thread",
  "message",
  "comment",
]);

export const contentFlagStatusEnum = pgEnum("content_flag_status", [
  "open",
  "actioned",
  "dismissed",
]);

export const communityNotificationKindEnum = pgEnum(
  "community_notification_kind",
  [
    "official_post",
    "thread_reply",
    "message_reply",
    "post_comment",
    "comment_reply",
    "made_leader",
    "flag_resolved",
    "leader_nudge",
  "daily_report_reminder",
    "discipleship_joined",
    "discipleship_prompt",
    "discipleship_response",
    "discipleship_reply",
    "discipleship_nudge",
    "discipleship_alert",
    "discipleship_digest",
    "discipleship_prayer_request",
    "discipleship_prayed",
    "discipleship_prayer_answered",
    "discipleship_post",
    "discipleship_question",
    "discipleship_question_reply",
    "group_join_request",
    "group_join_approved",
    "pleros_reply",
    // Follow-up handover (18 October): the new owner, then the learner.
    "enrollee_handed_over",
    "follow_up_changed",
    // Church units (19 October, migration 0067): workers added to or moved into a leader's unit.
    "unit_workers_added",
    // Groups as oversight (20 October, migration 0070): you were invited into a group.
    "group_invitation",
    // Report seen (Pastor, 29 December, migration 0091): your overseer has seen a day's report.
    "daily_report_seen",
  ],
);

/** `archived` is an admin pause; `closed` is the leader ending their own group. */
export const discipleshipGroupStatusEnum = pgEnum("discipleship_group_status", [
  "active",
  "archived",
  "closed",
]);

export const discipleshipMembershipStatusEnum = pgEnum(
  "discipleship_membership_status",
  ["active", "left", "removed"],
);

export const discipleshipContactKindEnum = pgEnum("discipleship_contact_kind", [
  "nudge",
  "whatsapp",
  "call",
  "visit",
  "message",
  "note",
]);

export const discipleshipPrayerStatusEnum = pgEnum("discipleship_prayer_status", [
  "open",
  "answered",
]);

/**
 * What a member logs in their daily ministry report. `follow_up` is shown as
 * discipleship; `church_service` and `other` are no longer offered but stay
 * so older rows remain valid.
 */
export const ministryActivityKindEnum = pgEnum("ministry_activity_kind", [
  "outreach",
  "teaching_meeting",
  "prayer_meeting",
  "follow_up",
  "church_service",
  "other",
  /** Drawn from the day's evangelism and discipleship (migration 0075). */
  "outreach_meeting",
]);

/** How an outreach reached people. */
export const outreachModeEnum = pgEnum("outreach_mode", ["online", "offline", "both"]);

export const contactSalvationStatusEnum = pgEnum("contact_salvation_status", [
  "unknown",
  "not_saved",
  "saved",
  "believer",
]);

export const contactDiscipleshipStatusEnum = pgEnum("contact_discipleship_status", [
  "not_started",
  "following_up",
  "in_discipleship",
  "in_sogp",
  "in_church",
  "lost_contact",
]);

/** One touch with a person met in ministry; `met` belongs to the outreach they were met at. */
export const contactInteractionKindEnum = pgEnum("contact_interaction_kind", [
  "met",
  "follow_up",
  "call",
  "whatsapp",
  "visit",
  "message",
  "other",
]);

// ─── Welcome pack leads ─────────────────────────────────────────────────────

export const welcomePackLeads = pgTable(
  "welcome_pack_leads",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name"),
    source: text("source").notNull().default("welcome"),
    mainAccessGranted: boolean("main_access_granted").notNull().default(true),
    extraGiftsUnlocked: boolean("extra_gifts_unlocked").notNull().default(false),
    sharedConfirmedAt: timestamp("shared_confirmed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("welcome_pack_leads_email_idx").on(t.email),
    index("welcome_pack_leads_created_at_idx").on(t.createdAt),
    index("welcome_pack_leads_extra_gifts_idx").on(t.extraGiftsUnlocked),
  ],
);

// ─── Users ──────────────────────────────────────────────────────────────────

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: userRoleEnum("role").notNull().default("student"),
    /** Lets an admin/super_admin also hold pastor assignments without a role change. */
    isPastor: boolean("is_pastor").notNull().default(false),
    emailVerified: boolean("email_verified").notNull().default(false),
    startingLevel: integer("starting_level").notNull().default(1),
    location: text("location"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)],
);

// ─── Staff invites ──────────────────────────────────────────────────────────

export const staffInvites = pgTable(
  "staff_invites",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    role: userRoleEnum("role").notNull(),
    tokenHash: text("token_hash").notNull(),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => users.id),
    acceptedBy: text("accepted_by").references(() => users.id),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("staff_invites_email_idx").on(t.email),
    uniqueIndex("staff_invites_token_hash_idx").on(t.tokenHash),
    index("staff_invites_invited_by_idx").on(t.invitedBy),
  ],
);

// ─── Super admin setup claims ───────────────────────────────────────────────

export const superAdminSetupClaims = pgTable(
  "super_admin_setup_claims",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    tokenHash: text("token_hash").notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("super_admin_setup_claims_email_idx").on(t.email),
    uniqueIndex("super_admin_setup_claims_token_hash_idx").on(t.tokenHash),
  ],
);

// ─── Dashboard visit summaries ──────────────────────────────────────────────

export const dashboardVisitSummaries = pgTable(
  "dashboard_visit_summaries",
  {
    id: serial("id").primaryKey(),
    visitorKey: text("visitor_key").notNull(),
    visitorType: text("visitor_type").notNull(),
    visitedDate: date("visited_date", { mode: "string" }).notNull(),
    visitCount: integer("visit_count").notNull().default(1),
    lastVisitedAt: timestamp("last_visited_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("dashboard_visit_summaries_visitor_date_idx").on(
      t.visitorKey,
      t.visitedDate,
    ),
    index("dashboard_visit_summaries_visited_date_idx").on(t.visitedDate),
  ],
);

// ─── Levels ─────────────────────────────────────────────────────────────────

export const levels = pgTable("levels", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  lessonCount: integer("lesson_count").notNull().default(0),
  sortOrder: integer("sort_order").notNull(),
});

// ─── Lessons ────────────────────────────────────────────────────────────────

export const lessons = pgTable(
  "lessons",
  {
    id: serial("id").primaryKey(),
    levelId: integer("level_id")
      .notNull()
      .references(() => levels.id),
    lessonNumber: integer("lesson_number").notNull(),
    title: text("title").notNull(),
    audioUrl: text("audio_url"),
    audioUploadKey: text("audio_upload_key"),
    audioFileName: text("audio_file_name"),
    audioFileSize: integer("audio_file_size"),
    audioUploadedAt: timestamp("audio_uploaded_at", { withTimezone: true }),
    notesContent: text("notes_content"),
    responsePrompt: text("response_prompt"),
    responseMarkingGuide: text("response_marking_guide"),
    status: lessonStatusEnum("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("lessons_level_idx").on(t.levelId),
    uniqueIndex("lessons_level_number_idx").on(t.levelId, t.lessonNumber),
  ],
);

// ─── Quiz questions ─────────────────────────────────────────────────────────

export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: serial("id").primaryKey(),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    questionType: questionTypeEnum("question_type").notNull(),
    questionText: text("question_text").notNull(),
    options: jsonb("options").$type<string[]>(),
    correctAnswer: text("correct_answer"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("quiz_questions_lesson_idx").on(t.lessonId)],
);

// ─── Student progress ───────────────────────────────────────────────────────

export const studentProgress = pgTable(
  "student_progress",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    audioListened: boolean("audio_listened").notNull().default(false),
    /** When the teaching was first marked listened (migration 0081); null for earlier listens. */
    audioListenedAt: timestamp("audio_listened_at", { withTimezone: true }),
    notesRead: boolean("notes_read").notNull().default(false),
    quizPassed: boolean("quiz_passed").notNull().default(false),
    highestQuizScore: integer("highest_quiz_score"),
    writtenApproved: boolean("written_approved").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("student_progress_user_lesson_idx").on(t.userId, t.lessonId),
    index("student_progress_user_idx").on(t.userId),
  ],
);

// ─── Quiz attempts ──────────────────────────────────────────────────────────

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    answers: jsonb("answers")
      .notNull()
      .$type<Record<string, string>>(),
    score: integer("score").notNull(),
    attemptNumber: integer("attempt_number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("quiz_attempts_user_lesson_idx").on(t.userId, t.lessonId)],
);

// ─── Written submissions ────────────────────────────────────────────────────

export const writtenSubmissions = pgTable(
  "written_submissions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    content: text("content").notNull().default(""),
    status: submissionStatusEnum("status").notNull().default("draft"),
    reviewerNote: text("reviewer_note"),
    assignedTo: text("assigned_to").references(() => users.id),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    reviewedBy: text("reviewed_by").references(() => users.id),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("written_submissions_user_lesson_idx").on(t.userId, t.lessonId),
    uniqueIndex("written_submissions_user_lesson_unique_idx").on(
      t.userId,
      t.lessonId,
    ),
    index("written_submissions_status_idx").on(t.status),
    index("written_submissions_assigned_to_idx").on(t.assignedTo),
  ],
);

// ─── Level graduations ──────────────────────────────────────────────────────

export const levelGraduations = pgTable(
  "level_graduations",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    levelId: integer("level_id")
      .notNull()
      .references(() => levels.id),
    graduatedAt: timestamp("graduated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    graduatedBy: text("graduated_by").references(() => users.id),
    isOverride: boolean("is_override").notNull().default(false),
  },
  (t) => [
    uniqueIndex("level_graduations_user_level_idx").on(t.userId, t.levelId),
  ],
);

// ─── Q&A threads ────────────────────────────────────────────────────────────

export const qaThreads = pgTable(
  "qa_threads",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    subject: text("subject").notNull(),
    assignedTo: text("assigned_to").references(() => users.id),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
    status: qaStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("qa_threads_user_idx").on(t.userId),
    index("qa_threads_lesson_idx").on(t.lessonId),
    index("qa_threads_status_idx").on(t.status),
    index("qa_threads_assigned_to_idx").on(t.assignedTo),
  ],
);

// ─── Q&A messages ───────────────────────────────────────────────────────────

export const qaMessages = pgTable(
  "qa_messages",
  {
    id: serial("id").primaryKey(),
    threadId: integer("thread_id")
      .notNull()
      .references(() => qaThreads.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    authorRole: qaAuthorRoleEnum("author_role").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("qa_messages_thread_idx").on(t.threadId)],
);

// ─── Reviewer assignments ───────────────────────────────────────────────────

export const reviewerAssignments = pgTable(
  "reviewer_assignments",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    levelId: integer("level_id")
      .notNull()
      .references(() => levels.id),
  },
  (t) => [
    uniqueIndex("reviewer_assignments_user_level_idx").on(t.userId, t.levelId),
  ],
);

// ─── Teachings ───────────────────────────────────────────────────────────────

export const teachings = pgTable("teachings", {
  id: serial("id").primaryKey(),
  sn: integer("sn").notNull(),
  title: text("title").notNull(),
  series: text("series").notNull(),
  date: text("date"),
  audioUrl: text("audio_url").notNull(),
  fileKey: text("file_key").notNull(),
  duration: integer("duration"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Push subscriptions ─────────────────────────────────────────────────────

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("push_subscriptions_user_idx").on(t.userId),
    uniqueIndex("push_subscriptions_endpoint_idx").on(t.endpoint),
  ],
);

// ─── Site-wide (anonymous) push subscriptions ──────────────────────────────

export const siteWebPushSubscriptions = pgTable(
  "site_web_push_subscriptions",
  {
    id: serial("id").primaryKey(),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    newContentEnabled: boolean("new_content_enabled").notNull().default(true),
    prayerWatchEnabled: boolean("prayer_watch_enabled").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("site_web_push_subscriptions_endpoint_idx").on(t.endpoint),
  ],
);

export const notificationCheckpoints = pgTable("notification_checkpoints", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Learner notification preferences ───────────────────────────────────────
//
// One row per learner, written from the Welcome Pack setup page. A missing row
// means the column defaults below, which match what learners received before
// preferences existed (morning Prayer Watch reminder and community pushes).
// Resolve rows through `resolveReminderPreferences`, never by reading columns
// directly.
export const learnerNotificationPreferences = pgTable(
  "learner_notification_preferences",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    // IANA zone reported by the learner's browser; teaching, nudge and weekly
    // reminders are timed in it. Prayer Watch always stays on Africa/Lagos.
    timeZone: text("time_zone").notNull().default("Africa/Lagos"),
    // Minutes after local midnight; null until the learner chooses a time.
    teachingTimeMinutes: integer("teaching_time_minutes"),
    teachingReminderEnabled: boolean("teaching_reminder_enabled")
      .notNull()
      .default(false),
    prayerWatchMorning: boolean("prayer_watch_morning").notNull().default(true),
    prayerWatchAfternoon: boolean("prayer_watch_afternoon")
      .notNull()
      .default(false),
    prayerWatchEvening: boolean("prayer_watch_evening")
      .notNull()
      .default(false),
    // Messages, replies, discipleship, Ask Pleros and Pleros updates.
    communityEnabled: boolean("community_enabled").notNull().default(true),
    progressNudgesEnabled: boolean("progress_nudges_enabled")
      .notNull()
      .default(false),
    newContentEnabled: boolean("new_content_enabled").notNull().default(false),
    weeklySummaryEnabled: boolean("weekly_summary_enabled")
      .notNull()
      .default(false),
    appInstalledAt: timestamp("app_installed_at", { withTimezone: true }),
    // Set when the learner saves the reminders step; until then the setup
    // form shows its recommended ticks rather than these stored values.
    remindersSavedAt: timestamp("reminders_saved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

// ─── Prayer watch attendance ────────────────────────────────────────────────

export const prayerWatchAttendance = pgTable(
  "prayer_watch_attendance",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    attendedDate: date("attended_date", { mode: "string" }).notNull(),
    session: prayerWatchSessionEnum("session")
      .notNull()
      .default("unspecified"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("prayer_watch_attendance_user_date_session_idx").on(
      t.userId,
      t.attendedDate,
      t.session,
    ),
    index("prayer_watch_attendance_user_idx").on(t.userId),
  ],
);

/**
 * When someone actually prayed under "Another time" (migration 0071; user
 * request, 20 October, for people who miss Prayer Watch). Several a day; each
 * day with a time also keeps its `unspecified` prayer_watch_attendance row.
 */
export const prayerWatchOtherTimes = pgTable(
  "prayer_watch_other_times",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    prayedDate: date("prayed_date", { mode: "string" }).notNull(),
    prayedAt: time("prayed_at").notNull(),
    /** When they finished (migration 0087); null on times saved before it. */
    prayedUntil: time("prayed_until"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("prayer_watch_other_times_user_date_time_idx").on(t.userId, t.prayedDate, t.prayedAt),
    index("prayer_watch_other_times_user_date_idx").on(t.userId, t.prayedDate),
  ],
);

/** Which Oversight updates each viewer has marked Done (migration 0072); the updates themselves are computed live. */
export const oversightUpdateDones = pgTable("oversight_update_dones", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  updateKey: text("update_key").notNull(),
  doneAt: timestamp("done_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.updateKey] })]);

/** Who has seen a day's submitted report (Pastor, 29 December; migration 0091), once each. */
export const dailyReportSeen = pgTable("daily_report_seen", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportDate: date("report_date", { mode: "string" }).notNull(),
  seenByUserId: text("seen_by_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  seenAt: timestamp("seen_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.reportDate, t.seenByUserId] }),
  index("daily_report_seen_by_idx").on(t.seenByUserId, t.reportDate),
  check("daily_report_seen_not_self_check", sql`${t.userId} <> ${t.seenByUserId}`),
]);

/** Last week's report card on You Home (migration 0091): a row once its pop-up is closed, `openedAt` once read. */
export const reportCardViews = pgTable("report_card_views", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weekStart: date("week_start", { mode: "string" }).notNull(),
  shownAt: timestamp("shown_at", { withTimezone: true }).notNull().defaultNow(),
  openedAt: timestamp("opened_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.userId, t.weekStart] })]);

/** Natural assignment goals for a day (migration 0073): optional, never part of the daily report. */
export const naturalAssignmentGoals = pgTable("natural_assignment_goals", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportDate: date("report_date", { mode: "string" }).notNull(),
  title: text("title").notNull(),
  outcome: text("outcome"),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("natural_assignment_goals_user_date_idx").on(t.userId, t.reportDate),
  check("natural_assignment_goals_title_len", sql`char_length(${t.title}) between 1 and 200`),
  check("natural_assignment_goals_outcome_len", sql`${t.outcome} is null or char_length(${t.outcome}) <= 1000`),
]);

export const naturalAssignmentTodos = pgTable("natural_assignment_todos", {
  id: serial("id").primaryKey(),
  goalId: integer("goal_id").notNull().references(() => naturalAssignmentGoals.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  deadline: time("deadline"),
  doneAt: timestamp("done_at", { withTimezone: true }),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("natural_assignment_todos_goal_idx").on(t.goalId),
  check("natural_assignment_todos_text_len", sql`char_length(${t.text}) between 1 and 200`),
]);

export const bibleReadingLogs = pgTable(
  "bible_reading_logs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    readingDate: date("reading_date", { mode: "string" }).notNull(),
    chaptersRead: integer("chapters_read").notNull(),
    currentBook: text("current_book").notNull(),
    currentChapter: integer("current_chapter").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("bible_reading_logs_user_date_idx").on(t.userId, t.readingDate),
    index("bible_reading_logs_user_idx").on(t.userId),
  ],
);

export const podcastEpisodeProgress = pgTable(
  "podcast_episode_progress",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    episodeGuid: text("episode_guid").notNull(),
    listenedAt: timestamp("listened_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("podcast_episode_progress_user_episode_idx").on(
      t.userId,
      t.episodeGuid,
    ),
    index("podcast_episode_progress_user_idx").on(t.userId),
  ],
);

/**
 * One row per podcast listener: the daily journey they follow. `track` is
 * `foundations`, `latest` or `series:<id>` (`lib/podcast-journey.ts`);
 * `started_on` is the Lagos date of Day 1. The row is created on the
 * listener's first visit. The old opt-in `leaderboard_visible` column is
 * unused since the monthly leaderboard (migration 0082) and dropped later.
 */
export const podcastJourneys = pgTable("podcast_journeys", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  track: text("track").notNull().default("foundations"),
  startedOn: date("started_on", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** The episodes a listener picked for their own journey (track `own`), one a day in order (migration 0076). */
export const podcastJourneyEpisodes = pgTable("podcast_journey_episodes", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  episodeGuid: text("episode_guid").notNull(),
}, (t) => [
  primaryKey({ name: "podcast_journey_episodes_pk", columns: [t.userId, t.position] }),
  uniqueIndex("podcast_journey_episodes_unique").on(t.userId, t.episodeGuid),
]);

/**
 * What someone learns after SOGP (Pastor, 21 October; migration 0076):
 * `podcast` makes their podcast journey the current learning, `lesson` one
 * teaching with notes and a quiz. Progress stays in the existing tables.
 */
export const nextLearning = pgTable("next_learning", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"podcast" | "lesson">().notNull(),
  lessonId: integer("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
  chosenAt: timestamp("chosen_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Contact submissions ────────────────────────────────────────────────────

export const contactSubmissions = pgTable(
  "contact_submissions",
  {
    id: serial("id").primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    location: text("location"),
    message: text("message").notNull(),
    status: contactSubmissionStatusEnum("status").notNull().default("new"),
    isSpam: boolean("is_spam").notNull().default(false),
    spamReasons: jsonb("spam_reasons")
      .notNull()
      .$type<string[]>()
      .default(sql`'[]'::jsonb`),
    honeypotValue: text("honeypot_value"),
    formStartedAt: timestamp("form_started_at", { withTimezone: true }),
    submitDurationMs: integer("submit_duration_ms"),
    notificationSentAt: timestamp("notification_sent_at", { withTimezone: true }),
    notificationFailure: text("notification_failure"),
    readAt: timestamp("read_at", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("contact_submissions_status_idx").on(t.status),
    index("contact_submissions_is_spam_idx").on(t.isSpam),
    index("contact_submissions_created_at_idx").on(t.createdAt),
  ],
);

// ─── School of Purpose waitlist ─────────────────────────────────────────────

export const schoolOfPurposeWaitlist = pgTable(
  "school_of_purpose_waitlist",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("school_of_purpose_waitlist_email_idx").on(t.email),
    index("school_of_purpose_waitlist_created_at_idx").on(t.createdAt),
  ],
);

// ─── School of God's Purpose ───────────────────────────────────────────────

export const sogpCohorts = pgTable(
  "sogp_cohorts",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    status: sogpCohortStatusEnum("status").notNull().default("draft"),
    enrollmentOpensAt: timestamp("enrollment_opens_at", { withTimezone: true }),
    enrollmentClosesAt: timestamp("enrollment_closes_at", { withTimezone: true }),
    preparationStartsAt: timestamp("preparation_starts_at", { withTimezone: true }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    telegramChannelUrl: text("telegram_channel_url"),
    telegramDiscussionUrl: text("telegram_discussion_url"),
    telegramBotUsername: text("telegram_bot_username"),
    assessmentPolicy: jsonb("assessment_policy")
      .notNull()
      .$type<SogpAssessmentPolicy>()
      .default(
        sql`'{"requiredTrackCompletionPercent":100,"requiredPrayerWatchPercent":80,"requiredLiveClassPercent":80}'::jsonb`,
      ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_cohorts_slug_idx").on(t.slug),
    index("sogp_cohorts_status_idx").on(t.status),
  ],
);

export const sogpEnrollments = pgTable(
  "sogp_enrollments",
  {
    id: serial("id").primaryKey(),
    cohortId: integer("cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    firstName: text("first_name").notNull().default(""),
    lastName: text("last_name").notNull().default(""),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    countryCode: text("country_code").notNull().default(""),
    country: text("country").notNull(),
    region: text("region").notNull().default(""),
    birthYear: integer("birth_year"),
    // Asked at sign-up from 30 December 2026; null for anyone who enrolled before.
    gender: text("gender").$type<"male" | "female">(),
    referralSource: text("referral_source").notNull().default(""),
    whatsappConsent: boolean("whatsapp_consent").notNull().default(false),
    whatsappOptedInAt: timestamp("whatsapp_opted_in_at", {
      withTimezone: true,
    }),
    reason: text("reason"),
    status: sogpEnrollmentStatusEnum("status").notNull().default("enrolled"),
    // The old per-cohort `leaderboard_alias` column (and its unique index) is
    // unused since the monthly leaderboard (`leaderboard_profiles`, migration
    // 0082) and dropped later.
    // Admin-set Fullness of Christ Church membership tag; null = not set.
    fullnessMembership: sogpFullnessMembershipEnum("fullness_membership"),
    // Per-student referral link code (minted lazily) and the enrolment that
    // referred this one.
    referralCode: text("referral_code"),
    referredByEnrollmentId: integer("referred_by_enrollment_id").references(
      (): AnyPgColumn => sogpEnrollments.id,
      { onDelete: "set null" },
    ),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmContent: text("utm_content"),
    utmTerm: text("utm_term"),
    telegramLinkTokenHash: text("telegram_link_token_hash"),
    telegramUserId: text("telegram_user_id"),
    telegramChatId: text("telegram_chat_id"),
    telegramLinkedAt: timestamp("telegram_linked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_enrollments_cohort_user_idx").on(t.cohortId, t.userId),
    uniqueIndex("sogp_enrollments_cohort_email_idx").on(t.cohortId, t.email),
    index("sogp_enrollments_status_idx").on(t.status),
    index("sogp_enrollments_telegram_user_idx").on(t.telegramUserId),
    uniqueIndex("sogp_enrollments_referral_code_idx")
      .on(t.referralCode)
      .where(sql`${t.referralCode} IS NOT NULL`),
    index("sogp_enrollments_referred_by_idx").on(t.referredByEnrollmentId),
  ],
);

/**
 * How a person appears on the monthly leaderboard (Pastor, 25 November 2026;
 * migration 0082). Everyone is on the board by default; `hidden` takes them
 * off it (they still see their own rank), and `alias` is shown instead of
 * their first name, unique regardless of case.
 */
export const leaderboardProfiles = pgTable(
  "leaderboard_profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    hidden: boolean("hidden").notNull().default(false),
    alias: text("alias"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("leaderboard_profiles_alias_idx")
      .on(sql`lower(${t.alias})`)
      .where(sql`${t.alias} IS NOT NULL`),
    check(
      "leaderboard_profiles_alias_length",
      sql`${t.alias} IS NULL OR char_length(${t.alias}) BETWEEN 2 AND 24`,
    ),
  ],
);

export const sogpOrientationSurveys = pgTable(
  "sogp_orientation_surveys",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reasons: jsonb("reasons").$type<string[]>().notNull(),
    question: text("question"),
    adminResponse: text("admin_response"),
    respondedBy: text("responded_by").references(() => users.id),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_orientation_surveys_enrollment_idx").on(t.enrollmentId),
    index("sogp_orientation_surveys_user_idx").on(t.userId),
  ],
);

export const sogpLearningProgressTrackEnum = pgEnum(
  "sogp_learning_progress_track",
  ["sogp", "pre_sogp"],
);

export const sogpLearningProgressShareTemplateEnum = pgEnum(
  "sogp_learning_progress_share_template",
  ["light-card", "dark-open", "dark-card"],
);

export const sogpLearningProgressShareKindEnum = pgEnum(
  "sogp_learning_progress_share_kind",
  ["image", "video"],
);

export const sogpLearningProgressShares = pgTable(
  "sogp_learning_progress_shares",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    track: sogpLearningProgressTrackEnum("track").notNull(),
    dayNumber: integer("day_number"),
    kind: sogpLearningProgressShareKindEnum("kind").notNull().default("image"),
    // Only present for image shares — the learner's typed reflection. Video
    // shares carry no typed quote (the learner speaks instead).
    quote: text("quote"),
    authorName: text("author_name").notNull(),
    template: sogpLearningProgressShareTemplateEnum("template")
      .notNull()
      .default("light-card"),
    // Snapshot of the day's lesson title at share time, for tracks/designs
    // that print it (e.g. the "dark-card" template's headline).
    lessonTitle: text("lesson_title"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sogp_learning_progress_shares_user_idx").on(t.userId)],
);

export const sogpPendingEnrollments = pgTable(
  "sogp_pending_enrollments",
  {
    id: serial("id").primaryKey(),
    flowTokenHash: text("flow_token_hash").notNull(),
    cohortId: integer("cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    payload: jsonb("payload").$type<SogpEnrollmentValues>().notNull(),
    authUserId: text("auth_user_id"),
    otpPurpose: sogpSetupOtpPurposeEnum("otp_purpose").notNull(),
    codeSentAt: timestamp("code_sent_at", { withTimezone: true }),
    codeSendCount: integer("code_send_count").notNull().default(0),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_pending_enrollments_token_idx").on(t.flowTokenHash),
    index("sogp_pending_enrollments_email_idx").on(t.email),
    index("sogp_pending_enrollments_expires_idx").on(t.expiresAt),
  ],
);

export const sogpCohortTracks = pgTable(
  "sogp_cohort_tracks",
  {
    id: serial("id").primaryKey(),
    cohortId: integer("cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id),
    dayNumber: integer("day_number"),
    weekNumber: integer("week_number").notNull(),
    curriculumLevel: integer("curriculum_level").notNull().default(1),
    curriculumOrder: integer("curriculum_order").notNull().default(1),
    isRequired: boolean("is_required").notNull().default(true),
    liveSessionNumber: integer("live_session_number"),
    releaseAt: timestamp("release_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_cohort_tracks_cohort_day_idx").on(
      t.cohortId,
      t.dayNumber,
    ),
    uniqueIndex("sogp_cohort_tracks_cohort_lesson_idx").on(
      t.cohortId,
      t.lessonId,
    ),
    uniqueIndex("sogp_cohort_tracks_cohort_order_idx").on(
      t.cohortId,
      t.curriculumOrder,
    ),
    index("sogp_cohort_tracks_release_idx").on(t.releaseAt),
  ],
);

export const sogpPreparationDays = pgTable(
  "sogp_preparation_days",
  {
    id: serial("id").primaryKey(),
    cohortId: integer("cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    publishDate: date("publish_date").notNull(),
    countdownLabel: text("countdown_label").notNull(),
    introduction: text("introduction").notNull(),
    status: sogpPreparationStatusEnum("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_preparation_days_cohort_date_idx").on(
      t.cohortId,
      t.publishDate,
    ),
    index("sogp_preparation_days_status_date_idx").on(
      t.status,
      t.publishDate,
    ),
  ],
);

export const sogpPreparationResources = pgTable(
  "sogp_preparation_resources",
  {
    id: serial("id").primaryKey(),
    preparationDayId: integer("preparation_day_id")
      .notNull()
      .references(() => sogpPreparationDays.id, { onDelete: "cascade" }),
    type: sogpPreparationResourceTypeEnum("type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    url: text("url").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_preparation_resources_day_order_idx").on(
      t.preparationDayId,
      t.sortOrder,
    ),
    index("sogp_preparation_resources_day_idx").on(t.preparationDayId),
  ],
);

export const sogpPreparationCompletions = pgTable(
  "sogp_preparation_completions",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    preparationDayId: integer("preparation_day_id")
      .notNull()
      .references(() => sogpPreparationDays.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_preparation_completion_enrollment_day_idx").on(
      t.enrollmentId,
      t.preparationDayId,
    ),
  ],
);

export const sogpLiveClasses = pgTable(
  "sogp_live_classes",
  {
    id: serial("id").primaryKey(),
    cohortId: integer("cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    youtubeLiveUrl: text("youtube_live_url"),
    recordingUrl: text("recording_url"),
    isRequired: boolean("is_required").notNull().default(true),
    status: sogpLiveClassStatusEnum("status").notNull().default("scheduled"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("sogp_live_classes_cohort_idx").on(t.cohortId),
    index("sogp_live_classes_starts_at_idx").on(t.startsAt),
  ],
);

export const sogpLiveClassAttendance = pgTable(
  "sogp_live_class_attendance",
  {
    id: serial("id").primaryKey(),
    liveClassId: integer("live_class_id")
      .notNull()
      .references(() => sogpLiveClasses.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    attendedAt: timestamp("attended_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completionSource: sogpReviewCompletionSourceEnum("completion_source")
      .notNull()
      .default("live"),
  },
  (t) => [
    uniqueIndex("sogp_live_class_attendance_class_user_idx").on(
      t.liveClassId,
      t.userId,
    ),
    index("sogp_live_class_attendance_user_idx").on(t.userId),
  ],
);

export const sogpCertificates = pgTable(
  "sogp_certificates",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    verificationCode: text("verification_code").notNull(),
    issuedBy: text("issued_by").references(() => users.id),
    overrideReason: text("override_reason"),
    issuedAt: timestamp("issued_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("sogp_certificates_enrollment_idx").on(t.enrollmentId),
    uniqueIndex("sogp_certificates_verification_idx").on(t.verificationCode),
  ],
);

export const sogpRewardGrants = pgTable(
  "sogp_reward_grants",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    rewardKey: text("reward_key").notNull(),
    label: text("label").notNull(),
    grantedBy: text("granted_by").references(() => users.id),
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sogp_reward_grants_enrollment_reward_idx").on(
      t.enrollmentId,
      t.rewardKey,
    ),
  ],
);

// ─── Community: location units ──────────────────────────────────────────────

export const units = pgTable(
  "units",
  {
    id: serial("id").primaryKey(),
    countryCode: text("country_code").notNull(),
    /** Canonical state/province/region slug; null = country-level unit. */
    regionKey: text("region_key"),
    name: text("name").notNull(),
    telegramUrl: text("telegram_url"),
    status: unitStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // One unit per (country, region). COALESCE keeps country-level units unique.
    uniqueIndex("units_country_region_idx").on(
      t.countryCode,
      sql`coalesce(${t.regionKey}, '')`,
    ),
    index("units_status_idx").on(t.status),
  ],
);

export const unitMembers = pgTable(
  "unit_members",
  {
    id: serial("id").primaryKey(),
    unitId: integer("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    role: unitMemberRoleEnum("role").notNull().default("member"),
    /** null = automatically assigned from enrolment location. */
    assignedBy: text("assigned_by").references(() => users.id),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("unit_members_unit_enrollment_idx").on(
      t.unitId,
      t.enrollmentId,
    ),
    // Exactly one membership per enrolment.
    uniqueIndex("unit_members_enrollment_idx").on(t.enrollmentId),
    index("unit_members_unit_role_idx").on(t.unitId, t.role),
  ],
);

export const unitLeaderInvites = pgTable(
  "unit_leader_invites",
  {
    id: serial("id").primaryKey(),
    unitId: integer("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    tokenHash: text("token_hash").notNull(),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => users.id),
    acceptedBy: text("accepted_by").references(() => users.id),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("unit_leader_invites_unit_idx").on(t.unitId),
    index("unit_leader_invites_email_idx").on(t.email),
    uniqueIndex("unit_leader_invites_token_hash_idx").on(t.tokenHash),
  ],
);

// ─── Pastor follow-up ────────────────────────────────────────────────────────

export const pastorAssignments = pgTable(
  "pastor_assignments",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    pastorUserId: text("pastor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    discipleshipGroupId: integer("discipleship_group_id").references(() => discipleshipGroups.id, { onDelete: "set null" }),
    assignedBy: text("assigned_by").references(() => users.id),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastContactedAt: timestamp("last_contacted_at", { withTimezone: true }),
    contactCount: integer("contact_count").notNull().default(0),
  },
  (t) => [
    // Exactly one pastor per enrolment.
    uniqueIndex("pastor_assignments_enrollment_idx").on(t.enrollmentId),
    index("pastor_assignments_pastor_idx").on(t.pastorUserId),
    index("pastor_assignments_group_idx").on(t.discipleshipGroupId),
  ],
);

/** Which pastor covers which region (unit) — one pastor per region. */
export const pastorRegions = pgTable(
  "pastor_regions",
  {
    id: serial("id").primaryKey(),
    unitId: integer("unit_id")
      .notNull()
      .references(() => units.id, { onDelete: "cascade" }),
    pastorUserId: text("pastor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assignedBy: text("assigned_by").references(() => users.id),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("pastor_regions_unit_idx").on(t.unitId),
    index("pastor_regions_pastor_idx").on(t.pastorUserId),
  ],
);

/**
 * Trail of staff moving an enrolment into another cohort — one row per
 * enrolment and target cohort. The move itself rewrites
 * `sogp_enrollments.cohort_id`; this keeps who was asked, who declined and
 * where a moved enrolment came from.
 */
export const sogpCohortTransfers = pgTable(
  "sogp_cohort_transfers",
  {
    id: serial("id").primaryKey(),
    enrollmentId: integer("enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    fromCohortId: integer("from_cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    toCohortId: integer("to_cohort_id")
      .notNull()
      .references(() => sogpCohorts.id, { onDelete: "cascade" }),
    status: sogpCohortTransferStatusEnum("status").notNull().default("asked"),
    // Set null so full account resets are never blocked by this trail.
    askedBy: text("asked_by").references(() => users.id, { onDelete: "set null" }),
    askedAt: timestamp("asked_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedBy: text("resolved_by").references(() => users.id, {
      onDelete: "set null",
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("sogp_cohort_transfers_enrollment_target_idx").on(
      t.enrollmentId,
      t.toCohortId,
    ),
    index("sogp_cohort_transfers_target_idx").on(t.toCohortId),
  ],
);

// ─── Community: official posts ──────────────────────────────────────────────

export const communityPosts = pgTable(
  "community_posts",
  {
    id: serial("id").primaryKey(),
    scope: communityPostScopeEnum("scope").notNull(),
    /** null for global posts. */
    unitId: integer("unit_id").references(() => units.id, {
      onDelete: "cascade",
    }),
    /** Set only for `discipleship` posts: the group whose members can see it. */
    discipleshipGroupId: integer("discipleship_group_id").references(
      (): AnyPgColumn => discipleshipGroups.id,
      { onDelete: "cascade" },
    ),
    /** Set only for `group` posts: the member-created group it belongs to. */
    groupId: integer("group_id").references(
      (): AnyPgColumn => communityGroups.id,
      { onDelete: "cascade" },
    ),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    authorKind: communityPostAuthorKindEnum("author_kind").notNull(),
    kind: communityPostKindEnum("kind").notNull().default("official"),
    /** Optional discussion topic key, validated against `COMMUNITY_TOPICS`. */
    topic: text("topic"),
    title: text("title"),
    body: text("body").notNull(),
    /** Up to 4 uploaded images: `[{ url, key }]`. */
    images: jsonb("images")
      .$type<{ url: string; key: string }[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    pinned: boolean("pinned").notNull().default(false),
    status: communityPostStatusEnum("status").notNull().default("published"),
    commentCount: integer("comment_count").notNull().default(0),
    shareCount: integer("share_count").notNull().default(0),
    /** Set when this post is a repost; points at the original. */
    sharedFromPostId: integer("shared_from_post_id").references(
      (): AnyPgColumn => communityPosts.id,
      { onDelete: "set null" },
    ),
    publishedAt: timestamp("published_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("community_posts_scope_published_idx").on(t.scope, t.publishedAt),
    index("community_posts_unit_published_idx").on(t.unitId, t.publishedAt),
    index("community_posts_scope_activity_idx").on(t.scope, t.lastActivityAt),
    index("community_posts_status_idx").on(t.status),
    index("community_posts_kind_activity_idx").on(t.kind, t.lastActivityAt),
    index("community_posts_discipleship_activity_idx").on(
      t.discipleshipGroupId,
      t.lastActivityAt,
    ),
    index("community_posts_group_activity_idx").on(t.groupId, t.lastActivityAt),
  ],
);

export const postReactions = pgTable(
  "post_reactions",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => communityPosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("pray"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("post_reactions_post_user_kind_idx").on(
      t.postId,
      t.userId,
      t.kind,
    ),
  ],
);

// ─── Community: post comments ──────────────────────────────────────────────

export const communityPostComments = pgTable(
  "community_post_comments",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => communityPosts.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    status: communityMessageStatusEnum("status").notNull().default("visible"),
    /** One level of reply nesting. */
    replyToId: integer("reply_to_id").references(
      (): AnyPgColumn => communityPostComments.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("community_post_comments_post_created_idx").on(t.postId, t.createdAt),
  ],
);

export const commentReactions = pgTable(
  "comment_reactions",
  {
    id: serial("id").primaryKey(),
    commentId: integer("comment_id")
      .notNull()
      .references(() => communityPostComments.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("like"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("comment_reactions_comment_user_kind_idx").on(
      t.commentId,
      t.userId,
      t.kind,
    ),
  ],
);

export const contentFlags = pgTable(
  "content_flags",
  {
    id: serial("id").primaryKey(),
    targetType: contentFlagTargetEnum("target_type").notNull(),
    targetId: integer("target_id").notNull(),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    status: contentFlagStatusEnum("status").notNull().default("open"),
    handledBy: text("handled_by").references(() => users.id),
    handledAt: timestamp("handled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("content_flags_status_idx").on(t.status),
    index("content_flags_target_idx").on(t.targetType, t.targetId),
    uniqueIndex("content_flags_reporter_target_idx").on(
      t.reporterId,
      t.targetType,
      t.targetId,
    ),
  ],
);

// ─── Community: notifications ──────────────────────────────────────────────

export const communityNotifications = pgTable(
  "community_notifications",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: communityNotificationKindEnum("kind").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("community_notifications_user_created_idx").on(
      t.userId,
      t.createdAt,
    ),
  ],
);

// ─── Community: member-created groups ──────────────────────────────────────

/** A group any learner can create, Facebook-style. Location groups stay in `units`. */
export const communityGroups = pgTable(
  "community_groups",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    /** Public: anyone reads and joins. Private: members only, joining needs approval. */
    privacy: communityGroupPrivacyEnum("privacy").notNull().default("public"),
    status: unitStatusEnum("status").notNull().default("active"),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // Names are unique whatever their capitalisation.
    uniqueIndex("community_groups_name_idx").on(sql`lower(${t.name})`),
    index("community_groups_status_idx").on(t.status),
  ],
);

export const communityGroupMembers = pgTable(
  "community_group_members",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => communityGroups.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: communityGroupRoleEnum("role").notNull().default("member"),
    status: communityGroupMemberStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("community_group_members_group_user_idx").on(
      t.groupId,
      t.userId,
    ),
    index("community_group_members_user_status_idx").on(t.userId, t.status),
    index("community_group_members_group_status_idx").on(t.groupId, t.status),
  ],
);

// ─── Community: Ask Pleros ─────────────────────────────────────────────────

/**
 * A private question from a learner to the ministry. `asker_id` is how the
 * reply reaches them; when `is_anonymous` is true it must never be selected
 * for, or shown to, staff.
 */
export const plerosQuestions = pgTable(
  "pleros_questions",
  {
    id: serial("id").primaryKey(),
    askerId: text("asker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    isAnonymous: boolean("is_anonymous").notNull(),
    status: qaStatusEnum("status").notNull().default("open"),
    /** Episode context when asked from a learning page; null for plain Ask Pleros. */
    episodeGuid: text("episode_guid"),
    episodeTitle: text("episode_title"),
    /** True while Pleros has replied and the asker has not opened it. */
    askerUnread: boolean("asker_unread").notNull().default(false),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("pleros_questions_asker_idx").on(t.askerId, t.lastMessageAt),
    index("pleros_questions_status_idx").on(t.status, t.lastMessageAt),
  ],
);

export const plerosQuestionMessages = pgTable(
  "pleros_question_messages",
  {
    id: serial("id").primaryKey(),
    questionId: integer("question_id")
      .notNull()
      .references(() => plerosQuestions.id, { onDelete: "cascade" }),
    fromStaff: boolean("from_staff").notNull(),
    /** Which admin replied — internal record only; askers see "Pleros". Null for asker messages. */
    staffAuthorId: text("staff_author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("pleros_question_messages_question_idx").on(t.questionId, t.id)],
);

/**
 * People who may no longer send questions. Never list this table anywhere:
 * showing who is muted would unmask an anonymous asker.
 */
export const plerosQuestionMutes = pgTable("pleros_question_mutes", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Community: daily ministry reports ─────────────────────────────────────

/**
 * @deprecated Replaced by `ministryActivities`; migration 0046 copied every
 * row there as an outreach activity. Nothing reads or writes this table any
 * more. Drop it in a later migration once production is verified.
 */
export const ministryReports = pgTable(
  "ministry_reports",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reportDate: date("report_date", { mode: "string" }).notNull(),
    reachedOnline: integer("reached_online").notNull().default(0),
    reachedOffline: integer("reached_offline").notNull().default(0),
    saved: integer("saved").notNull().default(0),
    notSaved: integer("not_saved").notNull().default(0),
    filled: integer("filled").notNull().default(0),
    healed: integer("healed").notNull().default(0),
    followUps: integer("follow_ups").notNull().default(0),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ministry_reports_user_date_idx").on(t.userId, t.reportDate),
    index("ministry_reports_date_idx").on(t.reportDate),
  ],
);

/**
 * One ministry activity a member did on one Lagos day: an outreach, a
 * meeting, discipleship and so on. A day can hold several. The numbers
 * are as the member entered them; their Pleros activity for the day (Bible
 * reading, Prayer Watch, SOGP, podcast) is compiled live and never copied
 * here. Which fields a kind uses is decided in `lib/community/ministry-activities.ts`.
 */
export const ministryActivities = pgTable(
  "ministry_activities",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activityDate: date("activity_date", { mode: "string" }).notNull(),
    kind: ministryActivityKindEnum("kind").notNull(),
    /** A short name; required when the kind is `other`. */
    title: text("title"),
    /** Outreach only. */
    mode: outreachModeEnum("mode"),
    /** Online outreach: a key from OUTREACH_PLATFORMS, or `other:<name>`. */
    platform: text("platform"),
    /** Where it happened, for offline outreach and meetings. */
    location: text("location"),
    reachedOnline: integer("reached_online").notNull().default(0),
    reachedOffline: integer("reached_offline").notNull().default(0),
    /** People present at a meeting or service. */
    attendance: integer("attendance").notNull().default(0),
    saved: integer("saved").notNull().default(0),
    notSaved: integer("not_saved").notNull().default(0),
    filled: integer("filled").notNull().default(0),
    healed: integer("healed").notNull().default(0),
    followUps: integer("follow_ups").notNull().default(0),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ministry_activities_user_date_idx").on(t.userId, t.activityDate),
    index("ministry_activities_date_idx").on(t.activityDate),
  ],
);

/**
 * Someone a member met in ministry, kept as a lasting record so they can be
 * followed up and discipled over time. These are people outside Pleros, so
 * their details go only to the member who met them, the pastor assigned to
 * that member's location group, and admins.
 */
export const outreachContacts = pgTable(
  "outreach_contacts",
  {
    id: serial("id").primaryKey(),
    /** The member who met this person. */
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** The Lagos day they were first met. */
    metDate: date("met_date", { mode: "string" }).notNull(),
    /** The outreach they were met at; null once that activity was removed. */
    activityId: integer("activity_id").references(() => ministryActivities.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    phone: text("phone"),
    note: text("note"),
    salvationStatus: contactSalvationStatusEnum("salvation_status")
      .notNull()
      .default("unknown"),
    discipleshipStatus: contactDiscipleshipStatusEnum("discipleship_status")
      .notNull()
      .default("not_started"),
    /** What to do next with this person. */
    followUpPlan: text("follow_up_plan"),
    nextFollowUpDate: date("next_follow_up_date", { mode: "string" }),
    /**
     * When they were first followed up and by whom, derived from the earliest
     * interaction that is not `met`; null while still to be followed up.
     */
    followedUpAt: timestamp("followed_up_at", { withTimezone: true }),
    followedUpBy: text("followed_up_by").references(() => users.id, {
      onDelete: "set null",
    }),
    /** @deprecated No longer written; copied into the interaction history. */
    followUpNote: text("follow_up_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("outreach_contacts_user_date_idx").on(t.userId, t.metDate),
    index("outreach_contacts_date_idx").on(t.metDate),
    index("outreach_contacts_activity_idx").on(t.activityId),
  ],
);

/**
 * Every touch with a person met in ministry: the outreach they were met at,
 * then each call, visit or message afterwards, with what happened. Seen only
 * by whoever may see the person.
 */
export const outreachContactInteractions = pgTable(
  "outreach_contact_interactions",
  {
    id: serial("id").primaryKey(),
    contactId: integer("contact_id")
      .notNull()
      .references(() => outreachContacts.id, { onDelete: "cascade" }),
    /** Who did it; null once that account is gone. */
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    /** The activity it happened in, when logged through the daily report. */
    activityId: integer("activity_id").references(() => ministryActivities.id, {
      onDelete: "set null",
    }),
    interactionDate: date("interaction_date", { mode: "string" }).notNull(),
    kind: contactInteractionKindEnum("kind").notNull(),
    saved: boolean("saved").notNull().default(false),
    filled: boolean("filled").notNull().default(false),
    healed: boolean("healed").notNull().default(false),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("outreach_contact_interactions_contact_date_idx").on(
      t.contactId,
      t.interactionDate,
    ),
    index("outreach_contact_interactions_activity_idx").on(t.activityId),
    // One entry per person per activity, so a corrected activity updates it in place.
    uniqueIndex("outreach_contact_interactions_activity_contact_idx")
      .on(t.activityId, t.contactId)
      .where(sql`${t.activityId} IS NOT NULL`),
  ],
);

// ─── Community: private messages ───────────────────────────────────────────

/** One conversation per pair of members; `pair_key` is `<lowerUserId>:<higherUserId>`. */
export const dmConversations = pgTable(
  "dm_conversations",
  {
    id: serial("id").primaryKey(),
    pairKey: text("pair_key").notNull(),
    /** Set with the first message; feeds the new-conversation rate limit. */
    startedBy: text("started_by").references(() => users.id, {
      onDelete: "set null",
    }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    /** null until the first message, so empty conversations stay out of inboxes. */
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("dm_conversations_pair_key_idx").on(t.pairKey),
    index("dm_conversations_started_idx").on(t.startedBy, t.startedAt),
  ],
);

export const dmParticipants = pgTable(
  "dm_participants",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => dmConversations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Highest message id this participant has seen. */
    lastReadMessageId: integer("last_read_message_id").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("dm_participants_conversation_user_idx").on(
      t.conversationId,
      t.userId,
    ),
    index("dm_participants_user_idx").on(t.userId),
  ],
);

export const dmMessages = pgTable(
  "dm_messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => dmConversations.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    status: communityMessageStatusEnum("status").notNull().default("visible"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("dm_messages_conversation_id_idx").on(t.conversationId, t.id),
    index("dm_messages_sender_created_idx").on(t.senderId, t.createdAt),
  ],
);

/** A member who blocks another stops private messages in both directions. */
export const userBlocks = pgTable(
  "user_blocks",
  {
    id: serial("id").primaryKey(),
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("user_blocks_blocker_blocked_idx").on(t.blockerId, t.blockedId),
    index("user_blocks_blocked_idx").on(t.blockedId),
  ],
);

/** Admin-set limits on a member after misuse. No row means no restriction. */
export const communityRestrictions = pgTable("community_restrictions", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  postingBlocked: boolean("posting_blocked").notNull().default(false),
  messagingBlocked: boolean("messaging_blocked").notNull().default(false),
  reason: text("reason"),
  setBy: text("set_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── SOGP discipleship groups ───────────────────────────────────────────────

/** A learner's discipleship groups; the enrolee leads each one as its discipler. */
export const discipleshipGroups = pgTable(
  "discipleship_groups",
  {
    id: serial("id").primaryKey(),
    leaderEnrollmentId: integer("leader_enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    /**
     * The leader as a person, the oversight identity (migration 0069). NOT NULL
     * in the database and filled from the enrolment by a trigger, so inserts
     * may leave it out; typed nullable here for that reason.
     */
    leaderUserId: text("leader_user_id").references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    inviteCode: text("invite_code").notNull(),
    /** Permanent system group used by branch-authorised follow-up assignments. */
    isDefault: boolean("is_default").notNull().default(false),
    /** Consent for disciples to see a WhatsApp shortcut to the discipler. */
    leaderSharesPhone: boolean("leader_shares_phone").notNull().default(false),
    status: discipleshipGroupStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("discipleship_groups_leader_status_idx").on(
      t.leaderEnrollmentId,
      t.status,
    ),
    uniqueIndex("discipleship_groups_invite_code_idx").on(t.inviteCode),
    uniqueIndex("discipleship_groups_default_leader_idx")
      .on(t.leaderEnrollmentId)
      .where(sql`${t.isDefault} = true`),
    index("discipleship_groups_status_idx").on(t.status),
    index("discipleship_groups_leader_user_idx").on(t.leaderUserId, t.status),
  ],
);

export const discipleshipMemberships = pgTable(
  "discipleship_memberships",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => discipleshipGroups.id, { onDelete: "cascade" }),
    discipleEnrollmentId: integer("disciple_enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    /** The member as a person (migration 0069; trigger-filled like `leaderUserId`). */
    memberUserId: text("member_user_id").references(() => users.id, { onDelete: "cascade" }),
    status: discipleshipMembershipStatusEnum("status")
      .notNull()
      .default("active"),
    /** Consent for the discipler to see a WhatsApp shortcut to this disciple. */
    sharesPhone: boolean("shares_phone").notNull().default(false),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    lastContactedAt: timestamp("last_contacted_at", { withTimezone: true }),
    contactCount: integer("contact_count").notNull().default(0),
    /** Status the discipler was last alerted about; alerts fire only on change. */
    lastKnownStatus: text("last_known_status"),
  },
  (t) => [
    // Several groups per person (user, 29 October; migration 0077), once in each group.
    uniqueIndex("discipleship_memberships_active_group_member_idx")
      .on(t.groupId, t.memberUserId)
      .where(sql`${t.status} = 'active'`),
    index("discipleship_memberships_member_idx").on(t.memberUserId, t.status),
    index("discipleship_memberships_group_status_idx").on(t.groupId, t.status),
  ],
);

export const discipleshipPrompts = pgTable(
  "discipleship_prompts",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => discipleshipGroups.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("discipleship_prompts_group_created_idx").on(t.groupId, t.createdAt),
  ],
);

export const discipleshipPromptResponses = pgTable(
  "discipleship_prompt_responses",
  {
    id: serial("id").primaryKey(),
    promptId: integer("prompt_id")
      .notNull()
      .references(() => discipleshipPrompts.id, { onDelete: "cascade" }),
    discipleEnrollmentId: integer("disciple_enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    leaderReply: text("leader_reply"),
    leaderRepliedAt: timestamp("leader_replied_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("discipleship_prompt_responses_prompt_disciple_idx").on(
      t.promptId,
      t.discipleEnrollmentId,
    ),
  ],
);

/** The discipler's private follow-up log for one disciple. */
export const discipleshipContactLogs = pgTable(
  "discipleship_contact_logs",
  {
    id: serial("id").primaryKey(),
    membershipId: integer("membership_id")
      .notNull()
      .references(() => discipleshipMemberships.id, { onDelete: "cascade" }),
    kind: discipleshipContactKindEnum("kind").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("discipleship_contact_logs_membership_created_idx").on(
      t.membershipId,
      t.createdAt,
    ),
  ],
);

export const discipleshipPrayerRequests = pgTable(
  "discipleship_prayer_requests",
  {
    id: serial("id").primaryKey(),
    groupId: integer("group_id")
      .notNull()
      .references(() => discipleshipGroups.id, { onDelete: "cascade" }),
    discipleEnrollmentId: integer("disciple_enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    status: discipleshipPrayerStatusEnum("status").notNull().default("open"),
    answerNote: text("answer_note"),
    prayedAt: timestamp("prayed_at", { withTimezone: true }),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("discipleship_prayer_requests_group_created_idx").on(t.groupId, t.createdAt),
  ],
);

/** A learner's question on a podcast episode, routed to their active discipler. */
export const discipleshipEpisodeQuestions = pgTable(
  "discipleship_episode_questions",
  {
    id: serial("id").primaryKey(),
    askerEnrollmentId: integer("asker_enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    groupId: integer("group_id")
      .notNull()
      .references(() => discipleshipGroups.id, { onDelete: "cascade" }),
    disciplerEnrollmentId: integer("discipler_enrollment_id")
      .notNull()
      .references(() => sogpEnrollments.id, { onDelete: "cascade" }),
    episodeGuid: text("episode_guid").notNull(),
    episodeTitle: text("episode_title").notNull(),
    body: text("body").notNull(),
    reply: text("reply"),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    askerUnread: boolean("asker_unread").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("discipleship_episode_questions_group_created_idx").on(t.groupId, t.createdAt),
    index("discipleship_episode_questions_asker_idx").on(t.askerEnrollmentId, t.createdAt),
    check("discipleship_episode_questions_body_check", sql`length(trim(${t.body})) between 1 and 2000`),
  ],
);


/** V2 reporting declarations: no duplicated devotional facts or ministry activity rows. */
export const dailyReportDeclarations = pgTable("daily_report_declarations", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportDate: date("report_date", { mode: "string" }).notNull(),
  category: text("category").$type<"devotional" | "ministry" | "meetings">().notNull(),
  declaration: text("declaration").$type<"confirmed" | "nil">().notNull(),
  actorUserId: text("actor_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.reportDate, t.category] }),
  index("daily_report_declarations_date_idx").on(t.reportDate, t.userId),
  check("daily_report_declaration_category_check", sql`(${t.category} = 'devotional' and ${t.declaration} = 'confirmed') or (${t.category} in ('ministry', 'meetings') and ${t.declaration} = 'nil')`),
  check("daily_report_declaration_actor_check", sql`${t.actorUserId} = ${t.userId}`),
]);

/**
 * Online ministry (Pastor, 11 December 2026; migration 0085): where someone shared the word
 * online on a day, apart from evangelism and discipleship. Keys from ONLINE_PLATFORMS.
 */
export const onlineMinistryShares = pgTable("online_ministry_shares", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  shareDate: date("share_date", { mode: "string" }).notNull(),
  platforms: text("platforms").array().notNull().default(sql`'{}'`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ name: "online_ministry_shares_pkey", columns: [t.userId, t.shareDate] }),
  index("online_ministry_shares_date_idx").on(t.shareDate, t.userId),
  check("online_ministry_shares_platforms_check", sql`cardinality(${t.platforms}) between 1 and 12`),
]);

/**
 * Why someone answered No to a part of the day's report (Pastor, 21 October;
 * migration 0075). Both ministry parts No also records the Ministry "nil"
 * declaration, so report statuses read as before.
 */
export const dailyReportNoReasons = pgTable("daily_report_no_reasons", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportDate: date("report_date", { mode: "string" }).notNull(),
  part: text("part").$type<"evangelism" | "discipleship" | "meetings" | "online">().notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ name: "daily_report_no_reasons_pk", columns: [t.userId, t.reportDate, t.part] }),
  index("daily_report_no_reasons_date_idx").on(t.reportDate, t.userId),
  check("daily_report_no_reasons_part_check", sql`${t.part} in ('evangelism', 'discipleship', 'meetings', 'online')`),
  check("daily_report_no_reasons_reason_check", sql`char_length(trim(${t.reason})) between 3 and 300`),
]);

/**
 * A teaching or prayer meeting someone led or attended (migration 0075). The
 * activity row keeps the canonical numbers: `title` the teaching emphasis,
 * `location` the venue, `attendance` workers plus members.
 */
export const meetingReportDetails = pgTable("meeting_report_details", {
  activityId: integer("activity_id").primaryKey().references(() => ministryActivities.id, { onDelete: "cascade" }),
  role: text("role").$type<"led" | "attended">().notNull(),
  /** Lagos wall-clock times; an end before the start runs into the next day. */
  startsAt: time("starts_at"),
  endsAt: time("ends_at"),
  workers: integer("workers"),
  members: integer("members"),
  peopleBrought: integer("people_brought").notNull().default(0),
}, (t) => [
  check("meeting_report_details_role_check", sql`${t.role} in ('led', 'attended')`),
  check("meeting_report_details_brought_check", sql`${t.peopleBrought} between 0 and 50`),
]);

/** Companion table leaves legacy ministry_activities reads compatible before migration. */
export const dailyReportMeetingDetails = pgTable("daily_report_meeting_details", {
  activityId: integer("activity_id").primaryKey().references(() => ministryActivities.id, { onDelete: "cascade" }),
  reportingRole: text("reporting_role").$type<"leader" | "worker" | "member">().notNull(),
  taught: text("taught"),
  actorUserId: text("actor_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("daily_report_meeting_details_actor_idx").on(t.actorUserId),
  check("daily_report_meeting_role_check", sql`${t.reportingRole} in ('leader', 'worker', 'member')`),
  check("daily_report_meeting_taught_check", sql`(${t.reportingRole} = 'leader' and ${t.taught} is not null and length(trim(${t.taught})) between 1 and 500) or (${t.reportingRole} in ('worker', 'member') and ${t.taught} is null)`),
]);

// Church organisation is independent from auth roles and geographic community units.
export const churchBranches = pgTable("church_branches", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("church_branches_name_idx").on(t.name)]);

export const churchUnits = pgTable("church_units", {
  id: serial("id").primaryKey(),
  branchId: integer("branch_id").notNull().references(() => churchBranches.id),
  name: text("name").notNull(),
}, (t) => [uniqueIndex("church_units_branch_name_idx").on(t.branchId, t.name)]);

export const churchAssignments = pgTable("church_assignments", {
  userId: text("user_id").primaryKey().references(() => users.id),
  role: text("role").notNull(),
  branchId: integer("branch_id").references(() => churchBranches.id),
  unitId: integer("unit_id").references(() => churchUnits.id),
  supervisorId: text("supervisor_id").references(() => users.id),
  assignedBy: text("assigned_by").notNull().references(() => users.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("church_assignments_supervisor_idx").on(t.supervisorId),
  index("church_assignments_branch_idx").on(t.branchId),
  index("church_assignments_unit_idx").on(t.unitId),
  uniqueIndex("church_assignments_one_pastor_idx").on(t.role).where(sql`${t.role} = 'pastor'`),
  check("church_assignment_shape", sql`(${t.role} = 'pastor' and ${t.branchId} is null and ${t.unitId} is null and ${t.supervisorId} is null) or (${t.role} = 'branch_pastor' and ${t.unitId} is null and ${t.supervisorId} is not null) or (${t.role} in ('unit_leader', 'worker') and ${t.branchId} is not null and ${t.unitId} is not null and ${t.supervisorId} is not null)`),
  check("church_assignment_no_self_supervision", sql`${t.supervisorId} is null or ${t.supervisorId} <> ${t.userId}`),
]);

export const dailyReportPreferences = pgTable("daily_report_preferences", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  pushEnabled: boolean("push_enabled").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Branch Pastors can oversee multiple explicitly assigned church branches. */
export const churchBranchPastors = pgTable("church_branch_pastors", {
  userId: text("user_id").notNull().references(() => churchAssignments.userId, { onDelete: "cascade" }),
  branchId: integer("branch_id").notNull().references(() => churchBranches.id),
}, (t) => [primaryKey({ columns: [t.userId, t.branchId] }), index("church_branch_pastors_branch_idx").on(t.branchId)]);

/** Ordinary church membership is distinct from organisational appointment. */
export const churchBranchMemberships = pgTable("church_branch_memberships", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").notNull().references(() => churchBranches.id),
  assignedBy: text("assigned_by").notNull().references(() => users.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("church_branch_memberships_branch_idx").on(t.branchId)]);

/** Operational branch placement for an SOGP enrolment, including non-members. */
export const sogpEnrollmentBranches = pgTable("sogp_enrollment_branches", {
  enrollmentId: integer("enrollment_id").primaryKey().references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  branchId: integer("branch_id").notNull().references(() => churchBranches.id),
  assignedBy: text("assigned_by").notNull().references(() => users.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("sogp_enrollment_branches_branch_idx").on(t.branchId)]);

export const sogpBranchTransferStatusEnum = pgEnum("sogp_branch_transfer_status", [
  "pending",
  "accepted",
  "declined",
  "cancelled",
]);

/** Audit trail for immediate branch-to-branch enrollee transfers. */
export const sogpBranchTransfers = pgTable("sogp_branch_transfers", {
  id: serial("id").primaryKey(),
  enrollmentId: integer("enrollment_id").notNull().references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  fromBranchId: integer("from_branch_id").references(() => churchBranches.id),
  toBranchId: integer("to_branch_id").notNull().references(() => churchBranches.id),
  requestedBy: text("requested_by").notNull().references(() => users.id),
  respondedBy: text("responded_by").references(() => users.id),
  status: sogpBranchTransferStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("sogp_branch_transfers_pending_enrollment_idx").on(t.enrollmentId).where(sql`${t.status} = 'pending'`),
  index("sogp_branch_transfers_destination_idx").on(t.toBranchId, t.status),
]);

/** Private-first contacts are isolated from every legacy staff reader/export. */
export const privateMinistryContacts = pgTable("private_ministry_contacts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  requestKey: text("request_key").notNull(),
  name: text("name").notNull(), phone: text("phone"), email: text("email"), note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("private_ministry_contacts_request_idx").on(t.userId, t.requestKey),
  index("private_ministry_contacts_owner_idx").on(t.userId, t.id),
  check("private_ministry_contacts_required_check", sql`length(trim(${t.name})) between 2 and 80 and (${t.phone} is null or length(trim(${t.phone})) between 7 and 30)`),
]);

/**
 * One follow-up by a member with a person they look after: an enrollee they
 * own (`pastor_assignments`) or one of their private contacts. Exactly one
 * subject per row; owner-only (migration 0064).
 */
export const peopleFollowUpLogs = pgTable("people_follow_up_logs", {
  id: serial("id").primaryKey(),
  ownerUserId: text("owner_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  enrollmentId: integer("enrollment_id").references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  privateContactId: integer("private_contact_id").references(() => privateMinistryContacts.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"whatsapp" | "call" | "visit" | "message" | "note">().notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("people_follow_up_logs_enrollment_idx").on(t.enrollmentId, t.createdAt),
  index("people_follow_up_logs_contact_idx").on(t.privateContactId, t.createdAt),
  index("people_follow_up_logs_owner_idx").on(t.ownerUserId),
  check("people_follow_up_logs_subject_check", sql`(${t.enrollmentId} IS NULL) <> (${t.privateContactId} IS NULL)`),
  check("people_follow_up_logs_kind_check", sql`${t.kind} in ('whatsapp','call','visit','message','note')`),
  check("people_follow_up_logs_note_check", sql`${t.note} IS NULL OR length(${t.note}) <= 500`),
]);

/** A WhatsApp group invite a member shared with one of their private contacts (migration 0064). */
export const privateContactInvites = pgTable("private_contact_invites", {
  id: serial("id").primaryKey(),
  ownerUserId: text("owner_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  privateContactId: integer("private_contact_id").notNull().references(() => privateMinistryContacts.id, { onDelete: "cascade" }),
  groupId: integer("group_id").notNull().references(() => discipleshipGroups.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("private_contact_invites_contact_idx").on(t.privateContactId, t.createdAt)]);

/** A learner asked to hear when Advanced SOGP opens; one row per learner (migration 0065). */
export const advancedSogpInterest = pgTable("advanced_sogp_interest", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("advanced_sogp_interest_user_idx").on(t.userId)]);

/**
 * A learner's chapter-a-day Bible reading plan (Pastor, 18 October; migration
 * 0068). One row per learner; each day's reading follows on from the last log.
 */
export const bibleReadingPlans = pgTable("bible_reading_plans", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  chaptersPerDay: integer("chapters_per_day").notNull(),
  startBook: text("start_book").notNull(),
  startChapter: integer("start_chapter").notNull(),
  /** The report day the plan was set; logs before it don't move the plan on. */
  startedOn: date("started_on", { mode: "string" }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  check("bible_reading_plans_chapters_check", sql`${t.chaptersPerDay} between 1 and 50`),
  check("bible_reading_plans_start_chapter_check", sql`${t.startChapter} >= 1`),
]);

/** The day's Teaching report: SOGP, podcast or both, plus an optional note (migration 0068). */
export const dailyTeachingReports = pgTable("daily_teaching_reports", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportDate: date("report_date", { mode: "string" }).notNull(),
  /** What Pleros recorded: 'none' when the day's teaching was Other only (migration 0074). */
  source: text("source").$type<"sogp" | "podcast" | "both" | "none">().notNull(),
  /** A teaching from elsewhere (migration 0074): a Sunday service, a sermon on YouTube. */
  otherTitle: text("other_title"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.reportDate] }),
  check("daily_teaching_reports_source_check", sql`${t.source} in ('sogp', 'podcast', 'both', 'none')`),
  check("daily_teaching_reports_other_title_check", sql`${t.otherTitle} is null or char_length(${t.otherTitle}) between 1 and 200`),
  check("daily_teaching_reports_something_check", sql`${t.source} <> 'none' or ${t.otherTitle} is not null`),
  check("daily_teaching_reports_note_check", sql`${t.note} is null or length(${t.note}) <= 500`),
]);

/**
 * What the report pop-ups add to a ministry activity (migration 0068):
 * evangelism style (broadcast or one-to-one), the discipleship actions ticked,
 * and per-person outcomes keyed by report contact key ("private:12").
 */
export const ministryReportDetails = pgTable("ministry_report_details", {
  activityId: integer("activity_id").primaryKey().references(() => ministryActivities.id, { onDelete: "cascade" }),
  style: text("style").$type<"broadcast" | "direct">(),
  actions: text("actions").array().notNull().default(sql`'{}'`),
  contactOutcomes: jsonb("contact_outcomes").$type<Record<string, ("saved" | "filled" | "healed")[]>>().notNull().default(sql`'{}'::jsonb`),
}, (t) => [
  check("ministry_report_details_style_check", sql`${t.style} is null or ${t.style} in ('broadcast', 'direct')`),
]);

/** Canonical numerical projections remain in ministry_activities. */
export const ministryReportEntries = pgTable("ministry_report_entries", {
  activityId: integer("activity_id").primaryKey().references(() => ministryActivities.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  requestKey: text("request_key").notNull(), method: text("method").notNull(), context: text("context"),
  enteredOutcomes: jsonb("entered_outcomes").$type<Partial<Record<import("../community/ministry-report").MinistryFieldKey, string>>>().notNull(),
}, (t) => [uniqueIndex("ministry_report_entries_request_idx").on(t.userId, t.requestKey)]);

/** Removing a report association does not remove its contact/history. */
export const ministryReportContacts = pgTable("ministry_report_contacts", {
  id: serial("id").primaryKey(),
  activityId: integer("activity_id").notNull().references(() => ministryActivities.id, { onDelete: "cascade" }),
  privateContactId: integer("private_contact_id").references(() => privateMinistryContacts.id),
  legacyContactId: integer("legacy_contact_id").references(() => outreachContacts.id, { onDelete: "cascade" }),
}, (t) => [
  uniqueIndex("ministry_report_contacts_private_idx").on(t.activityId, t.privateContactId),
  uniqueIndex("ministry_report_contacts_legacy_idx").on(t.activityId, t.legacyContactId),
  index("ministry_report_contacts_private_contact_idx").on(t.privateContactId),
  index("ministry_report_contacts_legacy_contact_idx").on(t.legacyContactId),
  check("ministry_report_contacts_one_source_check", sql`(${t.privateContactId} is not null and ${t.legacyContactId} is null) or (${t.privateContactId} is null and ${t.legacyContactId} is not null)`),
]);

export const churchSharedMeetings = pgTable("church_shared_meetings", {
  id: serial("id").primaryKey(),
  unitId: integer("unit_id").notNull().references(() => churchUnits.id),
  creatorUserId: text("creator_user_id").notNull().references(() => users.id),
  requestKey: text("request_key").notNull(),
  kind: text("kind").$type<"teaching_meeting" | "prayer_meeting">().notNull(),
  meetingDate: date("meeting_date", { mode: "string" }).notNull(),
  subject: text("subject"), venue: text("venue"),
  startsAt: timestamp("starts_at", { withTimezone: true }), endsAt: timestamp("ends_at", { withTimezone: true }),
  totalAttendance: integer("total_attendance").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("church_shared_meetings_request_idx").on(t.creatorUserId, t.requestKey),
  index("church_shared_meetings_unit_date_idx").on(t.unitId, t.meetingDate),
  check("church_shared_meetings_shape_check", sql`(${t.kind} = 'teaching_meeting' and length(trim(${t.subject})) between 1 and 500 and ${t.subject} is not null and ${t.venue} is null and ${t.startsAt} is null and ${t.endsAt} is null) or (${t.kind} = 'prayer_meeting' and ${t.subject} is null and length(trim(${t.venue})) between 1 and 120 and ${t.venue} is not null and ${t.startsAt} is not null and ${t.endsAt} > ${t.startsAt} and ${t.endsAt} is not null)`),
  check("church_shared_meetings_total_check", sql`${t.totalAttendance} between 0 and 100000`),
]);

export const churchMeetingReports = pgTable("church_meeting_reports", {
  meetingId: integer("meeting_id").notNull().references(() => churchSharedMeetings.id),
  userId: text("user_id").notNull().references(() => users.id),
  activityId: integer("activity_id").notNull().references(() => ministryActivities.id, { onDelete: "cascade" }),
  participation: text("participation").$type<"leader" | "worker" | "disciple">().notNull(),
  attended: boolean("attended").notNull(), peopleBrought: integer("people_brought").notNull(),
}, (t) => [
  primaryKey({ columns: [t.meetingId, t.userId] }),
  uniqueIndex("church_meeting_reports_activity_idx").on(t.activityId),
  index("church_meeting_reports_user_idx").on(t.userId, t.meetingId),
  check("church_meeting_reports_participation_check", sql`${t.participation} in ('leader', 'worker', 'disciple')`),
  check("church_meeting_reports_brought_check", sql`${t.peopleBrought} between 0 and 50`),
]);

/**
 * The guided tour for new learners (user, 24 November; migration 0080): where
 * they are, the path and plan mode they picked, and whether it's done or
 * skipped, so it resumes on any device and never shows again once over.
 */
export const learningTourProgress = pgTable("learning_tour_progress", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").$type<"active" | "done" | "skipped">().notNull().default("active"),
  step: text("step"),
  path: text("path").$type<"sogp" | "podcast" | "doctrinal" | "video">(),
  planMode: text("plan_mode").$type<"suggested" | "own">(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, t => [
  check("learning_tour_progress_status_check", sql`${t.status} in ('active','done','skipped')`),
  check("learning_tour_progress_path_check", sql`${t.path} is null or ${t.path} in ('sogp','podcast','doctrinal','video')`),
  check("learning_tour_progress_mode_check", sql`${t.planMode} is null or ${t.planMode} in ('suggested','own')`),
  check("learning_tour_progress_step_check", sql`${t.step} is null or length(${t.step}) between 1 and 40`),
]);

/** Explicit learner choices only: reads and migration never populate this table. */
export const sogpLearningPreferences = pgTable("sogp_learning_preferences", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  // "doctrinal" (migration 0079): a plan of Library teachings, one a day, under "teaching:<id>" keys.
  // "video" (migration 0090): videos from the Video series, one or two a day, under "video:<series>:<id>" keys.
  path: text("path").$type<"traditional" | "podcast_one" | "podcast_two" | "doctrinal" | "video">().notNull(),
  episodesPerDay: integer("episodes_per_day").notNull(),
  hasPodcastPlan: boolean("has_podcast_plan").notNull().default(false),
  revision: integer("revision").notNull().default(1),
  // The Doctrinal path's level (migration 0083): each level is its own path. Null means Level 1.
  doctrinalLevel: integer("doctrinal_level"),
  // The Lagos day they began following new podcast episodes (migration 0088); null when they don't.
  followsNewSince: date("follows_new_since"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
  check("sogp_learning_preferences_doctrinal_level_check", sql`${t.doctrinalLevel} is null or ${t.doctrinalLevel} between 1 and 4`),
  check("sogp_learning_preferences_path_check", sql`${t.path} in ('traditional','podcast_one','podcast_two','doctrinal','video')`),
  check("sogp_learning_preferences_pace_check", sql`${t.episodesPerDay} in (1,2) and (${t.path} in ('traditional','video') or (${t.path} in ('podcast_one','doctrinal') and ${t.episodesPerDay} = 1) or (${t.path} = 'podcast_two' and ${t.episodesPerDay} = 2))`),
  check("sogp_learning_preferences_revision_check", sql`${t.revision} > 0`),
]);

/** History contains references, not completion facts; listens stay canonical. */
export const sogpLearningPlanItems = pgTable("sogp_learning_plan_items", {
  userId: text("user_id").notNull().references(() => sogpLearningPreferences.userId, { onDelete: "cascade" }),
  source: text("source").$type<"queue" | "history">().notNull(),
  position: integer("position").notNull(),
  episodeGuid: text("episode_guid").notNull(),
  // Queued to hear again at this moment (migration 0089); null for a first listen.
  againSince: timestamp("again_since", { withTimezone: true }),
}, t => [
  primaryKey({ columns: [t.userId,t.source,t.position] }),
  uniqueIndex("sogp_learning_plan_items_episode_idx").on(t.userId,t.episodeGuid),
  check("sogp_learning_plan_items_source_check", sql`${t.source} in ('queue','history')`),
  check("sogp_learning_plan_items_position_check", sql`${t.position} >= 0`),
  check("sogp_learning_plan_items_guid_check", sql`length(trim(${t.episodeGuid})) > 0`),
]);

/** Each time a finished episode was heard again (migration 0089). The first listen stays in `podcastEpisodeProgress`. */
export const sogpEpisodeRelistens = pgTable("sogp_episode_relistens", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  episodeGuid: text("episode_guid").notNull(),
  heardAt: timestamp("heard_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("sogp_episode_relistens_user_heard_idx").on(t.userId,t.heardAt), index("sogp_episode_relistens_heard_idx").on(t.heardAt)]);

/** Every podcast listen, first or again: read this for what was heard on a day, never for what's finished. */
export const podcastListens = pgView("podcast_listens", {
  userId: text("user_id").notNull(),
  episodeGuid: text("episode_guid").notNull(),
  listenedAt: timestamp("listened_at", { withTimezone: true }).notNull(),
}).existing();

/** Position is independent of listens, plan ordering and the active path. */
export const sogpEpisodePlayback = pgTable("sogp_episode_playback", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  episodeGuid: text("episode_guid").notNull(),
  positionSeconds: doublePrecision("position_seconds").notNull(),
  revision: integer("revision").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
  primaryKey({ columns: [t.userId,t.episodeGuid] }),
  check("sogp_episode_playback_position_check", sql`${t.positionSeconds} >= 0 and ${t.positionSeconds} < 'Infinity'::float8`),
  check("sogp_episode_playback_revision_check", sql`${t.revision} > 0`),
]);

/** Learner requests never mutate ownership or accepted group memberships. */
export const sogpFollowUpRequests = pgTable("sogp_follow_up_requests", {
  id: serial("id").primaryKey(),
  enrollmentId: integer("enrollment_id").notNull().references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  previousFollowUpUserId: text("previous_follow_up_user_id").references(() => users.id, { onDelete: "set null" }),
  reason: text("reason").notNull(),
  status: text("status").$type<"pending" | "resolved" | "declined">().notNull().default("pending"),
  reviewedBy: text("reviewed_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
}, t => [
  uniqueIndex("sogp_follow_up_requests_one_pending_idx").on(t.enrollmentId).where(sql`${t.status} = 'pending'`),
  index("sogp_follow_up_requests_history_idx").on(t.enrollmentId, t.createdAt),
  index("sogp_follow_up_requests_previous_owner_idx").on(t.previousFollowUpUserId),
  index("sogp_follow_up_requests_reviewer_idx").on(t.reviewedBy),
  index("sogp_follow_up_requests_queue_idx").on(t.createdAt).where(sql`${t.status} = 'pending'`),
  check("sogp_follow_up_requests_reason_check", sql`length(trim(${t.reason})) between 1 and 2000`),
  check("sogp_follow_up_requests_status_check", sql`${t.status} in ('pending','resolved','declined')`),
]);

export const sogpGroupReviews = pgTable("sogp_group_reviews", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => discipleshipGroups.id, { onDelete: "cascade" }),
  scheduledBy: text("scheduled_by").notNull().references(() => users.id),
  requestKey: text("request_key").notNull(),
  title: text("title").notNull(), venue: text("venue").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
  uniqueIndex("sogp_group_reviews_request_idx").on(t.scheduledBy, t.requestKey),
  index("sogp_group_reviews_group_time_idx").on(t.groupId, t.startsAt),
  check("sogp_group_reviews_time_check", sql`${t.endsAt} > ${t.startsAt}`),
  check("sogp_group_reviews_title_check", sql`length(trim(${t.title})) between 1 and 160`),
  check("sogp_group_reviews_venue_check", sql`length(trim(${t.venue})) between 1 and 300`),
]);
export const sogpGroupReviewAttendance = pgTable("sogp_group_review_attendance", {
  reviewId: integer("review_id").notNull().references(() => sogpGroupReviews.id, { onDelete: "cascade" }),
  enrollmentId: integer("enrollment_id").notNull().references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  status: text("status").$type<"attended" | "missed">().notNull(),
  confirmedBy: text("confirmed_by").references(() => users.id, { onDelete: "set null" }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }).notNull().defaultNow(),
  /** First confirmation, kept when a lead corrects attendance within the allowed window. */
  originalStatus: text("original_status").$type<"attended" | "missed">(),
  originalConfirmedAt: timestamp("original_confirmed_at", { withTimezone: true }),
}, t => [
  primaryKey({ columns: [t.reviewId, t.enrollmentId] }),
  index("sogp_group_review_attendance_enrollment_idx").on(t.enrollmentId, t.reviewId),
  index("sogp_group_review_attendance_actor_idx").on(t.confirmedBy),
  check("sogp_group_review_attendance_status_check", sql`${t.status} in ('attended','missed')`),
  check("sogp_group_review_attendance_original_status_check", sql`${t.originalStatus} is null or ${t.originalStatus} in ('attended','missed')`),
]);

export const sogpReviewMakeups = pgTable("sogp_review_makeups", {
  id: serial("id").primaryKey(),
  reviewId: integer("review_id").notNull(), enrollmentId: integer("enrollment_id").notNull(),
  offeredBy: text("offered_by").notNull().references(() => users.id), requestKey: text("request_key").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(), endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  venue: text("venue").notNull(),
  status: text("status").$type<"offered" | "chosen" | "attended" | "missed">().notNull().default("offered"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  chosenAt: timestamp("chosen_at", { withTimezone: true }),
  confirmedBy: text("confirmed_by").references(() => users.id, { onDelete: "set null" }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
}, t => [
  foreignKey({ name: "sogp_review_makeups_original_fk", columns: [t.reviewId,t.enrollmentId], foreignColumns: [sogpGroupReviewAttendance.reviewId,sogpGroupReviewAttendance.enrollmentId] }).onDelete("cascade"),
  uniqueIndex("sogp_review_makeups_request_idx").on(t.offeredBy,t.requestKey),
  uniqueIndex("sogp_review_makeups_one_choice_idx").on(t.reviewId,t.enrollmentId).where(sql`${t.status} in ('chosen','attended')`),
  index("sogp_review_makeups_original_idx").on(t.reviewId,t.enrollmentId,t.startsAt),
  index("sogp_review_makeups_enrollment_idx").on(t.enrollmentId), index("sogp_review_makeups_actor_idx").on(t.confirmedBy),
  check("sogp_review_makeups_time_check", sql`${t.endsAt} > ${t.startsAt}`),
  check("sogp_review_makeups_venue_check", sql`length(trim(${t.venue})) between 1 and 300`),
  check("sogp_review_makeups_status_check", sql`${t.status} in ('offered','chosen','attended','missed')`),
]);

/** How a new enrolment reached its follow-up owner; link arrivals record the learner's choice. */
export const sogpFollowUpRoutes = pgTable("sogp_follow_up_routes", {
  enrollmentId: integer("enrollment_id").primaryKey().references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  source: text("source").$type<"code" | "link" | "geography">().notNull(),
  ownerUserId: text("owner_user_id").references(() => users.id, { onDelete: "set null" }),
  choice: text("choice").$type<"accepted" | "requested">(),
  chosenAt: timestamp("chosen_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
  index("sogp_follow_up_routes_owner_idx").on(t.ownerUserId),
  check("sogp_follow_up_routes_source_check", sql`${t.source} in ('code','link','geography')`),
  check("sogp_follow_up_routes_choice_check", sql`${t.choice} is null or ${t.choice} in ('accepted','requested')`),
]);

/** In-app discipleship group invitations; membership exists only after acceptance. */
export const discipleshipGroupInvitations = pgTable("discipleship_group_invitations", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").notNull().references(() => discipleshipGroups.id, { onDelete: "cascade" }),
  recipientEnrollmentId: integer("recipient_enrollment_id").notNull().references(() => sogpEnrollments.id, { onDelete: "cascade" }),
  /** The recipient as a person (migration 0069; trigger-filled). */
  recipientUserId: text("recipient_user_id").references(() => users.id, { onDelete: "cascade" }),
  invitedBy: text("invited_by").references(() => users.id, { onDelete: "set null" }),
  origin: text("origin").$type<"referral" | "in_app">().notNull(),
  status: text("status").$type<"pending" | "accepted" | "declined" | "withdrawn">().notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
}, t => [
  uniqueIndex("discipleship_group_invitations_pending_idx").on(t.groupId, t.recipientEnrollmentId).where(sql`${t.status} = 'pending'`),
  index("discipleship_group_invitations_recipient_idx").on(t.recipientEnrollmentId, t.status),
  index("discipleship_group_invitations_recipient_user_idx").on(t.recipientUserId, t.status),
  index("discipleship_group_invitations_group_idx").on(t.groupId, t.status),
  check("discipleship_group_invitations_origin_check", sql`${t.origin} in ('referral','in_app')`),
  check("discipleship_group_invitations_status_check", sql`${t.status} in ('pending','accepted','declined','withdrawn')`),
]);

/**
 * Partner gifts (user, 10 November; migration 0078): reported from the
 * dashboard Partner tab (bank, cash, other) or, for online gifts Paystack
 * confirms while signed in, recorded once per reference. Only admins read
 * them (/admin/giving). Minor units.
 */
export const partnerGifts = pgTable("partner_gifts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
  currency: text("currency").notNull(),
  channel: text("channel").notNull(),
  givenOn: date("given_on", { mode: "string" }).notNull(),
  note: text("note"),
  paystackReference: text("paystack_reference"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("partner_gifts_user_idx").on(t.userId, t.givenOn),
  uniqueIndex("partner_gifts_paystack_reference_idx").on(t.paystackReference),
  check("partner_gifts_amount_check", sql`${t.amountMinor} > 0`),
  check("partner_gifts_currency_check", sql`${t.currency} in ('NGN','USD')`),
  check("partner_gifts_channel_check", sql`${t.channel} in ('bank','online','cash','other')`),
  check("partner_gifts_note_len", sql`${t.note} is null or char_length(${t.note}) <= 280`),
]);
