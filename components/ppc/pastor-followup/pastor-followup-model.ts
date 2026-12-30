import { genderLabel } from "@/lib/sogp/enrollment";
import type { PastorEnrollee } from "@/lib/db/queries/pastor-followups";
import {
  cohortMoveLabel,
  getCohortMoveBlocker,
  matchesCohortMoveFilter,
  type CohortMoveFilter,
  type CohortMoveState,
  type CohortMoveTarget,
} from "@/lib/sogp/cohort-move";
import {
  fullnessLabel,
  fullnessRank,
  matchesFullnessFilter,
  type FullnessFilter,
} from "@/lib/sogp/fullness";
import {
  INACTIVE_STUDENT_STATUSES,
  STUDENT_STATUS_META,
  type StudentStatus,
} from "@/lib/sogp/student-status";

export type SortKey = "recent" | "name" | "least-contacted" | "lowest-progress" | "fullness";

export type StatusFilter = "all" | "not_active" | StudentStatus;

export type CohortFilter = number | "all";

export type CohortMoveStates = Record<number, CohortMoveState>;

export type SelectOption = { value: string | number; label: string };

export const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "not_active", label: "Not active" },
  ...(Object.keys(STUDENT_STATUS_META) as StudentStatus[]).map((status) => ({
    value: status,
    label: STUDENT_STATUS_META[status].label,
  })),
];

export const SORT_LABELS: Record<SortKey, string> = {
  recent: "Recently assigned",
  name: "Name (A–Z)",
  "least-contacted": "Least contacted",
  "lowest-progress": "Needs most attention (lowest progress)",
  fullness: "Fullness first",
};

export const SORT_OPTIONS: SelectOption[] = Object.entries(SORT_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export function matchesStatusFilter(status: StudentStatus, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "not_active") return INACTIVE_STUDENT_STATUSES.includes(status);
  return status === filter;
}

