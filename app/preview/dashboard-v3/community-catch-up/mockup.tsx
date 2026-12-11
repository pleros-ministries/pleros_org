"use client";
import { useState } from "react";

import { CatchUpList } from "@/components/community/catch-up-list";
import { catchUpItems } from "@/lib/community/catch-up";
import styles from "../home-tasks/tasks.module.css";

const row = (category: "devotional" | "ministry" | "meetings", title: string, status: string) => ({ category, title, description: "", status, tone: "neutral" as const });

/** The live Community catch-up list, with sample data (no real member names). */
export function CommunityCatchUpMockup() {
  const [role, setRole] = useState<"leader" | "member">("leader");
  const [busy, setBusy] = useState(true);
  const items = catchUpItems({
    day: "2026-12-09",
    reports: busy ? [row("devotional", "Devotion", "Confirmed"), row("ministry", "Ministry", "Not reported"), row("meetings", "Meetings", "Not reported")] : [row("devotional", "Devotion", "Confirmed"), row("ministry", "Ministry", "Reported"), row("meetings", "Meetings", "Nil declared")],
    feed: busy ? { posts: 6, comments: 3 } : { posts: 0, comments: 0 },
    unread: busy ? 2 : 0,
    updates: busy ? { total: 3, groups: [{ name: "Thursday prayer group", posts: 2 }, { name: "Young adults", posts: 1 }] } : null,
    groups: role === "leader" ? { sent: [], sentCount: busy ? 5 : 8, total: 8, othersCount: busy ? 3 : 0,
      others: busy ? [{ userId: "a", name: "Grace Eze", groupName: null, silentDays: 2 }, { userId: "b", name: "Funmi Ojo", groupName: null, silentDays: 1 }, { userId: "c", name: "Samuel Adeleke", groupName: null, silentDays: 1 }] : [] } : null,
  });

  return <div className={styles.page}>
    <div className={styles.switch} role="group" aria-label="Sample person">
      <button type="button" aria-pressed={role === "leader"} onClick={() => setRole("leader")}>Leads a group</button>
      <button type="button" aria-pressed={role === "member"} onClick={() => setRole("member")}>Member</button>
    </div>
    <div className={styles.switch} role="group" aria-label="Sample day" style={{ marginTop: -12 }}>
      <button type="button" aria-pressed={busy} onClick={() => setBusy(true)}>Busy day</button>
      <button type="button" aria-pressed={!busy} onClick={() => setBusy(false)}>All caught up</button>
    </div>
    <CatchUpList items={items} firstName="Tolu" />
    <p className={styles.optional} style={{ marginTop: 24 }}>Below this, as now: the invitation row, then Who looks after you, The groups you look after, Other groups you’re part of and Who could you bring in?</p>
  </div>;
}
