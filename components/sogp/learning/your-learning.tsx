import Link from "next/link";
import { ChevronRightIcon, RepeatIcon } from "lucide-react";

import styles from "@/components/community/discipleship/discipleship-group.module.css";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";

/**
 * Change path or pace, alone, for when Learning has no month to show yet (and so no
 * Your path). Learning stays calm: no list of links (user, 2 December 2026).
 */
export function YourLearning({ hub }: { hub: LearningHubData }) {
  if (hub.month) return null;
  return <>
    <div className={styles.sectionTitle}><h2>Your path</h2></div>
    <div className={styles.panel}><Link href="/dashboard/sogp/path" className={styles.row}>
      <span className="shrink-0 text-[var(--color-community-muted)] [&>svg]:size-4" aria-hidden="true"><RepeatIcon /></span>
      <span className={styles.rowCopy}><span className={styles.rowTitle}>Change SOGP path</span><span className={styles.rowMeta}>Current: {hub.paceLabel}</span></span>
      <ChevronRightIcon className={`${styles.chev} size-4`} strokeWidth={2} />
    </Link></div>
  </>;
}
