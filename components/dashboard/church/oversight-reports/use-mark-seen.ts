"use client";

import { useState } from "react";

import { markReportSeenAction } from "@/app/(site)/dashboard/community/_actions/oversight-actions";
import { saveFailure } from "@/lib/stale-page";

/** Marks people's reports for a day as seen: shown at once, taken back with a message if it can't be saved. */
export function useMarkSeen(day: string) {
  const [marked, setMarked] = useState<Record<string, true>>({});
  const [failed, setFailed] = useState<{ userId: string; error: string } | null>(null);
  const undo = (userId: string, error: string) => {
    setMarked(now => Object.fromEntries(Object.entries(now).filter(([id]) => id !== userId)));
    setFailed({ userId, error });
  };
  const mark = async (userId: string) => {
    setFailed(null);
    setMarked(now => ({ ...now, [userId]: true }));
    try {
      const result = await markReportSeenAction(userId, day);
      if (!result.ok) undo(userId, result.error);
    } catch (error) {
      undo(userId, saveFailure(error, "Couldn’t save that. Check your connection and try again."));
    }
  };
  return { marked, failed, mark };
}
