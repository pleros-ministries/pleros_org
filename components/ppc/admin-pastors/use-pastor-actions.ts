"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  assignPastorToEnrollment,
  bulkAssignPastorToAllInRegion,
  removePastorRegionAssignment,
  setAdminAsPastor,
  setPastorRegionAssignment,
  unassignPastorFromEnrollment,
} from "@/app/admin/_actions/pastor-actions";

import { errorMessage, pluralS } from "./format";

/**
 * The page's saves: each runs in one shared transition (so every control is
 * disabled while it runs), refreshes the page on success and shows one error.
 * Region saves also clear the bulk-assign notice.
 */
export function usePastorActions() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function run(
    save: () => Promise<void>,
    fallback: string,
    { clearNotice = false }: { clearNotice?: boolean } = {},
  ) {
    setError(null);
    if (clearNotice) setNotice(null);
    startTransition(async () => {
      try {
        await save();
        router.refresh();
      } catch (e) {
        setError(errorMessage(e, fallback));
      }
    });
  }

  function togglePastorFlag(userId: string, isPastor: boolean) {
    run(async () => {
      await setAdminAsPastor({ userId, isPastor });
    }, "Could not update that admin.");
  }

  function changeRegionPastor(unitId: number, pastorUserId: string | null) {
    run(
      async () => {
        if (pastorUserId) {
          await setPastorRegionAssignment({ unitId, pastorUserId });
        } else {
          await removePastorRegionAssignment({ unitId });
        }
      },
      "Could not update that region.",
      { clearNotice: true },
    );
  }

  function bulkAssign(unitId: number, pastorUserId: string) {
    run(
      async () => {
        const result = await bulkAssignPastorToAllInRegion({ unitId, pastorUserId });
        setNotice(`Assigned ${result.assigned} enrollee${pluralS(result.assigned)}.`);
      },
      "Could not bulk-assign that region.",
      { clearNotice: true },
    );
  }

  function assign(enrollmentId: number, pastorUserId: string | null) {
    run(async () => {
      if (pastorUserId) {
        await assignPastorToEnrollment({ enrollmentId, pastorUserId });
      } else {
        await unassignPastorFromEnrollment({ enrollmentId });
      }
    }, "Could not update assignment.");
  }

  return { pending, error, notice, togglePastorFlag, changeRegionPastor, bulkAssign, assign };
}
