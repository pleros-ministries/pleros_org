"use client";

import { useMemo, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  approveWrittenSubmission,
  requestSubmissionRevision,
  updateSubmissionAssignment,
} from "@/app/ppc/_actions/submission-actions";
import { ADMIN_QUERY_KEYS } from "@/lib/admin-query";
import {
  filterReviewQueue,
  getReviewQueueCounts,
  resolveNextSelectedSubmissionId,
} from "@/lib/ppc-staff-workflows";

import {
  createAssigneeLabel,
  gradingReadinessFor,
  patchSubmission,
  sortedLevelIds,
  type AssignmentScope,
  type ReviewQueueClientProps,
  type ReviewSubmission,
  type TabKey,
} from "./review-queue-model";

type SetSubmissions = React.Dispatch<React.SetStateAction<ReviewSubmission[]>>;
type SetNotes = React.Dispatch<React.SetStateAction<Record<number, string>>>;

/** Local copy of the submissions, replaced when fresh ones arrive from the server. */
function useSubmissionRecords(submissions: ReviewSubmission[]) {
  const [submissionRecords, setSubmissionRecords] = useState(submissions);
  const [syncedSubmissions, setSyncedSubmissions] = useState(submissions);

  // Take fresh submissions from the server during render, not in an effect.
  if (submissions !== syncedSubmissions) {
    setSyncedSubmissions(submissions);
    setSubmissionRecords(submissions);
  }

  return [submissionRecords, setSubmissionRecords] as const;
}

function useQueueFilters(submissionRecords: ReviewSubmission[], currentStaffId: string) {
  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [assignmentScope, setAssignmentScope] = useState<AssignmentScope>("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(() => getReviewQueueCounts(submissionRecords), [submissionRecords]);
  const levelOptions = useMemo(() => sortedLevelIds(submissionRecords), [submissionRecords]);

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

  return {
    activeTab,
    setActiveTab,
    assignmentScope,
    setAssignmentScope,
    levelFilter,
    setLevelFilter,
    searchQuery,
    setSearchQuery,
    counts,
    levelOptions,
    filtered,
  };
}

/** The selected submission, kept on one that is visible. */
function useSubmissionSelection(filtered: ReviewSubmission[]) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedSubmission =
    filtered.find((submission) => submission.id === selectedId) ?? null;

  // Keep the selection on a visible submission, adjusted during render.
  const nextSelectedId = resolveNextSelectedSubmissionId(filtered, selectedId);
  if (nextSelectedId !== selectedId) {
    setSelectedId(nextSelectedId);
  }

  return { selectedId, setSelectedId, selectedSubmission };
}

/** The assignment picker's value, reset when the submission or its assignee changes. */
function useAssignmentValue(selectedSubmission: ReviewSubmission | null) {
  const [assignmentValue, setAssignmentValue] = useState("");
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

  return [assignmentValue, setAssignmentValue] as const;
}

type SubmissionActionsInput = {
  currentStaffId: string;
  revisionNotes: Record<number, string>;
  setRevisionNotes: SetNotes;
  setSubmissionRecords: SetSubmissions;
};

function useSubmissionActions({
  currentStaffId,
  revisionNotes,
  setRevisionNotes,
  setSubmissionRecords,
}: SubmissionActionsInput) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  /** Runs a server action; on success clears the error, patches the submission and refreshes. */
  const run = (
    action: () => Promise<{ error?: string | null }>,
    onSuccess: () => void,
  ) => {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        setActionError(result.error);
        return;
      }
      setActionError(null);
      onSuccess();
      await queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.review });
    });
  };

  const updateSubmission = (id: number, patch: Partial<ReviewSubmission>) =>
    setSubmissionRecords((prev) => patchSubmission(prev, id, patch));

  const handleApprove = (id: number) => {
    run(
      () => approveWrittenSubmission(id),
      () =>
        updateSubmission(id, {
          assignedToId: currentStaffId,
          status: "approved",
          reviewedAt: new Date().toISOString(),
        }),
    );
  };

  const handleRevision = (id: number) => {
    const note = revisionNotes[id]?.trim();
    if (!note) return;
    run(
      () => requestSubmissionRevision(id, note),
      () => {
        setRevisionNotes((prev) => ({ ...prev, [id]: "" }));
        updateSubmission(id, {
          assignedToId: currentStaffId,
          status: "needs_revision",
          reviewerNote: note,
          reviewedAt: new Date().toISOString(),
        });
      },
    );
  };

  const handleAssignmentUpdate = (id: number, nextAssignedToId: string | null) => {
    run(
      () => updateSubmissionAssignment(id, nextAssignedToId),
      () => updateSubmission(id, { assignedToId: nextAssignedToId }),
    );
  };

  return { isPending, actionError, handleApprove, handleRevision, handleAssignmentUpdate };
}

export type ReviewSubmissionActions = ReturnType<typeof useSubmissionActions>;

/** Everything the review queue holds: the submissions, the filters, the selection and its actions. */
export function useReviewQueue({
  submissions,
  currentStaffId,
  staffOptions,
}: Pick<ReviewQueueClientProps, "submissions" | "currentStaffId" | "staffOptions">) {
  const [submissionRecords, setSubmissionRecords] = useSubmissionRecords(submissions);
  const filters = useQueueFilters(submissionRecords, currentStaffId);
  const selection = useSubmissionSelection(filters.filtered);
  const { selectedSubmission } = selection;
  const readiness = gradingReadinessFor(selectedSubmission);
  const [assignmentValue, setAssignmentValue] = useAssignmentValue(selectedSubmission);
  const [revisionNotes, setRevisionNotes] = useState<Record<number, string>>({});
  const assigneeLabel = useMemo(
    () => createAssigneeLabel(staffOptions, currentStaffId),
    [currentStaffId, staffOptions],
  );
  const actions = useSubmissionActions({
    currentStaffId,
    revisionNotes,
    setRevisionNotes,
    setSubmissionRecords,
  });

  const setRevisionNote = (id: number, note: string) =>
    setRevisionNotes((prev) => ({ ...prev, [id]: note }));

  return {
    filters,
    selection,
    selectedSubmission,
    readiness,
    assignmentValue,
    setAssignmentValue,
    revisionNotes,
    setRevisionNote,
    assigneeLabel,
    actions,
  };
}
