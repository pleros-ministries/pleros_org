"use client";
import { useState } from "react";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import styles from "../home-tasks/tasks.module.css";

/** PPC's Levels 1 to 3: 5, 11 and 34 teachings (the Doctrinal path). */
const LEVELS = [
  { level: 1, name: "Foundations", total: 5 },
  { level: 2, name: "Doctrinal summaries", total: 11 },
  { level: 3, name: "Your Walk in Purpose", total: 34 },
];
const SAMPLE = { doctrinal: [5, 3, 0], podcast: [0, 0, 0] };

export function PpcCertificateMockup() {
  const [path, setPath] = useState<"doctrinal" | "podcast">("doctrinal");
  const done = SAMPLE[path];
  const teachingsDone = done.reduce((sum, n) => sum + n, 0), teachingsTotal = LEVELS.reduce((sum, row) => sum + row.total, 0);

  return <div className={styles.page}>
    <div className={styles.switch} role="group" aria-label="Sample learner">
      <button type="button" aria-pressed={path === "doctrinal"} onClick={() => setPath("doctrinal")}>On the Doctrinal path</button>
      <button type="button" aria-pressed={path === "podcast"} onClick={() => setPath("podcast")}>On the Podcast path</button>
    </div>

    <h1 className={styles.title}>Your PPC certificate</h1>
    <p className={styles.lead}>For completing the PPC teachings, Levels 1, 2 and 3 · {teachingsDone} of {teachingsTotal} done</p>

    {/* Podcast learners are told plainly, and invited to add the levels (Pastor, 6 December 2026). */}
    {path === "podcast" ? <section className={styles.section}>
      <ol className={styles.list}>
        <li className={styles.task}>
          <span className={styles.copy}><b>Podcasts don’t count towards it</b><span>Keep your podcast and take the PPC levels alongside it, a teaching a day</span></span>
        </li>
      </ol>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" className={styles.button} data-primary="">Add the Doctrinal path</button>
        <button type="button" className={styles.button}>Switch to it instead</button>
      </div>
    </section> : null}

    <section className={styles.section} aria-labelledby="covers-heading">
      <div className={styles.sectionHead}><h2 id="covers-heading">What it covers</h2></div>
      <ol className={styles.list}>
        {LEVELS.map((row, index) => {
          const complete = done[index] === row.total;
          return <li key={row.level} className={styles.task} data-done={complete ? "" : undefined}>
            <span className={styles.num} aria-hidden="true">{complete ? <CheckIcon className="size-3" strokeWidth={3} /> : row.level}</span>
            <span className={styles.copy}><b>PPC Level {row.level} · {row.name}</b>
              <span className={complete ? styles.ok : undefined}>{complete ? `All ${row.total} teachings and assessments done` : `${done[index]} of ${row.total} teachings · with their assessments`}</span></span>
            {complete ? null : <button type="button" className={styles.action} aria-label={done[index] ? "Continue" : "Start"}><ChevronRightIcon aria-hidden="true" /></button>}
          </li>;
        })}
      </ol>
    </section>

    <section className={styles.section} aria-labelledby="also-heading">
      <div className={styles.sectionHead}><h2 id="also-heading">Also needed</h2></div>
      <ol className={styles.list}>
        <li className={styles.task}><span className={styles.copy}><b>Group reviews</b><span className={styles.need}>2 of 3 attended · 1 make-up pending</span></span><button type="button" className={styles.action} aria-label="View"><ChevronRightIcon aria-hidden="true" /></button></li>
        <li className={styles.task}><span className={styles.copy}><b>Prayer Watch</b><span className={styles.need}>71% this month · 80% needed</span></span><button type="button" className={styles.action} aria-label="Report"><ChevronRightIcon aria-hidden="true" /></button></li>
      </ol>
      <p className={styles.note}>The certificate is only about the PPC levels. Podcast listening and the Library are for your growth and don’t count towards it.</p>
    </section>
  </div>;
}
