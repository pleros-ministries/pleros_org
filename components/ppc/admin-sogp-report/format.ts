import type { AdminSogpReportCohort, AdminSogpReportSignupPoint } from "@/lib/admin-query";

export const STATUS_COLORS: Record<string, string> = {
  enrolled: "#94a3b8",
  preparing: "#60a5fa",
  active: "#22c55e",
  carryover: "#f59e0b",
  completed: "#0ea5e9",
  withdrawn: "#f43f5e",
};

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

export function formatDate(value: string) {
  return dateFormat.format(new Date(value));
}

export function pct(value: number) {
  return `${Math.round(value)}%`;
}

export type CohortSelection = number | "all";

export type OpenLesson = { lessonId: number; title: string; dayNumber: number | null };
export type OpenLiveClass = { id: number; title: string; startsAt: string };
export type AttendanceRow = { enrollmentId: number; name: string; email: string };

export function mergeSignupTrends(cohorts: AdminSogpReportCohort[]): AdminSogpReportSignupPoint[] {
  const weekly = new Map<string, number>();
  for (const cohort of cohorts) {
    for (const point of cohort.signupTrend) {
      weekly.set(point.weekStart, (weekly.get(point.weekStart) ?? 0) + point.signups);
    }
  }
  let cumulative = 0;
  return Array.from(weekly.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, signups]) => {
      cumulative += signups;
      return { weekStart, signups, cumulative };
    });
}

/** Today, kept within the cohort's dates. */
export function clampToCohort(today: string, minDate: string, maxDate: string) {
  if (today < minDate) return minDate;
  if (today > maxDate) return maxDate;
  return today;
}

export function lessonTitle(lesson: OpenLesson | null) {
  if (!lesson) return "";
  return `${lesson.dayNumber ? `Day ${lesson.dayNumber} — ` : ""}${lesson.title}`;
}

export function rosterSummary<T extends { audioListened: boolean; quizPassed: boolean; writtenApproved: boolean }>(
  data: T[] | undefined,
) {
  if (!data) return undefined;
  const listened = data.filter((row) => row.audioListened).length;
  const quizPassed = data.filter((row) => row.quizPassed).length;
  const writtenApproved = data.filter((row) => row.writtenApproved).length;
  return `${listened}/${data.length} listened · ${quizPassed}/${data.length} passed quiz · ${writtenApproved}/${data.length} written approved`;
}
