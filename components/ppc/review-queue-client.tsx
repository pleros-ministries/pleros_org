"use client";


import Link from "next/link";
import { useState, useMemo, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/ppc/status-badge";
import { LevelBadge } from "@/components/ppc/level-badge";
import {
  approveWrittenSubmission,
  requestSubmissionRevision,
  updateSubmissionAssignment,
} from "@/app/ppc/_actions/submission-actions";
import {
  filterReviewQueue,
  getReviewGradingReadiness,
  getReviewQueueCounts,
  resolveNextSelectedSubmissionId,
} from "@/lib/ppc-staff-workflows";
import { ADMIN_QUERY_KEYS } from "@/lib/admin-query";
import { safeHtml } from "@/lib/safe-html";

type Submission = {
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

type ReviewQueueClientProps = {
  submissions: Submission[];
  currentStaffId: string;
  currentStaffRole: "admin" | "instructor";
  staffOptions: Array<{
    id: string;
    name: string;
    email: string;
  }>;
};

type TabKey = "all" | "pending_review" | "approved" | "needs_revision";
type AssignmentScope = "all" | "mine" | "unassigned";

const tabs: { key: TabKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending_review", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "needs_revision", label: "Needs revision" },
];

// Fixed locales and time zone keep the server and client render identical.
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos" });
const shortDateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "Africa/Lagos",
});

