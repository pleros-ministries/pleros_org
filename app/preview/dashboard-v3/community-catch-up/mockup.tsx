"use client";
import { useState } from "react";
import { CheckIcon, ClipboardListIcon, MessageCircleIcon, NewspaperIcon, UsersRoundIcon } from "lucide-react";

import styles from "../home-tasks/tasks.module.css";

/** Sample people only. */
const QUIET = ["Grace Eze", "Funmi Ojo", "Samuel Adeleke"];
const initials = (name: string) => name.split(" ").map(word => word[0]).join("");

type Item = { key: string; title: string; line: React.ReactNode; action: string; done?: boolean; badge?: number; chip: React.ReactNode; tone: [string, string]; extra?: React.ReactNode };

export function CommunityCatchUpMockup() {
  const [role, setRole] = useState<"leader" | "member">("leader");
  const [day, setDay] = useState<"busy" | "quiet">("busy");
  const [reminded, setReminded] = useState(false);
  const busy = day === "busy";

  // Reports first, for the priority they carry (Pastor, 6 December 2026); then feed, inbox and groups.
  const items: Item[] = [
    { key: "reports", title: "Your reports", chip: <ClipboardListIcon className="size-[18px]" />, tone: ["#e4ebfd", "#2331ae"],
      done: !busy, line: busy ? <span className={styles.need}>Ministry and Meetings still to fill in</span> : <span className={styles.ok}>All in for today</span>, action: busy ? "Report" : "View" },
    { key: "feed", title: "Feed", chip: <NewspaperIcon className="size-[18px]" />, tone: ["#fde9d7", "#8a4b14"], badge: busy ? 6 : undefined,
      line: <span>{busy ? "6 new posts and 3 new comments on posts you’re in" : "Nothing new. Share something with your community"}</span>, action: busy ? "Open" : "Post" },
    { key: "inbox", title: "Inbox", chip: <MessageCircleIcon className="size-[18px]" />, tone: ["#dcefe3", "#1f6b45"], badge: busy ? 2 : undefined,
      line: <span>{busy ? "New messages from Ada Okafor and Tunde Bello" : "No new messages. Chat with someone"}</span>, action: busy ? "Reply" : "New chat" },
    ...(role === "leader" ? [{ key: "groups", title: "Your groups", chip: <UsersRoundIcon className="size-[18px]" />, tone: ["#efe7fb", "#56209c"] as [string, string],
      done: !busy || reminded,
      line: busy
        ? <span className={reminded ? styles.ok : styles.need}>{reminded ? "Reminded 3 people · 5 of 8 reported today" : "5 of 8 reported today · 3 not yet"}</span>
        : <span className={styles.ok}>All 8 reported today</span>,
      extra: busy && !reminded ? <span className={styles.avatars} aria-label={`Not yet: ${QUIET.join(", ")}`}>{QUIET.map(name => <i key={name}>{initials(name)}</i>)}</span> : null,
      action: busy && !reminded ? "Remind" : "See all" }] : []),
  ];
  const waiting = items.filter(item => !item.done && (item.key === "reports" || item.key === "groups" || item.badge)).length;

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
          <span className={styles.chip} style={{ background: item.tone[0], color: item.tone[1] }} aria-hidden="true">{item.chip}</span>
          <span className={styles.copy}><b>{item.title}{item.badge ? <span className={styles.badge} aria-label={`${item.badge} new`}>{item.badge}</span> : null}</b>{item.line}{item.extra}</span>
          <button type="button" className={styles.action} data-primary={!item.done && index === 0 ? "" : undefined} onClick={() => item.key === "groups" && busy ? setReminded(true) : undefined}>{item.action}</button>
        </li>)}
      </ol>
      <p className={styles.note}>The same list as You Home: what needs your attention first, one row each. Remind sends a gentle nudge to the three who haven’t reported.</p>
    </section>

    <section className={styles.section} aria-labelledby="people-heading">
      <div className={styles.sectionHead}><h2 id="people-heading">Your people</h2></div>
      <ol className={styles.list}>
        <li className={styles.task}><span className={styles.copy}><b>Who looks after you</b><span>Ada Okafor leads your group</span></span><button type="button" className={styles.action}>Message</button></li>
        {role === "leader" ? <li className={styles.task}><span className={styles.copy}><b>The groups you look after</b><span>2 groups · 8 people</span></span><button type="button" className={styles.action}>Open</button></li> : null}
        <li className={styles.task}><span className={styles.copy}><b>Other groups you’re part of</b><span>Yaba location · Young adults</span></span><button type="button" className={styles.action}>Open</button></li>
      </ol>
    </section>
  </div>;
}
