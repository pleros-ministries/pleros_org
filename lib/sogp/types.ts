export type SogpCohortStatus =
  | "draft"
  | "enrollment_open"
  | "preparing"
  | "active"
  | "completed"
  | "archived";

export type SogpEnrollmentStatus =
  | "enrolled"
  | "preparing"
  | "active"
  | "carryover"
  | "completed"
  | "withdrawn";

export type SogpLearnerState =
  | "preparing"
  | "active"
  | "carryover"
  | "completed"
  | "withdrawn";

export type SogpAssessmentPolicy = {
  requiredTrackCompletionPercent: number;
  requiredPrayerWatchPercent: number;
  requiredLiveClassPercent: number;
};

export const DEFAULT_SOGP_ASSESSMENT_POLICY: SogpAssessmentPolicy = {
  requiredTrackCompletionPercent: 100,
  requiredPrayerWatchPercent: 80,
  requiredLiveClassPercent: 80,
};

export type SogpEligibilityInput = {
  completedTracks: number;
  totalTracks: number;
  prayerDaysAttended: number;
  prayerDaysAvailable: number;
  liveClassesAttended: number;
  liveClassesTotal: number;
  policy: SogpAssessmentPolicy;
};

export type SogpEligibilityResult = {
  eligible: boolean;
  trackPercent: number;
  prayerPercent: number;
  liveClassPercent: number;
  unmet: Array<"tracks" | "prayer_watch" | "live_classes">;
};

export type SogpEnrollmentCreateInput = {
  cohortId: number;
  userId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string;
  countryCode: string;
  country: string;
  region: string;
  birthYear?: number | null;
  gender?: "male" | "female" | null;
  referralSource: string;
  whatsappConsent: boolean;
  reason?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmContent?: string | null;
  utmTerm?: string | null;
};

export type SogpDashboardTrack = {
  id: number;
  dayNumber: number | null;
  weekNumber: number;
  curriculumLevel: number;
  curriculumOrder: number;
  isRequired: boolean;
  liveSessionNumber: number | null;
  releaseAt: Date;
  lesson: {
    id: number;
    levelId: number;
    lessonNumber: number;
    title: string;
    audioUrl: string | null;
    notesContent: string | null;
    responsePrompt: string | null;
    status: "draft" | "published";
  };
  progress: {
    audioListened: boolean;
    notesRead: boolean;
    quizPassed: boolean;
    /** When it was first marked listened. */
    audioListenedAt?: Date | null;
    writtenApproved: boolean;
  };
  completed: boolean;
  /**
   * Whether the learner can currently open this day: it has been released
   * AND, when it belongs to week 2+, every required track in the prior
   * week has passed its quiz (and written response, where required).
   */
  accessible: boolean;
};

export type SogpDashboardData = {
  enrollment: {
    id: number;
    userId: string;
    name: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    countryCode: string;
    country: string;
    region: string;
    status: SogpEnrollmentStatus;
    telegramLinkedAt: Date | null;
  };
  cohort: {
    id: number;
    slug: string;
    title: string;
    status: SogpCohortStatus;
    startsAt: Date;
    endsAt: Date;
    preparationStartsAt: Date | null;
    telegramChannelUrl: string | null;
    telegramDiscussionUrl: string | null;
    telegramBotUsername: string | null;
    assessmentPolicy: SogpAssessmentPolicy;
  };
  learnerState: SogpLearnerState;
  tracks: SogpDashboardTrack[];
  liveClasses: Array<{
    id: number;
    title: string;
    startsAt: Date;
    endsAt: Date;
    youtubeLiveUrl: string | null;
    recordingUrl: string | null;
    isRequired: boolean;
    status: "scheduled" | "live" | "completed" | "cancelled";
  }>;
  prayerDaysAttended: number;
  liveClassesAttended: number;
  certificate: { verificationCode: string; issuedAt: Date; revokedAt: Date | null } | null;
  rewards: Array<{ rewardKey: string; label: string; grantedAt: Date }>;
  preparationDays: SogpPreparationDay[];
};

export type SogpPreparationResourceType =
  | "teaching"
  | "podcast"
  | "video"
  | "reading"
  | "gift"
  | "announcement";

export type SogpPreparationResource = {
  id: number;
  type: SogpPreparationResourceType;
  title: string;
  description: string | null;
  url: string;
  sortOrder: number;
};

export type SogpPreparationDay = {
  id: number;
  cohortId: number;
  publishDate: string;
  countdownLabel: string;
  introduction: string;
  status: "draft" | "published";
  resources: SogpPreparationResource[];
};
