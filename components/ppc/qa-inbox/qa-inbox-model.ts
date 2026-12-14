import type { fetchThreadMessages } from "@/app/ppc/_actions/qa-actions";

export type QaInboxThread = {
  id: number;
  userId: string;
  lessonId: number;
  subject: string;
  assignedToId: string | null;
  status: string;
  createdAt: string;
  studentName: string;
  studentEmail: string;
  lessonTitle: string;
  levelId: number;
  lessonNumber: number;
};

export type QaInboxMessage = {
  id: number;
  authorName: string;
  authorRole: string;
  content: string;
  createdAt: Date | string;
};

export type QaStaffOption = {
  id: string;
  name: string;
  email: string;
};

export type QaStaffRole = "admin" | "instructor";

export type QaInboxClientProps = {
  threads: QaInboxThread[];
  currentStaffId: string;
  currentStaffRole: QaStaffRole;
  staffOptions: QaStaffOption[];
};

export type TabKey = "open" | "answered" | "closed" | "all";
export type AssignmentScope = "all" | "mine" | "unassigned";
export type AssigneeLabel = (assignedToId: string | null) => string;

export const tabDefs: { key: TabKey; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "answered", label: "Answered" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
];

export const threadTableColumns = ["Thread", "Student", "Status", "Assignment", "Opened"];

export function parseMessages(
  result: Awaited<ReturnType<typeof fetchThreadMessages>>,
): QaInboxMessage[] {
  return result.messages.map((m) => ({
    ...m,
    authorName:
      ((m as Record<string, unknown>).authorName as string) ?? "Unknown",
    authorRole:
      ((m as Record<string, unknown>).authorRole as string) ?? "student",
  }));
}

// A fixed time zone keeps the server and client render identical.
const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "Africa/Lagos",
});

export function formatOpenedDate(createdAt: string) {
  return createdAt ? shortDateFormat.format(new Date(createdAt)) : "No date";
}

export function statusBadgeVariant(status: string) {
  return status === "open" ? "warning" : "default";
}

export function sortedLevelIds(threads: readonly QaInboxThread[]) {
  return Array.from(new Set(threads.map((thread) => thread.levelId))).sort(
    (left, right) => left - right,
  );
}

export function patchThread(
  threads: QaInboxThread[],
  threadId: number,
  patch: Partial<QaInboxThread>,
) {
  return threads.map((thread) =>
    thread.id === threadId ? { ...thread, ...patch } : thread,
  );
}

export function createAssigneeLabel(
  staffOptions: readonly QaStaffOption[],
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
