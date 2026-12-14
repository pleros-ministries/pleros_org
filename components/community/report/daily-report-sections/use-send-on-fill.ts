"use client";

import { useEffect, useRef } from "react";

import { declareDailyReport } from "@/app/(site)/dashboard/community/_actions/daily-report-actions";
import type { useReportAction } from "../use-report-action";

/**
 * Sent on fill (user, 2 December 2026): once every part is answered, devotion is confirmed by
 * itself, which is all "Review and submit" used to do. Once per day, so a failure isn't retried in a loop.
 */
export function useSendOnFill({ ready, devotionMissing, selected, run }: {
  /** The day can be sent: writable, reporting on, not a preview, and every part answered. */
  ready: boolean; devotionMissing: boolean; selected: string; run: ReturnType<typeof useReportAction>["run"];
}) {
  const sentFor = useRef<string | null>(null);
  useEffect(() => {
    if (!ready || !devotionMissing || sentFor.current === selected) return;
    sentFor.current = selected;
    run(() => declareDailyReport({ dateKey: selected, category: "devotional", declaration: "confirmed" }));
  }, [ready, devotionMissing, selected, run]);
}
