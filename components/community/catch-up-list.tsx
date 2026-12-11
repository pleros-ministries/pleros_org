"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon, ClipboardListIcon, InboxIcon, MessagesSquareIcon, NewspaperIcon, UsersIcon, type LucideIcon } from "lucide-react";

import { catchUpLead, catchUpTitle, type CatchUpItem } from "@/lib/community/catch-up";
import boxes from "@/components/dashboard/v3/home-boxes.module.css";
import styles from "@/components/dashboard/v3/home-tasks.module.css";

/** Each item's own icon and colours (user, 11 December 2026), from the dashboard palette. */
const LOOK: Record<CatchUpItem["key"], { bg: string; fg: string; icon: LucideIcon }> = {
  reports: { bg: "#e4ebfd", fg: "#2331ae", icon: ClipboardListIcon },
  groups: { bg: "#ece6fb", fg: "#463783", icon: UsersIcon },
  updates: { bg: "#f0dcb4", fg: "#5a3d0c", icon: MessagesSquareIcon },
  feed: { bg: "#fde6dc", fg: "#8a4322", icon: NewspaperIcon },
  inbox: { bg: "#d4e8fc", fg: "#16406e", icon: InboxIcon },
};

/**
 * Community Home's catch-up (Pastor, 11 December 2026; mockup /preview/dashboard-v3/community-boxes):
 * the same boxes as You Home, one per place that needs you across your communities. What's all in
 * gets a small tick, turns grey and folds into Done at the foot.
 */
export function CatchUpList({ items, firstName }: { items: CatchUpItem[]; firstName: string | null }) {
  const [showDone, setShowDone] = useState(false);
  const waiting = items.filter(item => item.waiting).length;
  const left = items.filter(item => !item.done), finished = items.filter(item => item.done);
  // The first thing waiting gets the one solid button.
  const first = left.find(item => item.waiting)?.key;
  const box = (item: CatchUpItem) => { const Icon = LOOK[item.key].icon; return <li key={item.key} className={boxes.box} data-icon="" data-done={item.done ? "" : undefined}>
    <span className={boxes.iconTile} style={{ background: LOOK[item.key].bg, color: LOOK[item.key].fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>
    <span className={boxes.copy}>
      <b>{item.title}{item.done ? <i className={boxes.tick} aria-label="Done"><CheckIcon strokeWidth={3.2} /></i> : null}</b>
      <span className={item.tone === "need" ? boxes.need : undefined}>{item.detail}</span>
    </span>
    <div className={boxes.body}>
      <Link href={item.href} prefetch={false} className={item.key === first ? boxes.primary : boxes.secondary} aria-label={`${item.label}: ${item.title}`}>{item.label}</Link>
    </div>
  </li>; };

  return <>
    <div className={styles.heading}>
      <h1 className={styles.title}>{catchUpTitle(firstName, waiting)}</h1>
      <p className={styles.lead}>{catchUpLead(waiting)}</p>
    </div>
    {left.length ? <ol className={boxes.list} aria-label="What to catch up on">{left.map(box)}</ol> : null}
    {finished.length ? <section className={boxes.doneWrap} aria-label="Done">
      <button type="button" className={boxes.doneToggle} aria-expanded={showDone} onClick={() => setShowDone(value => !value)}>
        Done ({finished.length})<ChevronDownIcon aria-hidden="true" />
      </button>
      <div className={boxes.fold} data-open={showDone ? "" : undefined} inert={!showDone || undefined}><div>
        <ol className={boxes.list} style={{ marginTop: 10 }}>{finished.map(box)}</ol>
      </div></div>
    </section> : null}
  </>;
}
