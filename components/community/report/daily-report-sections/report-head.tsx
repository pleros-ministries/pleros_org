"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

import { seenLine, type SeenBy } from "@/lib/community/report-seen";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import { dayHref } from "../day-picker";
import { SeenLine } from "../seen-line";
import styles from "../daily-report-sections.module.css";
import { longDate, utcDate, weekday, type DayState } from "./model";

const SHARE: Record<DayState, number> = { complete: 1, partial: .5, missing: 0 };

/** "My reports" with History, then the day on show, how much of it is reported and who has seen it. */
export function ReportHead({ selected, today, reported, total, seenBy = [] }: { selected: string; today: string; reported: number; total: number; seenBy?: SeenBy[] }) {
  return <>
    <header className={styles.rowsHead}>
      <h1>My reports</h1>
      <Link href="/dashboard/community/report/history" className={styles.quiet}>History</Link>
    </header>
    <p className={styles.lead}>{selected === today ? "Today, " : ""}{longDate(utcDate(selected)).replace(",", "")} · {reported} of {total} reported</p>
    {seenBy.length ? <SeenLine className={styles.seenBy}>{seenLine(seenBy)}</SeenLine> : null}
  </>;
}

/** One day's ring: how much of it was reported, today solid. */
function DayRing({ dateKey, state, today, selected }: { dateKey: string; state: DayState | undefined; today: string; selected: string }) {
  const date = utcDate(dateKey);
  return <Link href={dayHref(dateKey, today)} className={`${rows.day} ${styles.day}`} data-today={dateKey === today ? "" : undefined}
    aria-current={dateKey === selected ? "page" : undefined} style={{ "--share": state ? SHARE[state] : 0 } as CSSProperties} aria-label={`${longDate(date)}: ${state ?? "not reported"}`}>
    <span>{weekday.format(date).slice(0, 3)}</span><b><i>{date.getUTCDate()}</i></b>
  </Link>;
}

/** The last eight days as Home's week (user, 12 December 2026): each a ring of how much was reported, today solid. */
export function DayRings({ days, week, today, selected }: { days: string[]; week: Record<string, DayState>; today: string; selected: string }) {
  return <nav aria-label="Choose a day" className={`${rows.week} ${styles.days}`}>
    {days.slice().reverse().map(dateKey => <DayRing key={dateKey} dateKey={dateKey} state={week[dateKey]} today={today} selected={selected} />)}
  </nav>;
}

/**
 * The day's Submit (Pastor, 15 December 2026): the report reaches the person's oversight only when
 * they submit it, once Evangelism, Discipleship and Meetings are answered. Before then it names what's
 * left; after, it says it went and that later changes go with it.
 */
export function ReportFoot({ writable, submitted, ready, unanswered, dayName, dayWord, pending, onSubmit }: {
  writable: boolean; submitted: boolean; ready: boolean; unanswered: string[];
  /** "today’s", "Monday’s" */
  dayName: string; dayWord: string; pending: boolean; onSubmit: () => void;
}) {
  if (!writable) return null;
  if (submitted) return <>
    <SeenLine className={styles.sent} role="status"><b>Submitted to your oversight for {dayWord}</b><small>Anything you add or change goes with it</small></SeenLine>
    <p className={styles.meta}>You can report up to 7 days back.</p>
  </>;
  const left = unanswered.length > 1 ? `${unanswered.slice(0, -1).join(", ")} and ${unanswered.at(-1)}` : unanswered[0];
  return <>
    <section className={styles.submitBar} aria-label="Submit your report">
      <p>{ready ? "Your oversight sees this report once you submit it." : `Answer ${left}, then submit.`}</p>
      <button type="button" className={styles.submitButton} disabled={!ready || pending} onClick={onSubmit}>Submit {dayName} report</button>
    </section>
    <p className={styles.meta}>You can report up to 7 days back.</p>
  </>;
}

/** A view-only day says so; a failed action or save says what went wrong. */
export function ReportNotices({ writable, error, saveError }: { writable: boolean; error: string | null; saveError: string | null }) {
  return <>
    {!writable ? <p className={styles.meta}>This day is view only. Reports can be changed for today and the previous seven days.</p> : null}
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    {saveError ? <p role="alert" className={styles.error}>{saveError}</p> : null}
  </>;
}
