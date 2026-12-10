import Link from "next/link";
import { ChevronRightIcon, HistoryIcon, RepeatIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";

import { HISTORY_LINE, RowIcon } from "./learning-hub";

/**
 * Change path or pace, and History once there's something in it, for when Learning
 * has no month to show yet (and so no Your path). Learning stays calm (user, 2 and
 * 10 December 2026).
 */
export function YourLearning({ hub }: { hub: LearningHubData }) {
  if (hub.month) return null;
  return <>
    <div className={styles.sectionTitle}><h2>Your path</h2></div>
    <div className={styles.panel}><ul className={styles.list}>
      <li><Link href="/dashboard/sogp/path" className={styles.row}>
        <RowIcon tone="blue"><RepeatIcon /></RowIcon>
        <span className={styles.rowCopy}><span className={styles.rowTitle}>Change SOGP path</span><span className={styles.rowMeta}>Current: {hub.paceLabel}</span></span>
        <ChevronRightIcon className={`${styles.chev} size-4`} strokeWidth={2} />
      </Link></li>
      {hub.state === "start" ? null : <li><Link href="/dashboard/sogp/history" className={styles.row}>
        <RowIcon tone="grey"><HistoryIcon /></RowIcon>
        <span className={styles.rowCopy}><span className={styles.rowTitle}>History</span><span className={styles.rowMeta}>{HISTORY_LINE}</span></span>
        <ChevronRightIcon className={`${styles.chev} size-4`} strokeWidth={2} />
      </Link></li>}
    </ul></div>
  </>;
}
