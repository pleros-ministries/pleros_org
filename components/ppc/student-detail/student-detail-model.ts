export type StudentDetailStudent = {
  id: string;
  name: string;
  email: string;
  role: string;
  location: string | null;
  createdAt: Date | string;
};

export type StudentLevelProgress = {
  levelId: number;
  lessons: Array<{ id: number; title: string; lessonNumber: number }>;
  progress: Array<{
    lessonId: number;
    audioListened: boolean;
    notesRead: boolean;
    quizPassed: boolean;
    writtenApproved: boolean;
  }>;
  graduated: boolean;
};

export type StudentSubmission = {
  id: number;
  lessonId: number;
  lessonTitle: string;
  levelId: number;
  content: string;
  status: string;
  reviewerNote: string | null;
  submittedAt: string | null;
};

export type StudentThread = {
  id: number;
  subject: string;
  status: string;
  lessonTitle: string;
};

export type StudentDetailClientProps = {
  student: StudentDetailStudent;
  levelProgress: StudentLevelProgress[];
  submissions: StudentSubmission[];
  threads: StudentThread[];
  isAdmin: boolean;
};

export const PPC_LEVELS = [1, 2, 3, 4, 5];

// A fixed locale and time zone keep the server and client render identical.
export const joinedDateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos" });

export function submissionVariant(status: string) {
  if (status === "approved") return "success";
  if (status === "needs_revision") return "warning";
  return "default";
}

export function threadVariant(status: string) {
  return status === "open" ? "warning" : "default";
}

export const SECTION_CLASS = "rounded-sm border border-zinc-200 bg-white p-3";
export const SECTION_LABEL_CLASS = "text-[11px] font-medium uppercase tracking-wider text-zinc-400";
