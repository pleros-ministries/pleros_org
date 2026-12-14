"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { CheckIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import { dayHref } from "../day-picker";
import styles from "../daily-report-sections.module.css";
import { longDate, utcDate, weekday, type DayState } from "./model";

const SHARE: Record<DayState, number> = { complete: 1, partial: .5, missing: 0 };

/** "My reports" with History, then the day on show and how much of it is reported. */
export function ReportHead({ selected, today, reported, total }: { selected: string; today: string; reported: number; total: number }) {
  return <>
    <header className={styles.rowsHead}>
      <h1>My reports</h1>
      <Link href="/dashboard/community/report/history" className={styles.quiet}>History</Link>
    </header>
    <p className={styles.lead}>{selected === today ? "Today, " : ""}{longDate(utcDate(selected)).replace(",", "")} · {reported} of {total} reported</p>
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

/** What the page says under the rows, and that the day was sent once every part is in. */
export function ReportFoot({ writable, sent, dayWord }: { writable: boolean; sent: boolean; dayWord: string }) {
  return <>
    {writable ? <p className={styles.meta}>You can report up to 7 days back.</p> : null}
    {sent ? <p className={styles.sent}><CheckIcon className="size-4" strokeWidth={2.5} aria-hidden="true" />Sent to your oversight for {dayWord}. Anything you add or change goes with it.</p> : null}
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