export function ReviewQueueClient({
  submissions,
  currentStaffId,
  currentStaffRole,
  staffOptions,
}: ReviewQueueClientProps) {
  const queryClient = useQueryClient();
  const [submissionRecords, setSubmissionRecords] = useState(submissions);
  const [syncedSubmissions, setSyncedSubmissions] = useState(submissions);
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [assignmentScope, setAssignmentScope] = useState<AssignmentScope>("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [revisionNotes, setRevisionNotes] = useState<Record<number, string>>({});
  const [assignmentValue, setAssignmentValue] = useState("");
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  // Take fresh submissions from the server during render, not in an effect.
  if (submissions !== syncedSubmissions) {
    setSyncedSubmissions(submissions);
    setSubmissionRecords(submissions);
  }

  const counts = useMemo(
    () => getReviewQueueCounts(submissionRecords),
    [submissionRecords],
  );

  const levelOptions = useMemo(
    () =>
      Array.from(new Set(submissionRecords.map((submission) => submission.levelId)))
        .sort((left, right) => left - right),
    [submissionRecords],
  );

  const filtered = useMemo(
    () =>
      filterReviewQueue(submissionRecords, {
        activeTab,
        assignmentScope,
        currentStaffId,
        levelId: levelFilter,
        query: searchQuery,
      }),
    [submissionRecords, activeTab, assignmentScope, currentStaffId, levelFilter, searchQuery],
  );
  const selectedSubmission =
    filtered.find((submission) => submission.id === selectedId) ?? null;
  const selectedReadiness = selectedSubmission
    ? getReviewGradingReadiness({
        status: selectedSubmission.status,
        content: selectedSubmission.content,
        responsePrompt: selectedSubmission.responsePrompt,
        responseMarkingGuide: selectedSubmission.responseMarkingGuide,
      })
    : null;

  // Keep the selection on a visible submission, adjusted during render.
  const nextSelectedId = resolveNextSelectedSubmissionId(filtered, selectedId);
  if (nextSelectedId !== selectedId) {
    setSelectedId(nextSelectedId);
  }

  // Reset the assignment picker when the selected item or its assignee changes.
  const assignmentKey = selectedSubmission
    ? `${selectedSubmission.id}:${selectedSubmission.assignedToId ?? ""}`
    : null;
  const [syncedAssignmentKey, setSyncedAssignmentKey] = useState<
    string | null | undefined
  >(undefined);
  if (assignmentKey !== syncedAssignmentKey) {
    setSyncedAssignmentKey(assignmentKey);
    setAssignmentValue(selectedSubmission?.assignedToId ?? "");
  }

  const staffDirectory = useMemo(
    () =>
      new Map(
        staffOptions.map((staff) => [
          staff.id,
          {
            name: staff.id === currentStaffId ? "You" : staff.name,
            email: staff.email,
          },
        ]),
      ),
    [currentStaffId, staffOptions],
  );

  const getAssigneeLabel = (assignedToId: string | null) => {
    if (!assignedToId) {
      return "Unassigned";
    }

    return staffDirectory.get(assignedToId)?.name ?? "Assigned";
  };

  const handleApprove = (id: number) => {
    startTransition(async () => {
      const result = await approveWrittenSubmission(id);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setActionError(null);
      setSubmissionRecords((prev) =>
        prev.map((submission) =>
          submission.id === id
            ? {
                ...submission,
                assignedToId: currentStaffId,
                status: "approved",
                reviewedAt: new Date().toISOString(),
              }
            : submission,
        ),
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.review });
    });
  };

  const handleRevision = (id: number) => {
    const note = revisionNotes[id]?.trim();
    if (!note) return;
    startTransition(async () => {
      const result = await requestSubmissionRevision(id, note);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setActionError(null);
      setRevisionNotes((prev) => ({ ...prev, [id]: "" }));
      setSubmissionRecords((prev) =>
        prev.map((submission) =>
          submission.id === id
            ? {
                ...submission,
                assignedToId: currentStaffId,
                status: "needs_revision",
                reviewerNote: note,
                reviewedAt: new Date().toISOString(),
              }
            : submission,
        ),
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.review });
    });
  };

  const handleAssignmentUpdate = (id: number, nextAssignedToId: string | null) => {
    startTransition(async () => {
      const result = await updateSubmissionAssignment(id, nextAssignedToId);
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setActionError(null);
      setSubmissionRecords((prev) =>
        prev.map((submission) =>
          submission.id === id
            ? {
                ...submission,
                assignedToId: nextAssignedToId,
              }
            : submission,
        ),
      );
      await queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.review });
    });
  };

  return (
    <div className="grid gap-3">
      {actionError && <p className="text-xs text-rose-700">{actionError}</p>}
      <div className="flex gap-1 border-b border-zinc-200">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors",
              activeTab === tab.key
                ? "border-[var(--color-brand-blue)] text-zinc-900"
                : "border-transparent text-zinc-400 hover:text-zinc-600",
            )}
          >
            {tab.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                activeTab === tab.key
                  ? "bg-[var(--color-brand-blue)] text-white"
                  : "bg-zinc-100 text-zinc-500",
              )}
            >
              {counts[tab.key] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-2 rounded-sm border border-zinc-200 bg-white p-3 lg:grid-cols-[minmax(0,1fr)_120px_140px]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by student, lesson, or response"
            className="h-8 w-full rounded-sm border border-zinc-200 bg-zinc-50 pl-8 pr-2 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400"
          />
        </label>
        <select
          aria-label="Filter by level"
          value={levelFilter}
          onChange={(event) => setLevelFilter(event.target.value)}
          className="h-8 rounded-sm border border-zinc-200 bg-zinc-50 px-2 text-xs outline-none focus:border-zinc-400"
        >
          <option value="all">All levels</option>
          {levelOptions.map((levelId) => (
            <option key={levelId} value={String(levelId)}>
              Level {levelId}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by assignment"
          value={assignmentScope}
          onChange={(event) =>
            setAssignmentScope(event.target.value as AssignmentScope)
          }
          className="h-8 rounded-sm border border-zinc-200 bg-zinc-50 px-2 text-xs outline-none focus:border-zinc-400"
        >
          <option value="all">All assignments</option>
          <option value="mine">Mine</option>
          <option value="unassigned">Unassigned</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-sm border border-zinc-200 bg-white px-4 py-8 text-center text-xs text-zinc-400">
          No submissions match this queue view
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[minmax(320px,1.1fr)_minmax(0,1fr)]">
          <div className="grid gap-2">
            <div className="grid gap-2 md:hidden">
              {filtered.map((sub) => {
                const variant =
                  sub.status === "approved"
                    ? "success"
                    : sub.status === "needs_revision"
                      ? "warning"
                      : "default";

                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedId(sub.id)}
                    className={cn(
                      "rounded-sm border px-3 py-2 text-left",
                      selectedId === sub.id
                        ? "border-zinc-400 bg-zinc-50"
                        : "border-zinc-200 bg-white",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-xs font-medium text-zinc-900">
                            {sub.studentName}
                          </p>
                          <LevelBadge level={sub.levelId} />
                        </div>
                        <p className="mt-1 truncate text-[11px] text-zinc-500">
                          L{sub.lessonNumber} · {sub.lessonTitle}
                        </p>
                        <p className="mt-2 text-[10px] text-zinc-400">
                          Submitted{" "}
                          {sub.submittedAt
                            ? dateFormat.format(new Date(sub.submittedAt))
                            : "No date"}
                        </p>
                        <p className="mt-1 text-[10px] text-zinc-400">
                          {getAssigneeLabel(sub.assignedToId)}
                        </p>
                      </div>
                      <StatusBadge status={sub.status} variant={variant} />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="hidden overflow-x-auto rounded-sm border border-zinc-200 bg-white md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-zinc-100">
                    <th className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Student
                    </th>
                    <th className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Lesson
                    </th>
                    <th className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Status
                    </th>
                    <th className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Assignment
                    </th>
                    <th className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                      Submitted
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sub) => {
                    const variant =
                      sub.status === "approved"
                        ? "success"
                        : sub.status === "needs_revision"
                          ? "warning"
                          : "default";

                    return (
                      <tr
                        key={sub.id}
                        tabIndex={0}
                        aria-selected={selectedId === sub.id}
                        onClick={() => setSelectedId(sub.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedId(sub.id);
                          }
                        }}
                        className={cn(
                          "cursor-pointer border-b border-zinc-50 last:border-0 hover:bg-zinc-50",
                          selectedId === sub.id && "bg-zinc-50",
                        )}
                      >
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-zinc-900">
                              {sub.studentName}
                            </span>
                            <LevelBadge level={sub.levelId} />
                          </div>
                        </td>
                        <td className="px-3 py-2 text-xs text-zinc-600">
                          L{sub.lessonNumber} · {sub.lessonTitle}
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge status={sub.status} variant={variant} />
                        </td>
                        <td className="px-3 py-2 text-xs text-zinc-500">
                          {getAssigneeLabel(sub.assignedToId)}
                        </td>
                        <td className="px-3 py-2 text-xs text-zinc-500">
                          {sub.submittedAt
                            ? shortDateFormat.format(new Date(sub.submittedAt))
                            : "No date"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-sm border border-zinc-200 bg-white p-3">
            {selectedSubmission == null ? (
              <div className="flex min-h-[220px] items-center justify-center text-center text-xs text-zinc-400">
                Select a submission to review
              </div>
            ) : (
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-zinc-900">
                        {selectedSubmission.studentName}
                      </p>
                      <LevelBadge level={selectedSubmission.levelId} />
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {selectedSubmission.studentEmail} · L{selectedSubmission.lessonNumber}:{" "}
                      {selectedSubmission.lessonTitle}
                    </p>
                  </div>
                  <Link
                    href={`/admin/students/${selectedSubmission.userId}`}
                    className="text-[11px] font-medium text-zinc-500 hover:text-zinc-700"
                  >
                    Open student record
                  </Link>
                </div>

                <div className="flex flex-wrap gap-2 text-[10px] text-zinc-400">
                  <span>
                    Submitted{" "}
                    {selectedSubmission.submittedAt
                      ? dateFormat.format(new Date(selectedSubmission.submittedAt))
                      : "No date"}
                  </span>
                  {selectedSubmission.reviewedAt ? (
                    <span>
                      Reviewed {dateFormat.format(new Date(selectedSubmission.reviewedAt))}
                    </span>
                  ) : null}
                </div>

                <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-zinc-700">
                        Assignment
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        {getAssigneeLabel(selectedSubmission.assignedToId)}
                      </p>
                    </div>

                    {currentStaffRole === "admin" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Assign to"
                          value={assignmentValue}
                          onChange={(event) => setAssignmentValue(event.target.value)}
                          className="h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs outline-none focus:border-zinc-400"
                        >
                          <option value="">Unassigned</option>
                          {staffOptions.map((staff) => (
                            <option key={staff.id} value={staff.id}>
                              {staff.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            handleAssignmentUpdate(
                              selectedSubmission.id,
                              assignmentValue || null,
                            )
                          }
                          disabled={
                            isPending ||
                            assignmentValue === (selectedSubmission.assignedToId ?? "")
                          }
                          className="h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                        >
                          Save assignment
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedSubmission.assignedToId === currentStaffId ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleAssignmentUpdate(selectedSubmission.id, null)
                            }
                            disabled={isPending}
                            className="h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                          >
                            Unassign
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleAssignmentUpdate(
                                selectedSubmission.id,
                                currentStaffId,
                              )
                            }
                            disabled={isPending}
                            className="h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                          >
                            Assign to me
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {selectedReadiness ? (
                  <div
                    className={cn(
                      "rounded-sm border px-3 py-2",
                      selectedReadiness.canGrade
                        ? "border-emerald-200 bg-emerald-50"
                        : selectedSubmission.status === "pending_review"
                          ? "border-amber-200 bg-amber-50"
                          : "border-zinc-200 bg-zinc-50",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[11px] font-medium",
                        selectedReadiness.canGrade
                          ? "text-emerald-800"
                          : selectedSubmission.status === "pending_review"
                            ? "text-amber-800"
                            : "text-zinc-700",
                      )}
                    >
                      {selectedReadiness.label}
                    </p>
                    <p
                      className={cn(
                        "mt-1 text-[11px]",
                        selectedReadiness.canGrade
                          ? "text-emerald-700"
                          : selectedSubmission.status === "pending_review"
                            ? "text-amber-700"
                            : "text-zinc-500",
                      )}
                    >
                      {selectedReadiness.detail}
                    </p>
                  </div>
                ) : null}

                <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-3">
                  {selectedSubmission.responsePrompt ? (
                    <div className="mb-3 rounded-sm border border-zinc-200 bg-white px-3 py-2">
                      <p className="mb-1 text-[11px] font-medium text-zinc-700">
                        Written prompt
                      </p>
                      <div
                        className="prose prose-sm max-w-none text-zinc-600"
                        dangerouslySetInnerHTML={{
                          __html: safeHtml(selectedSubmission.responsePrompt),
                        }}
                      />
                    </div>
                  ) : (
                    <div className="mb-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                      Written prompt is missing for this lesson.
                    </div>
                  )}
                  {selectedSubmission.responseMarkingGuide ? (
                    <div className="mb-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2">
                      <p className="mb-1 text-[11px] font-medium text-amber-800">
                        Marking guide
                      </p>
                      <div
                        className="prose prose-sm max-w-none text-amber-900"
                        dangerouslySetInnerHTML={{
                          __html: safeHtml(selectedSubmission.responseMarkingGuide),
                        }}
                      />
                    </div>
                  ) : (
                    <div className="mb-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                      Admin marking guide is missing for this lesson.
                    </div>
                  )}
                  <div className="rounded-sm border border-zinc-200 bg-white px-3 py-2">
                    <p className="mb-1 text-[11px] font-medium text-zinc-700">
                      Student response
                    </p>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-600">
                      {selectedSubmission.content.trim() || "No response content."}
                    </p>
                  </div>
                </div>

                {selectedSubmission.reviewerNote ? (
                  <div className="rounded-sm border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-700">
                    <RotateCcw className="mr-1 inline size-3" />
                    {selectedSubmission.reviewerNote}
                  </div>
                ) : null}

                {selectedSubmission.status === "pending_review" ? (
                  <div className="grid gap-2">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleApprove(selectedSubmission.id)}
                        disabled={isPending || !selectedReadiness?.canGrade}
                        title={
                          !selectedReadiness?.canGrade
                            ? "Prompt, marking guide, and response are required before grading."
                            : undefined
                        }
                        className="flex h-7 items-center gap-1.5 rounded-sm bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-3" />
                        Approve
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <input
                        aria-label="Revision note"
                        type="text"
                        placeholder="Revision note…"
                        value={revisionNotes[selectedSubmission.id] ?? ""}
                        onChange={(e) =>
                          setRevisionNotes((prev) => ({
                            ...prev,
                            [selectedSubmission.id]: e.target.value,
                          }))
                        }
                        className="h-8 rounded-sm border border-zinc-200 px-2 text-xs outline-none focus:border-zinc-400"
                      />
                      <button
                        onClick={() => handleRevision(selectedSubmission.id)}
                        disabled={
                          isPending ||
                          !selectedReadiness?.canGrade ||
                          !revisionNotes[selectedSubmission.id]?.trim()
                        }
                        title={
                          !selectedReadiness?.canGrade
                            ? "Prompt, marking guide, and response are required before grading."
                            : undefined
                        }
                        className="h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                      >
                        Request revision
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
