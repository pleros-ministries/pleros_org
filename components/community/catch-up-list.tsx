import Link from "next/link";
import type { CSSProperties } from "react";
import { CheckIcon } from "lucide-react";

import { catchUpLead, catchUpTitle, type CatchUpItem } from "@/lib/community/catch-up";
import cards from "@/components/dashboard/v3/home-cards.module.css";
import styles from "@/components/dashboard/v3/home-tasks.module.css";

/** Each card's field and ink. `art` names its tile in `public/assets/dashboard/home-cards/` once it has one. */
const CARD_LOOK: Record<CatchUpItem["key"], { field: string; ink: string; art?: string }> = {
  reports: { field: "#c7d5ed", ink: "#2331ae" },
  groups: { field: "#d9d2ee", ink: "#463783" },
  feed: { field: "#f1ceb3", ink: "#8a4322" },
  inbox: { field: "#e8cd9a", ink: "#5c3f0c" },
};
const SECTIONS: { id: string; title: string; keys: CatchUpItem["key"][] }[] = [
  { id: "catch-up-reports", title: "Reports today", keys: ["reports", "groups"] },
  { id: "catch-up-community", title: "Your community", keys: ["feed", "inbox"] },
];

/**
 * Community Home's catch-up, as cards (Pastor, 10 December 2026: the numbered list read
 * soulless): the same card language as You Home, naming where your attention should go
 * across your communities. A card on its own in a section takes the whole row.
 */
export function CatchUpList({ items, firstName }: { items: CatchUpItem[]; firstName: string | null }) {
  const waiting = items.filter(item => item.waiting).length;
  const card = (item: CatchUpItem, wide: boolean) => {
    const look = CARD_LOOK[item.key];
    const style = { "--field": look.field, "--ink": look.ink, ...(look.art ? { "--art-1x": `url("/assets/dashboard/home-cards/${look.art}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/home-cards/${look.art}-tile-384.webp")` } : {}) } as CSSProperties;
    return <Link key={item.key} href={item.href} prefetch={false} className={cards.card} style={style} data-wide={wide ? "" : undefined} aria-label={`${item.title}: ${item.detail}. ${item.label}`}>
      <span className={cards.top}>
        <span className={cards.name}>{item.title}{item.done ? <i className={cards.tick} aria-hidden="true"><CheckIcon strokeWidth={3} /></i> : null}</span>
        <span className={cards.ask}>{item.detail}</span>
      </span>
      <span className={cards.foot}><span className={cards.act}>{item.label}</span>{look.art ? <span className={cards.art} aria-hidden="true" /> : null}</span>
    </Link>;
  };
  return <>
    <div className={styles.heading}>
      <h1 className={styles.title}>{catchUpTitle(firstName, waiting)}</h1>
      <p className={styles.lead}>{catchUpLead(waiting)}</p>
    </div>
    {SECTIONS.map(section => {
      const mine = section.keys.map(key => items.find(item => item.key === key)).filter((item): item is CatchUpItem => Boolean(item));
      if (!mine.length) return null;
      return <section key={section.id} className={cards.section} aria-labelledby={section.id}>
        <div className={styles.sectionHead}><h2 id={section.id}>{section.title}</h2></div>
        {mine.length === 1 ? card(mine[0]!, true) : <div className={cards.grid}>{mine.map(item => card(item, false))}</div>}
      </section>;
    })}
  </>;
}
