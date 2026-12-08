"use client";
import { useState } from "react";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import styles from "../home-tasks/tasks.module.css";

/** Sample people only. */
const QUIET = ["Grace Eze", "Funmi Ojo", "Samuel Adeleke"];

type Item = { key: string; title: string; line: React.ReactNode; action: string; done?: boolean; fresh?: boolean };

export function CommunityCatchUpMockup() {
  const [role, setRole] = useState<"leader" | "member">("leader");
  const [day, setDay] = useState<"busy" | "quiet">("busy");
  const [reminded, setReminded] = useState(false);
  const busy = day === "busy";

  // Reports first, for the priority they carry (Pastor, 6 December 2026); then feed, inbox and groups.
  const items: Item[] = [
    { key: "reports", title: "Your reports",
      done: !busy, line: busy ? <span className={styles.need}>Ministry and Meetings still to fill in</span> : <span className={styles.ok}>All in for today</span>, action: busy ? "Report" : "View" },
    { key: "feed", title: "Feed", fresh: busy,
      line: <span className={busy ? styles.newCount : undefined}>{busy ? "6 new posts · 3 new comments" : "Nothing new. Share something with your community"}</span>, action: busy ? "Open" : "Post" },
    { key: "inbox", title: "Inbox", fresh: busy,
      line: <span className={busy ? styles.newCount : undefined}>{busy ? "2 new, from Ada Okafor and Tunde Bello" : "No new messages. Chat with someone"}</span>, action: busy ? "Reply" : "New chat" },
    ...(role === "leader" ? [{ key: "groups", title: "Your groups",
      done: !busy || reminded,
      line: busy
        ? <span className={reminded ? styles.ok : styles.need}>{reminded ? "Reminded 3 people · 5 of 8 reported today" : `Not yet: ${QUIET.join(", ")}`}</span>
        : <span className={styles.ok}>All 8 reported today</span>,
      action: busy && !reminded ? "Remind" : "See all" }] : []),
  ];
  const waiting = items.filter(item => !item.done && (item.key === "reports" || item.key === "groups" || item.fresh)).length;

  return <div className={styles.page}>
    <div className={styles.switch} role="group" aria-label="Sample person">
      <button type="button" aria-pressed={role === "leader"} onClick={() => setRole("leader")}>Leads a group</button>
      <button type="button" aria-pressed={role === "member"} onClick={() => setRole("member")}>Member</button>
    </div>
    <div className={styles.switch} role="group" aria-label="Sample day" style={{ marginTop: -12 }}>
      <button type="button" aria-pressed={busy} onClick={() => { setDay("busy"); setReminded(false); }}>Busy day</button>
      <button type="button" aria-pressed={!busy} onClick={() => setDay("quiet")}>All caught up</button>
    </div>

    <h1 className={styles.title}>Tolu, here’s what to catch up on</h1>
    <p className={styles.lead}>{waiting ? `${waiting} ${waiting === 1 ? "thing needs" : "things need"} you across your communities` : "You’re all caught up across your communities"}</p>

    <section className={styles.section} aria-label="What to catch up on">
      <ol className={styles.list}>
        {items.map((item, index) => <li key={item.key} className={styles.task} data-done={item.done ? "" : undefined}>
          <span className={styles.num} aria-hidden="true">{item.done ? <CheckIcon className="size-3" strokeWidth={3} /> : index + 1}</span>
          <span className={styles.copy}><b>{item.title}</b>{item.line}</span>
          <button type="button" className={styles.action} data-primary={!item.done && index === 0 ? "" : undefined} onClick={() => item.key === "groups" && busy ? setReminded(true) : undefined}>{item.action}{item.done || index === 0 ? null : <ChevronRightIcon aria-hidden="true" />}</button>
        </li>)}
      </ol>
      <p className={styles.note}>The same list as You Home: what needs your attention first, one row each.</p>
    </section>

    <section className={styles.section} aria-labelledby="people-heading">
      <div className={styles.sectionHead}><h2 id="people-heading">Your people</h2></div>
      <ol className={styles.list}>
        <li className={styles.task}><span className={styles.copy}><b>Who looks after you</b><span>Ada Okafor leads your group</span></span><button type="button" className={styles.action}>Message<ChevronRightIcon aria-hidden="true" /></button></li>
        {role === "leader" ? <li className={styles.task}><span className={styles.copy}><b>The groups you look after</b><span>2 groups · 8 people</span></span><button type="button" className={styles.action}>Open<ChevronRightIcon aria-hidden="true" /></button></li> : null}
        <li className={styles.task}><span className={styles.copy}><b>Other groups you’re part of</b><span>Yaba location · Young adults</span></span><button type="button" className={styles.action}>Open<ChevronRightIcon aria-hidden="true" /></button></li>
      </ol>
    </section>
  </div>;
}
