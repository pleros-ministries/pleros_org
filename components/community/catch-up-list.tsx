import Link from "next/link";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { catchUpLead, catchUpTitle, type CatchUpItem } from "@/lib/community/catch-up";
import styles from "@/components/dashboard/v3/home-tasks.module.css";

/**
 * Community Home's catch-up (Pastor, 6 December 2026): the same numbered list
 * as You Home, naming where your attention should go across your communities.
 */
export function CatchUpList({ items, firstName }: { items: CatchUpItem[]; firstName: string | null }) {
  const waiting = items.filter(item => item.waiting).length;
  return <>
    <div className={styles.heading}>
      <h1 className={styles.title}>{catchUpTitle(firstName, waiting)}</h1>
      <p className={styles.lead}>{catchUpLead(waiting)}</p>
    </div>
    {items.length ? <section className={styles.section} aria-label="What to catch up on">
      <ol className={styles.list}>
        {items.map((item, index) => <li key={item.key} className={styles.task} data-done={item.done ? "" : undefined}>
          <span className={styles.num} aria-hidden="true">{item.done ? <CheckIcon className="size-3" strokeWidth={3} /> : index + 1}</span>
          <span className={styles.copy}><b>{item.title}</b><span className={item.tone === "need" ? styles.need : item.tone === "ok" ? styles.ok : item.tone === "new" ? styles.newCount : undefined}>{item.detail}</span></span>
          <Link href={item.href} prefetch={false} className={styles.action} data-primary={index === 0 && item.waiting ? "" : undefined} aria-label={`${item.label}: ${item.title}`}>
            {item.label}{index === 0 && item.waiting ? null : <ChevronRightIcon aria-hidden="true" />}
          </Link>
        </li>)}
      </ol>
    </section> : null}
  </>;
}
