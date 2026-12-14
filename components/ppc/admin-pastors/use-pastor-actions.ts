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
 * disabled while it runs) and refreshes the page on success. A failure shows in
 * the section whose control failed (14 December 2026: they all showed above the
 * enrollees table). Region saves also clear the bulk-assign notice.
 */
export type PastorSection = "admins" | "regions" | "enrollees";

export function usePastorActions() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<{ section: PastorSection; message: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function run(
    section: PastorSection,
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
        setError({ section, message: errorMessage(e, fallback) });
      }
    });
  }

  function togglePastorFlag(userId: string, isPastor: boolean) {
    run("admins", async () => {
      await setAdminAsPastor({ userId, isPastor });
    }, "Could not update that admin.");
  }

  function changeRegionPastor(unitId: number, pastorUserId: string | null) {
    run(
      "regions",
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
      "regions",
      async () => {
        const result = await bulkAssignPastorToAllInRegion({ unitId, pastorUserId });
        setNotice(`Assigned ${result.assigned} enrollee${pluralS(result.assigned)}.`);
      },
      "Could not bulk-assign that region.",
      { clearNotice: true },
    );
  }

  function assign(enrollmentId: number, pastorUserId: string | null) {
    run("enrollees", async () => {
      if (pastorUserId) {
        await assignPastorToEnrollment({ enrollmentId, pastorUserId });
      } else {
        await unassignPastorFromEnrollment({ enrollmentId });
      }
    }, "Could not update assignment.");
  }

  const errorFor = (section: PastorSection) => (error?.section === section ? error.message : null);
  return { pending, errorFor, notice, togglePastorFlag, changeRegionPastor, bulkAssign, assign };
}
