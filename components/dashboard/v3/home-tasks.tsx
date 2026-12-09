"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { listSavedReportContactsAction } from "@/app/(site)/dashboard/community/_actions/reporting-v3-actions";
import { DiscipleshipSheet, EvangelismSheet } from "@/components/community/report/ministry-sheets";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { useDayReportSheet } from "@/components/dashboard/month/day-report-sheet";
import type { DashboardHomeData } from "@/lib/dashboard/home";
import { homeTasks, orderTasks, tasksLead, tasksTitle, type HomeTask } from "@/lib/dashboard/home-tasks";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import styles from "./home-tasks.module.css";

/** The title: the welcome, then how far the day has got (Pastor, 6 December 2026). */
export function TasksHeading({ name, done, total }: { name?: string; done: number; total: number }) {
  return <div className={styles.heading}>
    <h1 className={styles.title} data-dashboard-greeting>{name ? `Welcome, ${name}` : "Welcome"}<span>{tasksTitle(done, total)}</span></h1>
    <p className={styles.lead}>{tasksLead(done, total)}</p>
    <div className={styles.track} aria-hidden="true">{Array.from({ length: total }, (_, index) => <i key={index} data-on={index < done ? "" : undefined} />)}</div>
  </div>;
}

/**
 * Today's tasks on You Home (Pastor, 6 December 2026): numbered, what's left
 * first, finished ones settling at the foot with a tick. Prayer Watch, Bible
 * reading and ministry report in place, in the same sheets as My reports, so
 * doing it here is the report.
 */
export function HomeTasks({ data, name }: { data: DashboardHomeData; name?: string }) {
  const month = data.sogp?.month ?? null;
  const tasks = homeTasks({ day: data.day, card: data.card, today: data.sogp?.today, month, reports: data.tasks?.reports, assignment: data.tasks?.assignment, minutesNow: data.tasks?.minutesNow ?? 0 });
  const order = orderTasks(tasks);
  const reporting = useDayReportSheet(month?.devotion);
  const [ministry, setMinistry] = useState<null | "choose" | "evangelism" | "discipleship">(null);
  const [contacts, setContacts] = useState<MinistryContact[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openMinistry() {
    setError(null);
    setMinistry("choose");
    // Saved people load once, while the choice is on screen.
    if (contacts) return;
    const result = await listSavedReportContactsAction().catch(() => null);
    setContacts(result?.ok ? result.value : []);
  }
  const act = (task: HomeTask) => {
    if (task.action.kind !== "sheet") return;
    if (task.action.sheet === "ministry") void openMinistry();
    else void reporting.start(task.action.sheet, data.day);
  };

  const row = (task: HomeTask) => {
    const number = order.number(task);
    const label = task.action.label;
    const busy = reporting.loading === `${task.key}-${data.day}`;
    const content = <>{busy ? "Opening…" : label}{task.key === "teaching" && !task.done ? null : <ChevronRightIcon aria-hidden="true" />}</>;
    const primary = task.key === "teaching" && !task.done ? "" : undefined;
    return <li key={task.key} className={styles.task} data-done={task.done ? "" : undefined}>
      <span className={styles.num} aria-hidden="true">{task.done ? <CheckIcon className="size-3" strokeWidth={3} /> : task.optional ? null : number}</span>
      <span className={styles.copy}><b>{task.title}</b><span className={task.done ? styles.ok : undefined}>{task.detail}</span></span>
      {task.action.kind === "link"
        ? <Link href={task.action.href} prefetch={false} className={styles.action} data-primary={primary} data-tour={task.key === "teaching" ? "home-learning" : undefined} aria-label={`${label}: ${task.title}`}>{content}</Link>
        : <button type="button" className={styles.action} disabled={busy} onClick={() => act(task)} aria-label={`${label}: ${task.title}`}>{content}</button>}
    </li>;
  };

  return <>
    <TasksHeading name={name} done={order.done} total={order.total} />
    <section className={styles.section} aria-labelledby="home-today-heading" data-tour="home-today">
      <div className={styles.sectionHead}>
        <h2 id="home-today-heading">Today’s tasks</h2>
        {month ? <Link href="/dashboard/sogp/month" prefetch={false} className={styles.quiet}>See your month</Link> : null}
      </div>
      <ol className={styles.list}>
        {order.counted.map(row)}
        {order.optional.length ? <><li aria-hidden="true"><p className={styles.group}>Optional</p></li>{order.optional.map(row)}</> : null}
      </ol>
      {reporting.error || error ? <p role="alert" className={styles.error}>{reporting.error ?? error}</p> : null}
      {data.tasks?.reports ? <p className={styles.note}>Reporting a task here files it in My reports, so there’s nothing to report twice.</p> : null}
    </section>
    {reporting.sheet}
    {ministry === "choose" ? <ReportSheet title="Ministry" subtitle="What did you do today?" onClose={() => setMinistry(null)}>
      {() => <div className={styles.choices}>
        <button type="button" className={sheetStyles.disclosure} disabled={!contacts} onClick={() => setMinistry("evangelism")}><span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>Evangelism</span><span className={sheetStyles.hint}>A name and a phone number</span></span><ChevronRightIcon className="size-4" aria-hidden="true" /></button>
        <button type="button" className={sheetStyles.disclosure} disabled={!contacts} onClick={() => setMinistry("discipleship")}><span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>Discipleship</span><span className={sheetStyles.hint}>A name and what you did</span></span><ChevronRightIcon className="size-4" aria-hidden="true" /></button>
      </div>}
    </ReportSheet> : null}
    {ministry === "evangelism" ? <EvangelismSheet dateKey={data.day} contacts={contacts ?? []} onClose={() => setMinistry(null)} /> : null}
    {ministry === "discipleship" ? <DiscipleshipSheet dateKey={data.day} contacts={contacts ?? []} onClose={() => setMinistry(null)} /> : null}
  </>;
}
