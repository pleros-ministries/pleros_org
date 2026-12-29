"use client";

import { SeenLine } from "@/components/community/report/seen-line";
import { sheetStyles } from "@/components/community/report/report-sheet";

import styles from "./oversight-reports.module.css";
import { useMarkSeen } from "./use-mark-seen";

/** Mark as seen at the foot of someone's full report, for a report they've submitted. */
export function SeenPanel({ userId, day, seen }: { userId: string; day: string; seen: boolean }) {
  const { marked, failed, mark } = useMarkSeen(day);
  return <>
    {seen || marked[userId] ? <SeenLine>Seen by you</SeenLine>
      : <button type="button" className={sheetStyles.primary} onClick={() => mark(userId)}>Mark as seen</button>}
    {failed ? <p role="alert" className={styles.error}>{failed.error}</p> : null}
  </>;
}
