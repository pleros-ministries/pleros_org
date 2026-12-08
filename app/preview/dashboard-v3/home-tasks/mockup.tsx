"use client";
import { useState } from "react";
import { BookOpenIcon, BriefcaseIcon, CalendarCheckIcon, CheckIcon, HandHeartIcon, MoonStarIcon } from "lucide-react";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { DiscipleshipSheet, EvangelismSheet } from "@/components/community/report/ministry-sheets";
import styles from "./tasks.module.css";

type Key = "teaching" | "prayer" | "bible" | "ministry" | "meetings";
type Task = { key: Key; title: string; todo: string; done: string; action: string; chip: React.ReactNode; tone?: [string, string] };

const TASKS: Task[] = [
  { key: "teaching", title: "Today’s teaching", todo: "Level 1 · The Walk of Faith", done: "Listened", action: "Listen",
    chip: <img src="/assets/dashboard/learning-cards/sogp-tile-192.webp" alt="" /> },
  { key: "prayer", title: "Prayer Watch", todo: "Morning 5:30 am · Evening 8:30 pm", done: "Morning reported", action: "Report",
    chip: <MoonStarIcon className="size-[18px]" />, tone: ["#f0dcb4", "#6b4a12"] },
  { key: "bible", title: "Bible reading", todo: "Romans 5–6 · 2 chapters", done: "Romans 5–6 read", action: "Report",
    chip: <BookOpenIcon className="size-[18px]" />, tone: ["#e4ebfd", "#2331ae"] },
  { key: "ministry", title: "Ministry", todo: "Evangelism or discipleship", done: "", action: "Report",
    chip: <HandHeartIcon className="size-[18px]" />, tone: ["#dcefe3", "#1f6b45"] },
  { key: "meetings", title: "Meetings", todo: "A service or meeting you attended", done: "Sunday service reported", action: "Report",
    chip: <CalendarCheckIcon className="size-[18px]" />, tone: ["#f6d9de", "#7a2e45"] },
];

const STATES = { fresh: [] as Key[], partway: ["teaching", "prayer"] as Key[], done: TASKS.map(task => task.key) };

/** The title says how far today has got, in God's purpose (Pastor, 6 December 2026). */
function lead(done: number, total: number) {
  if (!done) return "Your tasks in God’s purpose today. Let’s get started";
  if (done === total) return "Everything is in for today. Well done";
  return `${total - done} to go. Keep going`;
}

export function HomeTasksMockup() {
  const [state, setState] = useState<keyof typeof STATES>("partway");
  const [done, setDone] = useState<Key[]>(STATES.partway);
  const [ministryNote, setMinistryNote] = useState("2 people reached");
  const [sheet, setSheet] = useState<null | "ministry" | "evangelism" | "discipleship">(null);
  const [assignment, setAssignment] = useState(false);
  const pick = (next: keyof typeof STATES) => { setState(next); setDone(STATES[next]); setAssignment(next === "done"); };
  const finish = (key: Key) => setDone(list => list.includes(key) ? list : [...list, key]);
  const report = (task: Task) => task.key === "ministry" ? setSheet("ministry") : finish(task.key);
  const ordered = [...TASKS.filter(task => !done.includes(task.key)), ...TASKS.filter(task => done.includes(task.key))];
  const count = done.length;

  return <div className={styles.page}>
    <div className={styles.switch} role="group" aria-label="Sample day">
      {([["fresh", "Fresh day"], ["partway", "Part way"], ["done", "All done"]] as const).map(([key, label]) =>
        <button key={key} type="button" aria-pressed={state === key} onClick={() => pick(key)}>{label}</button>)}
    </div>

    <h1 className={styles.title}>Welcome, Tolu<span><span className={styles.count}>{count} of {TASKS.length}</span> tasks done today</span></h1>
    <p className={styles.lead}>{lead(count, TASKS.length)}</p>
    <div className={styles.dots} aria-hidden="true">{TASKS.map((task, index) => <i key={task.key} data-on={index < count ? "" : undefined} />)}</div>

    <section className={styles.section} aria-labelledby="tasks-heading">
      <div className={styles.sectionHead}><h2 id="tasks-heading">Today’s tasks</h2><a className={styles.quiet} href="#">See your month</a></div>
      {/* What's left comes first; finished tasks settle at the foot with a tick. */}
      <ol className={styles.list}>
        {ordered.map(task => {
          const isDone = done.includes(task.key);
          return <li key={task.key} className={styles.task} data-done={isDone ? "" : undefined}>
            <span className={styles.num} aria-hidden="true">{isDone ? <CheckIcon className="size-3" strokeWidth={3} /> : TASKS.indexOf(task) + 1}</span>
            <span className={styles.chip} style={task.tone ? { background: task.tone[0], color: task.tone[1] } : undefined} aria-hidden="true">{task.chip}</span>
            <span className={styles.copy}><b>{task.title}</b>
              <span className={isDone ? styles.ok : undefined}>{isDone ? (task.key === "ministry" ? ministryNote : task.done) : task.todo}</span></span>
            <button type="button" className={styles.action} data-primary={!isDone && task.key === "teaching" ? "" : undefined} onClick={() => report(task)}>{isDone ? "Edit" : task.action}</button>
          </li>;
        })}
      </ol>
      <ol className={styles.list} style={{ marginTop: 10 }}>
        <li className={styles.task} data-done={assignment ? "" : undefined}>
          <span className={styles.chip} style={{ background: "#efe7d8", color: "#6b4a12" }} aria-hidden="true"><BriefcaseIcon className="size-[18px]" /></span>
          <span className={styles.copy}><b>Natural assignment</b><span className={assignment ? styles.ok : undefined}>{assignment ? "Reported" : "Optional · your work or studies today"}</span></span>
          <button type="button" className={styles.action} onClick={() => setAssignment(true)}>{assignment ? "Edit" : "Report"}</button>
        </li>
      </ol>
      <p className={styles.note}>Reporting a task here files it in My reports, so there’s nothing to report twice.</p>
    </section>

    <p className={styles.optional} style={{ marginTop: 28 }}>Below this, as now: Invite someone to Pleros, then the month’s leaderboard. “Check in with your community” is gone; it lives in Community.</p>

    {sheet === "ministry" ? <ReportSheet title="Ministry" subtitle="What did you do today?" onClose={() => setSheet(null)}>
      {() => <div style={{ display: "grid", gap: 8 }}>
        <button type="button" className={sheetStyles.disclosure} onClick={() => setSheet("evangelism")}><span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>Evangelism</span><span className={sheetStyles.hint}>A name and a phone number</span></span></button>
        <button type="button" className={sheetStyles.disclosure} onClick={() => setSheet("discipleship")}><span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>Discipleship</span><span className={sheetStyles.hint}>A name and what you did</span></span></button>
      </div>}
    </ReportSheet> : null}
    {sheet === "evangelism" ? <EvangelismSheet dateKey="2026-12-08" contacts={[]} onClose={() => setSheet(null)} onPreviewSave={payload => { setMinistryNote(`${payload.peopleCount} ${payload.peopleCount === 1 ? "person" : "people"} reached`); finish("ministry"); }} /> : null}
    {sheet === "discipleship" ? <DiscipleshipSheet dateKey="2026-12-08" contacts={[]} onClose={() => setSheet(null)} onPreviewSave={payload => { setMinistryNote(`${payload.peopleCount} ${payload.peopleCount === 1 ? "person" : "people"} discipled`); finish("ministry"); }} /> : null}
  </div>;
}
