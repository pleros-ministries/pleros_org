"use client";
import { useState, type ReactNode } from "react";
import { CheckIcon } from "lucide-react";

import base from "../home-tasks/tasks.module.css";
import styles from "../home-boxes/boxes.module.css";

type Item = { key: string; title: string; line: ReactNode; need?: boolean; done: boolean; action: string; primary?: boolean };

/**
 * Community Home as numbered boxes (Pastor, 11 December 2026): your reports, your groups, updates
 * from your groups, the feed and the inbox, each its own box. Counts, not names, except when one
 * or two people are left. Sample data only; no real member names.
 */
export function CommunityBoxesMockup() {
  const [role, setRole] = useState<"leader" | "member">("leader");
  const [busy, setBusy] = useState(true);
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

  return <div className={base.page}>
    <div className={base.switch} role="group" aria-label="Sample person">
      <button type="button" aria-pressed={leader} onClick={() => setRole("leader")}>Leads a group</button>
      <button type="button" aria-pressed={!leader} onClick={() => setRole("member")}>Member</button>
    </div>
    <div className={base.switch} role="group" aria-label="Sample day" style={{ marginTop: -12 }}>
      <button type="button" aria-pressed={busy} onClick={() => setBusy(true)}>Busy day</button>
      <button type="button" aria-pressed={!busy} onClick={() => setBusy(false)}>All caught up</button>
    </div>

    <h1 className={base.title}>Welcome, Tolu<span>{busy ? "Here’s what to catch up on" : "You’re all caught up"}</span></h1>
    <p className={base.lead}>{busy ? `${waiting} things need you across your communities` : "Nothing waiting across your communities"}</p>

    <ol className={styles.list} aria-label="What to catch up on">
      {items.map((item, index) => <li key={item.key} className={styles.box} data-done={item.done ? "" : undefined}>
        <span className={styles.num} aria-hidden="true">{item.done ? <CheckIcon strokeWidth={3} /> : index + 1}</span>
        <span className={styles.copy}><b>{item.title}</b><span className={item.need ? styles.need : undefined}>{item.line}</span></span>
        <div className={styles.body}><a href="#" className={item.primary ? styles.primary : styles.secondary}>{item.action}</a></div>
      </li>)}
    </ol>

    <p className={base.optional} style={{ marginTop: 24 }}>Below this, as now: the invitation row, then Who looks after you, The groups you look after, Other groups you’re part of and Who could you bring in? Updates from your groups is new: it counts posts in the groups you’re in since you last looked.</p>
  </div>;
}
