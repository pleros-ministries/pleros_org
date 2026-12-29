import Link from "next/link";
import type { CSSProperties } from "react";
import { CheckIcon, ChevronRightIcon, ClipboardListIcon, InboxIcon, MessagesSquareIcon, NewspaperIcon, UsersIcon, type LucideIcon } from "lucide-react";

import { catchUpLead, catchUpTitle, type CatchUpItem } from "@/lib/community/catch-up";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import styles from "@/components/dashboard/v3/home-tasks.module.css";

/** Each item's own icon and crisp colours (user, 11 December 2026): Feed is rose, not red; no muddy pastels. */
const LOOK: Record<CatchUpItem["key"], { bg: string; fg: string; icon: LucideIcon }> = {
  reports: { bg: "#e9efff", fg: "#2f5be0", icon: ClipboardListIcon },
  groups: { bg: "#efeaff", fg: "#6b4fd8", icon: UsersIcon },
  updates: { bg: "#fff1d6", fg: "#b86f00", icon: MessagesSquareIcon },
  feed: { bg: "#fde8f1", fg: "#c23a7a", icon: NewspaperIcon },
  inbox: { bg: "#e1f1ff", fg: "#1877c9", icon: InboxIcon },
};

/**
 * Community Home's catch-up (Pastor and user, 11 December 2026; mockup /preview/dashboard-v3/community-rows):
 * the same light rows as You Home. Each place that needs you has its own icon tile, top-aligned, the words
 * (what's waiting as a soft amber chip ahead of the quiet line), a small count where something is new, and
 * a round control that opens it. What's all in fills with the soft tint and a tick.
 */
export function CatchUpList({ items, firstName }: { items: CatchUpItem[]; firstName: string | null }) {
  const waiting = items.filter(item => item.waiting).length;
  const row = (item: CatchUpItem) => {
    const look = LOOK[item.key]; const Icon = look.icon;
    return <li key={item.key} className={rows.row} data-done={item.done ? "" : undefined}>
      <div className={rows.main}>
        <span className={rows.tile} style={{ background: look.bg, color: look.fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>
        <Link href={item.href} prefetch={false} className={rows.words}>
          <b>{item.title}</b>
          {item.flag ? <span className={rows.lineWithChip}><em className={rows.chip}><i aria-hidden="true" />{item.flag}</em>{item.detail}</span> : <span>{item.detail}</span>}
          {item.note ? <span className={rows.note}><CheckIcon strokeWidth={2.5} aria-hidden="true" />{item.note}</span> : null}
        </Link>
        {item.count ? <span className={rows.badge} aria-label={`${item.count} new`}>{item.count}</span> : null}
        <Link href={item.href} prefetch={false} className={rows.control} data-kind={item.done ? "done" : "go"} aria-label={`${item.label}: ${item.title}`}>
          <i>{item.done ? <CheckIcon strokeWidth={3} /> : <ChevronRightIcon strokeWidth={2.4} />}</i>
        </Link>
      </div>
    </li>;
  };

  return <>
    {/* The same sky band as You Home's opening, for contrast (Pastor, 15 December 2026). */}
    <div className={styles.hero} data-community-hero>
      <div className={styles.heading}>
        <h1 className={styles.title}>{catchUpTitle(firstName, waiting)}</h1>
        <p className={styles.lead}>{catchUpLead(waiting)}</p>
      </div>
    </div>
    {items.length ? <ol className={rows.list} aria-label="What to catch up on">{items.map(row)}</ol> : null}
  </>;
}
