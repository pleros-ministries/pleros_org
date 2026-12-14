import { getReviewGradingReadiness } from "@/lib/ppc-staff-workflows";

export type ReviewSubmission = {
  id: number;
  userId: string;
  lessonId: number;
  content: string;
  status: string;
  assignedToId: string | null;
  reviewerNote: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  studentName: string;
  studentEmail: string;
  lessonTitle: string;
  lessonNumber: number;
  levelId: number;
  responsePrompt: string | null;
  responseMarkingGuide: string | null;
};

export type ReviewStaffOption = {
  id: string;
  name: string;
  email: string;
};

export type ReviewStaffRole = "admin" | "instructor";

export type ReviewQueueClientProps = {
  submissions: ReviewSubmission[];
  currentStaffId: string;
  currentStaffRole: ReviewStaffRole;
  staffOptions: ReviewStaffOption[];
};

export type TabKey = "all" | "pending_review" | "approved" | "needs_revision";
export type AssignmentScope = "all" | "mine" | "unassigned";
export type AssigneeLabel = (assignedToId: string | null) => string;
export type GradingReadiness = ReturnType<typeof getReviewGradingReadiness>;

export const tabs: { key: TabKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending_review", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "needs_revision", label: "Needs revision" },
];

export const submissionTableColumns = ["Student", "Lesson", "Status", "Assignment", "Submitted"];

export const gradingBlockedTitle =
  "Prompt, marking guide, and response are required before grading.";

// Fixed locales and time zone keep the server and client render identical.
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos" });
const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "Africa/Lagos",
});

export function formatDate(value: string) {
  return dateFormat.format(new Date(value));
}

export function formatSubmittedDate(submittedAt: string | null) {
  return submittedAt ? formatDate(submittedAt) : "No date";
}

export function formatShortSubmittedDate(submittedAt: string | null) {
  return submittedAt ? shortDateFormat.format(new Date(submittedAt)) : "No date";
}

export function statusBadgeVariant(status: string) {
  if (status === "approved") return "success";
  if (status === "needs_revision") return "warning";
  return "default";
}

export type ReadinessTone = "ready" | "pending" | "done";

export function readinessTone(
  readiness: GradingReadiness,
  status: string,
): ReadinessTone {
  if (readiness.canGrade) return "ready";
  return status === "pending_review" ? "pending" : "done";
}

export function gradingReadinessFor(
  submission: ReviewSubmission | null,
): GradingReadiness | null {
  if (!submission) return null;
  return getReviewGradingReadiness({
    status: submission.status,
    content: submission.content,
    responsePrompt: submission.responsePrompt,
    responseMarkingGuide: submission.responseMarkingGuide,
  });
}

export function sortedLevelIds(submissions: readonly ReviewSubmission[]) {
  return Array.from(new Set(submissions.map((submission) => submission.levelId))).sort(
    (left, right) => left - right,
  );
}

export function patchSubmission(
  submissions: ReviewSubmission[],
  submissionId: number,
  patch: Partial<ReviewSubmission>,
) {
  return submissions.map((submission) =>
    submission.id === submissionId ? { ...submission, ...patch } : submission,
  );
}

export function createAssigneeLabel(
  staffOptions: readonly ReviewStaffOption[],
  currentStaffId: string,
): AssigneeLabel {
  const staffNames = new Map(
    staffOptions.map((staff) => [
      staff.id,
      staff.id === currentStaffId ? "You" : staff.name,
    ]),
  );

  return (assignedToId) => {
    if (!assignedToId) {
      return "Unassigned";
    }

    return staffNames.get(assignedToId) ?? "Assigned";
  };
}
