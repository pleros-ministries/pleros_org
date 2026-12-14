"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  getAdminSogpLessonRoster,
  getAdminSogpLiveClassRoster,
  type AdminSogpLessonRosterEntry,
  type AdminSogpLiveClassRosterEntry,
} from "@/app/admin/_actions/sogp-report-actions";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import {
  formatDate,
  lessonTitle,
  rosterSummary,
  type AttendanceRow,
  type OpenLesson,
  type OpenLiveClass,
} from "./format";
import { QueryStatus } from "./panels";

function RosterDialogShell({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <p className="text-xs text-zinc-500">{description}</p> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

function BoolMark({ value }: { value: boolean }) {
  return (
    <span className={value ? "font-medium text-emerald-700" : "text-zinc-400"}>{value ? "Yes" : "No"}</span>
  );
}

function LessonRosterRow({ row }: { row: AdminSogpLessonRosterEntry }) {
  return (
    <tr>
      <td className="px-3 py-2">
        <p className="font-medium text-zinc-900">{row.name}</p>
        <p className="mt-0.5 text-[10px] text-zinc-500">{row.email}</p>
      </td>
      <td className="px-3 py-2"><BoolMark value={row.audioListened} /></td>
      <td className="px-3 py-2"><BoolMark value={row.notesRead} /></td>
      <td className="px-3 py-2">
        <BoolMark value={row.quizPassed} />
        {row.highestQuizScore !== null ? (
          <span className="ml-1 text-[10px] text-zinc-500">({row.highestQuizScore}%)</span>
        ) : null}
      </td>
      <td className="px-3 py-2"><BoolMark value={row.writtenApproved} /></td>
    </tr>
  );
}

const LESSON_HEADINGS = ["Name", "Audio", "Notes", "Quiz", "Written"];

function LessonRosterTable({ rows }: { rows: AdminSogpLessonRosterEntry[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-xs">
        <thead className="bg-zinc-50 text-zinc-500">
          <tr>
            {LESSON_HEADINGS.map((heading) => (
              <th key={heading} className="px-3 py-2">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rows.map((row) => (
            <LessonRosterRow key={row.enrollmentId} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LessonRosterDialog({
  cohortId,
  pastorId,
  lesson,
  onClose,
}: {
  cohortId: number;
  pastorId?: string;
  lesson: OpenLesson | null;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useQuery<AdminSogpLessonRosterEntry[]>({
    queryKey: ["admin", "sogp", "report", "lesson-roster", cohortId, pastorId ?? "all", lesson?.lessonId],
    queryFn: () => getAdminSogpLessonRoster(cohortId, lesson!.lessonId, pastorId),
    enabled: Boolean(lesson),
  });

  return (
    <RosterDialogShell open={Boolean(lesson)} onClose={onClose} title={lessonTitle(lesson)} description={rosterSummary(data)}>
      <QueryStatus isLoading={isLoading} error={error} loadingText="Loading roster…" errorText="Could not load roster." />
      {data ? <LessonRosterTable rows={data} /> : null}
    </RosterDialogShell>
  );
}

const ATTENDANCE_TONES = {
  attended: { heading: "text-emerald-700", item: "bg-emerald-50", label: "Attended", empty: "None yet." },
  notAttended: { heading: "text-rose-700", item: "bg-rose-50", label: "Not attended", empty: "Everyone attended." },
} as const;

function AttendanceList({ tone, rows }: { tone: keyof typeof ATTENDANCE_TONES; rows: AttendanceRow[] }) {
  const { heading, item, label, empty } = ATTENDANCE_TONES[tone];
  return (
    <div>
      <h4 className={`text-[11px] font-semibold uppercase tracking-wide ${heading}`}>
        {label} ({rows.length})
      </h4>
      <ul className="mt-2 grid gap-1.5 text-xs">
        {rows.length ? (
          rows.map((row) => (
            <li key={row.enrollmentId} className={`rounded-sm ${item} px-2 py-1.5`}>
              <p className="font-medium text-zinc-900">{row.name}</p>
              <p className="text-[10px] text-zinc-500">{row.email}</p>
            </li>
          ))
        ) : (
          <li className="text-zinc-400">{empty}</li>
        )}
      </ul>
    </div>
  );
}

/** Who attended and who didn't, side by side. */
export function AttendanceLists({ rows }: { rows: Array<AttendanceRow & { attended: boolean }> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <AttendanceList tone="attended" rows={rows.filter((row) => row.attended)} />
      <AttendanceList tone="notAttended" rows={rows.filter((row) => !row.attended)} />
    </div>
  );
}

export function LiveClassRosterDialog({
  cohortId,
  pastorId,
  liveClass,
  onClose,
}: {
  cohortId: number;
  pastorId?: string;
  liveClass: OpenLiveClass | null;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useQuery<AdminSogpLiveClassRosterEntry[]>({
    queryKey: ["admin", "sogp", "report", "live-class-roster", cohortId, pastorId ?? "all", liveClass?.id],
    queryFn: () => getAdminSogpLiveClassRoster(cohortId, liveClass!.id, pastorId),
    enabled: Boolean(liveClass),
  });

  return (
    <RosterDialogShell
      open={Boolean(liveClass)}
      onClose={onClose}
      title={liveClass?.title ?? ""}
      description={liveClass ? formatDate(liveClass.startsAt) : undefined}
    >
      <QueryStatus isLoading={isLoading} error={error} loadingText="Loading roster…" errorText="Could not load roster." />
      {data ? <AttendanceLists rows={data} /> : null}
    </RosterDialogShell>
  );
}
