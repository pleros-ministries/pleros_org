"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { catchUpLead, catchUpTitle, type CatchUpItem } from "@/lib/community/catch-up";
import boxes from "@/components/dashboard/v3/home-boxes.module.css";
import styles from "@/components/dashboard/v3/home-tasks.module.css";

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
  const box = (item: CatchUpItem) => <li key={item.key} className={boxes.box} data-done={item.done ? "" : undefined}>
    <span className={boxes.copy}>
      <b>{item.title}{item.done ? <i className={boxes.tick} aria-label="Done"><CheckIcon strokeWidth={3.2} /></i> : null}</b>
      <span className={item.tone === "need" ? boxes.need : undefined}>{item.detail}</span>
    </span>
    <div className={boxes.body}>
      <Link href={item.href} prefetch={false} className={item.key === first ? boxes.primary : boxes.secondary} aria-label={`${item.label}: ${item.title}`}>{item.label}</Link>
    </div>
  </li>;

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
