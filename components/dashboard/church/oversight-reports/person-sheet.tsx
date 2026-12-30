"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRightIcon } from "lucide-react";

import { getOversightPersonDayAction } from "@/app/(site)/dashboard/community/_actions/oversight-actions";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { SeenLine } from "@/components/community/report/seen-line";
import { reportTime } from "@/lib/community/oversight-reports";
import type { OversightPersonDay } from "@/lib/db/queries/oversight-reports";

import { dayWords } from "./parts";
import styles from "./oversight-reports.module.css";

const letter = new Intl.DateTimeFormat("en-GB", { weekday: "narrow", timeZone: "UTC" });

/**
 * A person's day over the list (Luma's guest sheet): every part in a line, what's left, their last seven
 * days. A submitted report is marked as seen at its foot, then leads on to the next one (Pastor, 29 December 2026).
 */
export function PersonSheet({ person, day, today, marked, error, next, onSeen, onNext, onClose }: {
  person: { userId: string; name: string }; day: string; today: string;
  /** Just marked in this list; otherwise the loaded day says. */
  marked?: boolean; error?: string | null;
  /** The next report not yet seen. */
  next?: { name: string } | null;
  onSeen: () => void; onNext: () => void; onClose: () => void;
}) {
  const [state, setState] = useState<{ for: string; data?: OversightPersonDay; error?: string } | null>(null);
  const key = `${person.userId}|${day}`;
  useEffect(() => {
    let live = true;
    getOversightPersonDayAction(person.userId, day).then(result => {
      if (live) setState(result.ok ? { for: key, data: result.day } : { for: key, error: result.error });
    }, () => { if (live) setState({ for: key, error: "Couldn’t load their report. Check your connection and try again." }); });
    return () => { live = false; };
  }, [person.userId, day, key]);
  const loaded = state?.for === key ? state : null;
  const data = loaded?.data;
  const when = dayWords(day, today);
  const seen = marked || data?.seen;
  const footer = (close: () => void) => !seen ? <button type="button" className={sheetStyles.primary} onClick={onSeen}>Mark as seen</button>
    : <button type="button" className={styles.next} onClick={next ? onNext : close}>{next ? <>Next: {next.name}<ChevronRightIcon aria-hidden="true" /></> : "Done"}</button>;
  return <ReportSheet title={person.name} onClose={onClose} footer={data?.at ? footer : undefined}>{() => <>
    {loaded?.error ? <p role="alert" className={styles.error}>{loaded.error}</p>
      : !data ? <p className={styles.sheetLine} aria-busy="true">Loading their report…</p>
      : <>
        <p className={styles.sheetLine} data-done={data.reported ? "" : undefined}>
          {data.reported ? `Reported ${when === "Today" || when === "Yesterday" ? when.toLowerCase() : `on ${when}`}${data.at ? ` at ${reportTime(data.at)}` : ""}` : `Not reported ${when === "Today" || when === "Yesterday" ? when.toLowerCase() : `on ${when}`}`}
        </p>
        {seen ? <SeenLine>Seen by you</SeenLine> : null}
        {error ? <p role="alert" className={styles.error}>{error}</p> : null}
        <ul className={styles.facts}>
          {data.parts.map(part => <li key={part.label} data-left={part.left ? "" : undefined}><b>{part.label}</b><span>{part.detail}</span></li>)}
        </ul>
        <div className={styles.weekRow}><span>Last 7 days</span><span className={styles.week} role="img" aria-label={`Reported ${data.week.filter(item => item.done).length} of the last 7 days`}>
          {data.week.map(item => <i key={item.key} data-done={item.done ? "" : undefined} data-day={item.key === day ? "" : undefined}>{letter.format(new Date(`${item.key}T00:00:00Z`))}</i>)}
        </span></div>
        <Link href={`/dashboard/church/${encodeURIComponent(person.userId)}?day=${day}`} className={styles.more}>See their full report</Link>
      </>}
  </>}</ReportSheet>;
}
