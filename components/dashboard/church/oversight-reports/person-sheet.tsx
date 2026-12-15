"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { getOversightPersonDayAction } from "@/app/(site)/dashboard/community/_actions/oversight-actions";
import { ReportSheet } from "@/components/community/report/report-sheet";
import { reportTime } from "@/lib/community/oversight-reports";
import type { OversightPersonDay } from "@/lib/db/queries/oversight-reports";

import { dayWords } from "./parts";
import styles from "./oversight-reports.module.css";

const letter = new Intl.DateTimeFormat("en-GB", { weekday: "narrow", timeZone: "UTC" });

/** A person's day over the list (Luma's guest sheet): every part in a line, what's left, their last seven days. */
export function PersonSheet({ person, day, today, onClose }: { person: { userId: string; name: string }; day: string; today: string; onClose: () => void }) {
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
  return <ReportSheet title={person.name} onClose={onClose}>{() => <>
    {loaded?.error ? <p role="alert" className={styles.error}>{loaded.error}</p>
      : !data ? <p className={styles.sheetLine} aria-busy="true">Loading their report…</p>
      : <>
        <p className={styles.sheetLine} data-done={data.reported ? "" : undefined}>
          {data.reported ? `Reported ${when === "Today" || when === "Yesterday" ? when.toLowerCase() : `on ${when}`}${data.at ? ` at ${reportTime(data.at)}` : ""}` : `Not reported ${when === "Today" || when === "Yesterday" ? when.toLowerCase() : `on ${when}`}`}
        </p>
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
