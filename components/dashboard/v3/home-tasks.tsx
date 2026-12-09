"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { listOwnVenuesAction, saveMeetingAction, saveNoReasonAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import { listSavedReportContactsAction } from "@/app/(site)/dashboard/community/_actions/reporting-v3-actions";
import { MeetingSheet, ReasonSheet, type MeetingDraft } from "@/components/community/report/answer-sheets";
import { DiscipleshipSheet, EvangelismSheet, type MinistryReport } from "@/components/community/report/ministry-sheets";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { useDayReportSheet, type DayReportState } from "@/components/dashboard/month/day-report-sheet";
import type { DashboardHomeData } from "@/lib/dashboard/home";
import { homeTasks, orderTasks, tasksLead, tasksTitle, type HomeTask, type HomeTaskKey } from "@/lib/dashboard/home-tasks";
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

/** A report saved from a sheet, shown before the server confirms it. */
type Shown = { state: "saving" | "saved"; detail: string } | { state: "cleared" };
const DONE_DETAIL: Partial<Record<HomeTaskKey, string>> = { bible: "Read", meetings: "Reported", ministry: "Reported", prayer: "Reported" };

/**
 * Today's tasks on You Home (Pastor, 6 December 2026): numbered, what's left
 * first, finished ones settling at the foot with a tick. Every report happens
 * in place, in the same sheets as My reports, so doing it here is the report.
 * Sheets open at once and a save shows straight away (user, 9 December 2026):
 * the task ticks, the save runs behind it, and a failure rolls back with a message.
 */
export function HomeTasks({ data, name }: { data: DashboardHomeData; name?: string }) {
  const router = useRouter();
  const month = data.sogp?.month ?? null;
  const [shown, setShown] = useState<Partial<Record<HomeTaskKey, Shown>>>({});
  const [error, setError] = useState<string | null>(null);
  // Fresh data from the server takes over from what was shown; saves still running stay.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setShown(current => Object.fromEntries(Object.entries(current).filter(([, value]) => value?.state === "saving")));
  }

  const report = (key: HomeTaskKey, state: "saving" | "saved" | "cleared" | "failed", message?: string) => {
    if (state === "failed") {
      setShown(current => { const next = { ...current }; delete next[key]; return next; });
      setError(message ?? "Couldn’t save that. Check your connection and try again.");
      return;
    }
    if (state === "saving") setError(null);
    setShown(current => ({ ...current, [key]: state === "cleared" ? { state } : { state, detail: DONE_DETAIL[key] ?? "Reported" } }));
  };
  const onDayReport = (update: DayReportState) => report(update.kind, update.state, update.state === "failed" ? update.error : undefined);
  const onMinistry: MinistryReport = update => report("ministry", update.state, update.state === "failed" ? update.error : undefined);

  const tasks = homeTasks({ day: data.day, card: data.card, today: data.sogp?.today, month, reports: data.tasks?.reports, assignment: data.tasks?.assignment, minutesNow: data.tasks?.minutesNow ?? 0 })
    .map(task => {
      const local = shown[task.key];
      if (!local) return task;
      if (local.state === "cleared") return task.done ? { ...task, done: false } : task;
      return { ...task, done: true, detail: local.detail };
    });
  const order = orderTasks(tasks);
  const reporting = useDayReportSheet(month?.devotion, onDayReport);
  const [open, setOpen] = useState<null | "ministry" | "evangelism" | "discipleship" | "meetings" | "meeting" | "noMeeting">(null);
  const [contacts, setContacts] = useState<MinistryContact[]>([]);
  const [venues, setVenues] = useState<string[]>([]);

  // Saved people and places load while Home is idle, so the sheets never wait for them.
  useEffect(() => {
    if (!data.tasks?.reports) return;
    let live = true;
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 400));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => {
      void listSavedReportContactsAction().then(result => { if (live && result.ok) setContacts(result.value); }).catch(() => undefined);
      void listOwnVenuesAction().then(list => { if (live) setVenues(list); }).catch(() => undefined);
    });
    return () => { live = false; cancel(handle); };
  }, [data.tasks?.reports]);

  // Meetings and a "no meeting" reason save the same way: shown at once, confirmed behind.
  const saveMeetings = (action: () => Promise<{ ok: boolean; error?: string }>) => {
    report("meetings", "saving");
    void action().catch(() => ({ ok: false, error: undefined })).then(result => {
      if (result.ok) { report("meetings", "saved"); router.refresh(); }
      else report("meetings", "failed", result.error ?? "Couldn’t save your meeting. Check your connection and try again.");
    });
  };

  const act = (task: HomeTask) => {
    if (task.action.kind !== "sheet") return;
    setError(null);
    if (task.action.sheet === "ministry") setOpen("ministry");
    else if (task.action.sheet === "meetings") setOpen(task.done ? "meeting" : "meetings");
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

  const choice = (title: string, hint: string, onClick: () => void) => <button type="button" className={sheetStyles.disclosure} onClick={onClick}>
    <span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>{title}</span><span className={sheetStyles.hint}>{hint}</span></span><ChevronRightIcon className="size-4" aria-hidden="true" />
  </button>;
  const close = () => setOpen(null);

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
    </section>
    {reporting.sheet}
    {open === "ministry" ? <ReportSheet title="Ministry" subtitle="What did you do today?" onClose={close}>
      {() => <div className={styles.choices}>
        {choice("Evangelism", "A name and a phone number", () => setOpen("evangelism"))}
        {choice("Discipleship", "A name and what you did", () => setOpen("discipleship"))}
      </div>}
    </ReportSheet> : null}
    {open === "evangelism" ? <EvangelismSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry} /> : null}
    {open === "discipleship" ? <DiscipleshipSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry} /> : null}
    {open === "meetings" ? <ReportSheet title="Meetings" subtitle="Did you attend a meeting today?" onClose={close}>
      {() => <div className={styles.choices}>
        {choice("Add a meeting", "A service, teaching or prayer meeting", () => setOpen("meeting"))}
        {choice("No meeting today", "A short reason", () => setOpen("noMeeting"))}
      </div>}
    </ReportSheet> : null}
    {open === "meeting" ? <MeetingSheet venues={venues} ministry={null} onClose={close}
      onSave={(draft: MeetingDraft) => saveMeetings(() => saveMeetingAction({ dateKey: data.day, meeting: draft.meeting }))} /> : null}
    {open === "noMeeting" ? <ReasonSheet part="meetings" onClose={close} onYes={() => setOpen("meeting")}
      onSave={reason => saveMeetings(() => saveNoReasonAction({ dateKey: data.day, part: "meetings", reason }))} /> : null}
  </>;
}
