"use client";

import { useEffect } from "react";

import { saveReportCardViewAction } from "@/app/(site)/dashboard/community/_actions/report-card-actions";

/** Opening last week's card takes its row off You Home. Runs in the browser, so a prefetch never counts. */
export function CardOpened({ weekStart }: { weekStart: string }) {
  useEffect(() => { saveReportCardViewAction(weekStart, true).catch(() => undefined); }, [weekStart]);
  return null;
}
