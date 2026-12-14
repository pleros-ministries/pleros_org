"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { backfillSummary, type RunAction } from "./helpers";

/**
 * One shared transition for every admin action on the page: actions run one
 * at a time, the page refreshes after each, and the outcome shows in a
 * status line.
 */
export function useAdminRun() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const run: RunAction = (action, note) => {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        const summary = note ?? backfillSummary(result);
        if (summary) setMessage(summary);
        router.refresh();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Action failed.");
      }
    });
  };

  return { pending, message, run };
}
