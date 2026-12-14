"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { overrideGraduation } from "@/app/ppc/_actions/graduation-actions";
import { overrideStudentLevel, resetStudentProgress } from "@/app/ppc/_actions/student-actions";
import {
  approveWrittenSubmission,
  requestSubmissionRevision,
} from "@/app/ppc/_actions/submission-actions";

/**
 * Every save on the student page shares one transition, so any save in
 * flight disables the other buttons that check `isPending`.
 */
export function useStudentDetailActions(studentId: string) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [revisionNotes, setRevisionNotes] = useState<Record<number, string>>({});
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const setRevisionNote = (submissionId: number, note: string) =>
    setRevisionNotes((prev) => ({ ...prev, [submissionId]: note }));

  const approve = (submissionId: number) => {
    startTransition(async () => {
      const result = await approveWrittenSubmission(submissionId);
      if (result.error) {
        setReviewError(result.error);
        return;
      }
      setReviewError(null);
      router.refresh();
    });
  };

  const requestRevision = (submissionId: number) => {
    const note = revisionNotes[submissionId]?.trim();
    if (!note) return;
    startTransition(async () => {
      const result = await requestSubmissionRevision(submissionId, note);
      if (result.error) {
        setReviewError(result.error);
        return;
      }
      setReviewError(null);
      setRevisionNote(submissionId, "");
      router.refresh();
    });
  };

  const overrideLevel = (level: number) => {
    startTransition(async () => {
      await overrideStudentLevel(studentId, level);
      router.refresh();
    });
  };

  const resetProgress = () => {
    startTransition(async () => {
      await resetStudentProgress(studentId);
      setConfirmReset(false);
      router.refresh();
    });
  };

  const graduate = (level: number) => {
    startTransition(async () => {
      await overrideGraduation(studentId, level);
      router.refresh();
    });
  };

  return {
    isPending,
    revisionNotes,
    setRevisionNote,
    reviewError,
    confirmReset,
    setConfirmReset,
    approve,
    requestRevision,
    overrideLevel,
    resetProgress,
    graduate,
  };
}

export type StudentDetailActions = ReturnType<typeof useStudentDetailActions>;
