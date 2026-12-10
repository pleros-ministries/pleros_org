"use client";
import { useState } from "react";
import { MegaphoneIcon, UsersRoundIcon } from "lucide-react";

import { DiscipleshipSheet, EvangelismSheet } from "@/components/community/report/ministry-sheets";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import styles from "./mockup.module.css";

/** Sample saved contacts (no real member names). */
const SAVED: MinistryContact[] = [
  { key: "private:1", name: "Ada Okafor", phone: "0803 555 0142", email: null, note: null },
  { key: "private:2", name: "Tunde Bello", phone: "0812 555 0199", email: null, note: null },
  { key: "legacy:3", name: "Grace Eze", phone: null, email: null, note: null },
  { key: "private:4", name: "Samuel Adeleke", phone: "0705 555 0110", email: null, note: null },
  { key: "private:5", name: "Funmi Ojo", phone: "0909 555 0177", email: null, note: null },
];

/** The live evangelism and discipleship sheets, in preview mode: they hand back what they'd save. */
export function SimpleMinistryMockup() {
  const [open, setOpen] = useState<"evangelism" | "discipleship" | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const summarise = (key: string, verb: string) => (payload: Record<string, unknown>) => {
    const count = Number(payload.peopleCount) || 0;
    setDone(current => ({ ...current, [key]: `${count} ${count === 1 ? "person" : "people"} ${verb}` }));
  };
  const rows = [
    { key: "evangelism", title: "Evangelism", empty: "A name and a phone number", icon: MegaphoneIcon },
    { key: "discipleship", title: "Discipleship", empty: "A name and what you did", icon: UsersRoundIcon },
  ] as const;

  return <section className={styles.page}>
    <header><h1>Ministry</h1><p className={styles.sub}>Today · the people you reached and discipled</p></header>
    <div className={styles.panel}>
      {rows.map(row => <div key={row.key} className={styles.entry}>
        <span className={styles.chipIcon} style={{ background: "#dcefe3", color: "#1f6b45" }} aria-hidden="true"><row.icon className="size-[18px]" /></span>
        <span className={styles.copy}><span className={styles.title}>{row.title}</span>
          <span className={`${styles.meta} ${done[row.key] ? styles.done : ""}`}>{done[row.key] ?? row.empty}</span></span>
        <button type="button" className={styles.button} onClick={() => setOpen(row.key)}>Report</button>
      </div>)}
    </div>
    <div className={styles.note}>
      These are the live sheets, in preview mode:
      <ul>
        <li>Evangelism is a name and a phone number, and the phone is optional. Three rows to start, add more as you need.</li>
        <li>Discipleship is a name and what you did. “What you did” opens once you write a name, with “Checked up on” ticked, so a name alone is enough.</li>
        <li>Typing a name offers the people you’ve reported before, saved or not.</li>
        <li>Gone: broadcast or one-to-one, how, where, platform, saved, filled and healed, and the others-you-didn’t-name counter. A crowd or post is one optional number.</li>
      </ul>
    </div>
    {open === "evangelism" ? <EvangelismSheet dateKey="2026-12-08" contacts={SAVED} onClose={() => setOpen(null)} onPreviewSave={summarise("evangelism", "reached")} /> : null}
    {open === "discipleship" ? <DiscipleshipSheet dateKey="2026-12-08" contacts={SAVED} onClose={() => setOpen(null)} onPreviewSave={summarise("discipleship", "discipled")} /> : null}
  </section>;
}
