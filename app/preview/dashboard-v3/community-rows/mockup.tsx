"use client";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronRightIcon, ClipboardListIcon, InboxIcon, MessagesSquareIcon, NewspaperIcon, SparklesIcon, UsersIcon, type LucideIcon } from "lucide-react";

import styles from "../home-rows/rows.module.css";
import own from "./community.module.css";

type Item = { key: string; title: string; line: string; flag?: string; done: boolean; count?: number; bg: string; fg: string; icon: LucideIcon };
type Callout = "chip" | "dot" | "text";

/**
 * Community Home in the same light rows as You Home (user, 11 December 2026): each place that needs
 * you has its own icon on a tile in its colours, top-aligned (Tiimo), the words, a small count where
 * something is new, and one round control. Colours are crisper than the first pastels (user, 11
 * December 2026). What needs you is called out three ways to compare: a soft chip (Attio), a dot by
 * dark text (Tiimo), or the line in a deeper attention colour (Todoist). Sample data only; no real names.
 */
export function CommunityRowsMockup() {
  const [leader, setLeader] = useState(true);
  const [busy, setBusy] = useState(true);
  const [callout, setCallout] = useState<Callout>("chip");
  const items: Item[] = [
    { key: "reports", title: "Your reports", done: !busy, line: busy ? "Ministry and Meetings" : "All in for today", flag: busy ? "2 to fill in" : undefined, bg: "#e9efff", fg: "#2f5be0", icon: ClipboardListIcon },
    ...(leader ? [{ key: "groups", title: "Your groups’ reports", done: !busy, line: busy ? "5 of 8 reported today" : "All 8 reported today", flag: busy ? "3 yet to report" : undefined, bg: "#efeaff", fg: "#6b4fd8", icon: UsersIcon }] : []),
    ...(busy ? [{ key: "updates", title: "Updates from your groups", done: false, line: "2 in Thursday prayer group · 1 in Young adults", count: 3, bg: "#fff1d6", fg: "#b86f00", icon: MessagesSquareIcon }] : []),
    { key: "feed", title: "Feed", done: false, line: busy ? "6 new posts · 3 new comments on your posts" : "Nothing new today", count: busy ? 9 : undefined, bg: "#ffe8df", fg: "#dd5426", icon: NewspaperIcon },
    { key: "inbox", title: "Inbox", done: false, line: busy ? "2 conversations with new messages" : "No new messages", count: busy ? 2 : undefined, bg: "#e1f1ff", fg: "#1877c9", icon: InboxIcon },
  ];
  const waiting = items.filter(item => item.flag || item.count).length;
  /** The line, with what needs you called out the chosen way. */
  const line = (item: Item) => {
    if (!item.flag) return <span>{item.line}</span>;
    if (callout === "chip") return <span className={own.lineWithChip}><em className={own.chip}><i aria-hidden="true" />{item.flag}</em>{item.line}</span>;
    if (callout === "dot") return <span className={own.dotLine}><i aria-hidden="true" />{item.flag} · {item.line}</span>;
    return <span className={own.needText}>{item.flag} · {item.line}</span>;
  };

  return <div className={styles.page}>
    <div className={own.switch} role="group" aria-label="Sample person">
      <button type="button" aria-pressed={leader} onClick={() => setLeader(true)}>Leads a group</button>
      <button type="button" aria-pressed={!leader} onClick={() => setLeader(false)}>Member</button>
    </div>
    <div className={own.switch} role="group" aria-label="Call out what needs you">
      {([["chip", "Chip"], ["dot", "Dot"], ["text", "Deeper text"]] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={callout === key} onClick={() => setCallout(key)}>{label}</button>)}
    </div>
    <div className={own.switch} role="group" aria-label="Sample day">
      <button type="button" aria-pressed={busy} onClick={() => setBusy(true)}>Busy day</button>
      <button type="button" aria-pressed={!busy} onClick={() => setBusy(false)}>All caught up</button>
    </div>

    <h1 className={styles.title}>Welcome, Tolu<span>{waiting ? "Here’s what to catch up on" : "You’re all caught up"}</span></h1>
    <p className={styles.lead}>{waiting ? `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you across your communities` : "Nothing waiting across your communities"}
      <span className={styles.count}><SparklesIcon aria-hidden="true" />{waiting}</span></p>

    <ol className={styles.list} aria-label="What to catch up on">
      {items.map(item => {
        const Icon = item.icon;
        return <li key={item.key} className={styles.row} data-done={item.done ? "" : undefined}>
          <div className={styles.main}>
            <span className={own.tile} style={{ background: item.bg, color: item.fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>
            <span className={styles.words}><b>{item.title}</b>{line(item)}</span>
            {item.count ? <span className={own.badge} aria-label={`${item.count} new`}>{item.count}</span> : null}
            <a href="#" className={styles.control} data-kind={item.done ? "done" : "go"} aria-label={`Open ${item.title}`}><i>{item.done ? <CheckIcon strokeWidth={3} /> : <ChevronRightIcon strokeWidth={2.4} />}</i></a>
          </div>
        </li>;
      })}
    </ol>

    <p className={styles.note}>Mockup: each row opens its page, as now. Below this, as now: the invitation row, Who looks after you, The groups you look after, Other groups you’re part of and Who could you bring in?</p>
  </div>;
}
