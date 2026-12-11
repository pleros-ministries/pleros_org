"use client";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronRightIcon, ClipboardListIcon, InboxIcon, MessagesSquareIcon, NewspaperIcon, SparklesIcon, UsersIcon, type LucideIcon } from "lucide-react";

import styles from "../home-rows/rows.module.css";
import own from "./community.module.css";

type Item = { key: string; title: string; line: string; need?: boolean; done: boolean; count?: number; bg: string; fg: string; icon: LucideIcon };

/**
 * Community Home in the same light rows as You Home (user, 11 December 2026): each place that needs
 * you is a white row with its own icon tile on the left (Tiimo), the words, and one round control on
 * the right, with a small count where something is new. All in fills with the soft tint and a tick.
 * Sample data only; no real names.
 */
export function CommunityRowsMockup() {
  const [leader, setLeader] = useState(true);
  const [busy, setBusy] = useState(true);
  const items: Item[] = [
    { key: "reports", title: "Your reports", done: !busy, need: busy, line: busy ? "Ministry and Meetings not reported yet" : "All in for today", bg: "#e4ebfd", fg: "#2331ae", icon: ClipboardListIcon },
    ...(leader ? [{ key: "groups", title: "Your groups’ reports", done: !busy, need: busy, line: busy ? "3 of 8 yet to report today" : "All 8 reported today", count: busy ? 3 : undefined, bg: "#ece6fb", fg: "#463783", icon: UsersIcon }] : []),
    ...(busy ? [{ key: "updates", title: "Updates from your groups", done: false, line: "2 in Thursday prayer group · 1 in Young adults", count: 3, bg: "#f0dcb4", fg: "#5a3d0c", icon: MessagesSquareIcon }] : []),
    { key: "feed", title: "Feed", done: false, line: busy ? "6 new posts · 3 new comments on your posts" : "Nothing new today", count: busy ? 9 : undefined, bg: "#fde6dc", fg: "#8a4322", icon: NewspaperIcon },
    { key: "inbox", title: "Inbox", done: false, line: busy ? "2 conversations with new messages" : "No new messages", count: busy ? 2 : undefined, bg: "#d4e8fc", fg: "#16406e", icon: InboxIcon },
  ];
  const waiting = items.filter(item => item.need || item.count).length;

  return <div className={styles.page}>
    <div className={own.switch} role="group" aria-label="Sample person">
      <button type="button" aria-pressed={leader} onClick={() => setLeader(true)}>Leads a group</button>
      <button type="button" aria-pressed={!leader} onClick={() => setLeader(false)}>Member</button>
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
            <span className={styles.words}><b>{item.title}</b><span className={item.need ? own.need : undefined}>{item.line}</span></span>
            {item.count ? <span className={own.badge} aria-label={`${item.count} new`}>{item.count}</span> : null}
            <a href="#" className={styles.control} data-kind={item.done ? "done" : "go"} aria-label={`Open ${item.title}`}><i>{item.done ? <CheckIcon strokeWidth={3} /> : <ChevronRightIcon strokeWidth={2.4} />}</i></a>
          </div>
        </li>;
      })}
    </ol>

    <p className={styles.note}>Mockup: each row opens its page, as now. Below this, as now: the invitation row, Who looks after you, The groups you look after, Other groups you’re part of and Who could you bring in?</p>
  </div>;
}
