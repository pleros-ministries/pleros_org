"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ClipboardListIcon, InboxIcon, MessagesSquareIcon, NewspaperIcon, UsersIcon, type LucideIcon } from "lucide-react";

import base from "../home-tasks/tasks.module.css";
import styles from "../home-boxes/boxes.module.css";

const ICONS: Record<string, LucideIcon> = { reports: ClipboardListIcon, groups: UsersIcon, updates: MessagesSquareIcon, feed: NewspaperIcon, inbox: InboxIcon };
/** Each item's colour: reports blue, groups lilac, updates sand, feed apricot, inbox sky. */
const TONES: Record<string, [string, string]> = { reports: ["#e4ebfd", "#2331ae"], groups: ["#ece6fb", "#463783"], updates: ["#f0dcb4", "#5a3d0c"], feed: ["#fde6dc", "#8a4322"], inbox: ["#d4e8fc", "#16406e"] };
type Item = { key: string; title: string; line: ReactNode; need?: boolean; done: boolean; action: string; primary?: boolean };

/**
 * Community Home as numbered boxes (Pastor, 11 December 2026): your reports, your groups, updates
 * from your groups, the feed and the inbox, each its own box. Counts, not names, except when one
 * or two people are left. Sample data only; no real member names.
 */
export function CommunityBoxesMockup() {
  const [role, setRole] = useState<"leader" | "member">("leader");
  const [busy, setBusy] = useState(true);
  const [marks, setMarks] = useState<"numbers" | "icons">("numbers");
  const [showDone, setShowDone] = useState(false);
  const leader = role === "leader";

  const items: Item[] = [
    { key: "reports", title: "Your reports", done: !busy, need: busy,
      line: busy ? "Ministry and Meetings not reported yet" : "All in for today", action: busy ? "Fill them in" : "View", primary: busy },
    ...(leader ? [{ key: "groups", title: "Your groups’ reports", done: !busy, need: busy,
      line: busy ? "3 of 8 yet to report today" : "All 8 reported today", action: busy ? "See who" : "See all" }] : []),
    { key: "updates", title: "Updates from your groups", done: false,
      line: busy ? "2 new in Thursday prayer group · 1 in Young adults" : "Nothing new from your groups", action: busy ? "Read them" : "Open groups" },
    { key: "feed", title: "Feed", done: false,
      line: busy ? "6 new posts · 3 new comments on your posts" : "Nothing new today", action: busy ? "Read them" : "Share something" },
    { key: "inbox", title: "Inbox", done: false,
      line: busy ? "2 conversations with new messages" : "No new messages", action: busy ? "Reply" : "Start a chat" },
  ];
  const waiting = busy ? items.length : 0;

  // Each item keeps its number in the day's order, wherever it sits.
  const row = (item: Item) => { const index = items.indexOf(item); return <li key={item.key} className={styles.box} style={{ "--chip-bg": TONES[item.key]![0], "--chip-fg": TONES[item.key]![1] } as CSSProperties} data-done={item.done ? "" : undefined}>
    <span className={styles.num} aria-hidden="true">{marks === "icons" ? (() => { const Icon = ICONS[item.key]!; return <><Icon strokeWidth={1.9} />{item.done ? <i className={styles.badge}><CheckIcon strokeWidth={3.4} /></i> : null}</>; })() : item.done ? <CheckIcon strokeWidth={3} /> : index + 1}</span>
    <span className={styles.copy}><b>{item.title}</b><span className={item.need ? styles.need : undefined}>{item.line}</span></span>
    <div className={styles.body}><a href="#" className={item.primary ? styles.primary : styles.secondary}>{item.action}</a></div>
  </li>; };

  return <div className={base.page}>
    <div className={base.switch} role="group" aria-label="Sample person">
      <button type="button" aria-pressed={leader} onClick={() => setRole("leader")}>Leads a group</button>
      <button type="button" aria-pressed={!leader} onClick={() => setRole("member")}>Member</button>
    </div>
    <div className={base.switch} role="group" aria-label="Sample day" style={{ marginTop: -12 }}>
      <button type="button" aria-pressed={busy} onClick={() => setBusy(true)}>Busy day</button>
      <button type="button" aria-pressed={!busy} onClick={() => setBusy(false)}>All caught up</button>
    </div>
    <div className={base.switch} role="group" aria-label="Mark each item with" style={{ marginTop: -12 }}>
      <button type="button" aria-pressed={marks === "numbers"} onClick={() => setMarks("numbers")}>Numbers</button>
      <button type="button" aria-pressed={marks === "icons"} onClick={() => setMarks("icons")}>Icons</button>
    </div>

    <h1 className={base.title}>Welcome, Tolu<span>{busy ? "Here’s what to catch up on" : "You’re all caught up"}</span></h1>
    <p className={base.lead}>{busy ? `${waiting} things need you across your communities` : "Nothing waiting across your communities"}</p>

    <ol className={styles.list} data-icons={marks === "icons" ? "" : undefined} aria-label="What to catch up on">
      {items.filter(item => !item.done).map(row)}
    </ol>
    {items.some(item => item.done) ? <section className={styles.doneWrap} aria-label="Done">
      <button type="button" className={styles.doneToggle} aria-expanded={showDone} onClick={() => setShowDone(open => !open)}>
        Done ({items.filter(item => item.done).length})<ChevronDownIcon aria-hidden="true" />
      </button>
      <div className={styles.fold} data-open={showDone ? "" : undefined}><div>
        <ol className={styles.list} data-icons={marks === "icons" ? "" : undefined} style={{ marginTop: 10 }}>{items.filter(item => item.done).map(row)}</ol>
      </div></div>
    </section> : null}

    <p className={base.optional} style={{ marginTop: 24 }}>Below this, as now: the invitation row, then Who looks after you, The groups you look after, Other groups you’re part of and Who could you bring in? Updates from your groups is new: it counts posts in the groups you’re in since you last looked.</p>
  </div>;
}