export function canMoveTo(enrollee: PastorEnrollee, target: CohortMoveTarget | null): boolean {
  return target !== null && getCohortMoveBlocker(enrollee, target) === null;
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  return `${day}d ago`;
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

const yesNo = (value: boolean) => (value ? "Yes" : "No");

const CSV_COLUMNS: Array<{
  header: string;
  value: (enrollee: PastorEnrollee, moveStates: CohortMoveStates) => string | number;
}> = [
  { header: "Name", value: (e) => e.name },
  { header: "Email", value: (e) => e.email },
  { header: "Phone", value: (e) => e.phone },
  { header: "Country", value: (e) => e.country },
  { header: "Region", value: (e) => e.region },
  { header: "Birth year", value: (e) => e.birthYear ?? "" },
  { header: "Gender", value: (e) => genderLabel(e.gender) },
  { header: "Cohort", value: (e) => e.cohortTitle },
  { header: "Enrollment status", value: (e) => e.status.replaceAll("_", " ") },
  { header: "Follow-up status", value: (e) => STUDENT_STATUS_META[e.followUpStatus].label },
  { header: "Fullness", value: (e) => fullnessLabel(e.fullness) },
  {
    header: "Cohort move",
    value: (e, moveStates) =>
      moveStates[e.enrollmentId] ? cohortMoveLabel(moveStates[e.enrollmentId]) : "",
  },
  { header: "Pastor", value: (e) => e.pastorName ?? "Unassigned" },
  { header: "Referral source", value: (e) => e.referralSource },
  { header: "Assigned at", value: (e) => e.assignedAt },
  { header: "Contact count", value: (e) => e.contactCount },
  { header: "Last contacted at", value: (e) => e.lastContactedAt ?? "" },
  { header: "WhatsApp consent", value: (e) => yesNo(e.whatsappConsent) },
  { header: "Prep days complete", value: (e) => e.preparationDaysComplete },
  { header: "Prep days total", value: (e) => e.preparationDaysTotal },
  { header: "Morning prayer days", value: (e) => e.morningPrayerDays },
  { header: "Review sessions complete", value: (e) => e.reviewSessionsComplete },
  { header: "Quizzes passed", value: (e) => e.quizzesPassed },
  { header: "Quizzes total", value: (e) => e.quizzesTotal },
  { header: "Responses approved", value: (e) => e.responsesApproved },
  { header: "Certificate issued", value: (e) => yesNo(e.certificateIssued) },
  { header: "Referred count", value: (e) => e.referredCount },
];

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function enrolleesToCsv(enrollees: PastorEnrollee[], moveStates: CohortMoveStates): string {
  const rows = [
    CSV_COLUMNS.map((column) => csvCell(column.header)).join(","),
    ...enrollees.map((enrollee) =>
      CSV_COLUMNS.map((column) => csvCell(column.value(enrollee, moveStates))).join(","),
    ),
  ];
  return rows.join("\n");
}

export function downloadEnrolleesCsv(enrollees: PastorEnrollee[], moveStates: CohortMoveStates) {
  const csv = enrolleesToCsv(enrollees, moveStates);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `enrollees-${date}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function progressScore(enrollee: PastorEnrollee): number {
  return (
    enrollee.preparationDaysComplete / enrollee.preparationDaysTotal +
    (enrollee.morningPrayerDays > 0 ? 1 : 0) +
    (enrollee.reviewSessionsComplete > 0 ? 1 : 0) +
    (enrollee.quizzesTotal > 0 ? enrollee.quizzesPassed / enrollee.quizzesTotal : 0)
  );
}

const byName = (a: PastorEnrollee, b: PastorEnrollee) => a.name.localeCompare(b.name);

const COMPARATORS: Record<SortKey, (a: PastorEnrollee, b: PastorEnrollee) => number> = {
  recent: (a, b) => b.assignedAt.localeCompare(a.assignedAt),
  name: byName,
  "least-contacted": (a, b) => {
    if (a.contactCount !== b.contactCount) return a.contactCount - b.contactCount;
    return (a.lastContactedAt ?? "").localeCompare(b.lastContactedAt ?? "");
  },
  "lowest-progress": (a, b) => progressScore(a) - progressScore(b),
  fullness: (a, b) => fullnessRank(a.fullness) - fullnessRank(b.fullness) || byName(a, b),
};

export function sortEnrollees(enrollees: PastorEnrollee[], sortKey: SortKey): PastorEnrollee[] {
  return [...enrollees].sort(COMPARATORS[sortKey] ?? COMPARATORS.recent);
}

export type EnrolleeFilters = {
  fullness: FullnessFilter;
  cohort: CohortFilter;
  status: StatusFilter;
  move: CohortMoveFilter;
};

export function filterEnrollees(
  enrollees: PastorEnrollee[],
  filters: EnrolleeFilters,
  moveStates: CohortMoveStates,
  moveTarget: CohortMoveTarget | null,
): PastorEnrollee[] {
  return enrollees.filter(
    (item) =>
      matchesFullnessFilter(item.fullness, filters.fullness) &&
      (filters.cohort === "all" || item.cohortId === filters.cohort) &&
      matchesStatusFilter(item.followUpStatus, filters.status) &&
      matchesCohortMoveFilter(
        moveStates[item.enrollmentId],
        canMoveTo(item, moveTarget),
        filters.move,
      ),
  );
}

export function searchEnrollees(enrollees: PastorEnrollee[], search: string): PastorEnrollee[] {
  const query = search.trim().toLowerCase();
  if (!query) return enrollees;
  return enrollees.filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.email.toLowerCase().includes(query) ||
      item.phone.includes(query),
  );
}

export type ProgressCounts = {
  prepDone: number;
  prepStarted: number;
  morningPrayerActive: number;
  quizzesDone: number;
  responsesApproved: number;
  certified: number;
  referring: number;
  notContacted: number;
  completed: number;
};

const PROGRESS_TESTS: Record<keyof ProgressCounts, (enrollee: PastorEnrollee) => boolean> = {
  prepDone: (e) =>
    e.preparationDaysComplete !== 0 && e.preparationDaysComplete >= e.preparationDaysTotal,
  prepStarted: (e) =>
    e.preparationDaysComplete !== 0 && e.preparationDaysComplete < e.preparationDaysTotal,
  morningPrayerActive: (e) => e.morningPrayerDays > 0,
  quizzesDone: (e) => e.quizzesTotal > 0 && e.quizzesPassed >= e.quizzesTotal,
  responsesApproved: (e) => e.responsesApproved > 0,
  certified: (e) => e.certificateIssued,
  referring: (e) => e.referredCount > 0,
  notContacted: (e) => e.contactCount === 0,
  completed: (e) => e.status === "completed",
};

export function summariseProgress(enrollees: PastorEnrollee[]): ProgressCounts {
  const counts = Object.fromEntries(
    Object.keys(PROGRESS_TESTS).map((key) => [key, 0]),
  ) as ProgressCounts;
  for (const enrollee of enrollees) {
    for (const key of Object.keys(PROGRESS_TESTS) as Array<keyof ProgressCounts>) {
      if (PROGRESS_TESTS[key](enrollee)) counts[key] += 1;
    }
  }
  return counts;
}

export function emptyListMessage(hasAny: boolean, showAll: boolean): string {
  if (hasAny) return "No enrollees match your search or filter.";
  return showAll ? "No enrollees yet." : "No enrollees assigned yet.";
}

/** "Moved 3 to January cohort. Not moved: Ada Obi (reason)." */
export function moveResultText(
  targetTitle: string,
  moved: number,
  skipped: Array<{ enrollmentId: number; name: string; reason: string }>,
): string {
  const notMoved = skipped
    .map((row) => `${row.name || `#${row.enrollmentId}`} (${row.reason})`)
    .join("; ");
  return `Moved ${moved} to ${targetTitle}.${notMoved ? ` Not moved: ${notMoved}.` : ""}`;
}
