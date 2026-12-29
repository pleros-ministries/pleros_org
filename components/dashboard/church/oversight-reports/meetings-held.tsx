"use client";

import { ChevronRightIcon, HandHeartIcon, PresentationIcon } from "lucide-react";
import { useState } from "react";

import groupStyles from "@/components/community/discipleship/discipleship-group.module.css";
import { ReportSheet } from "@/components/community/report/report-sheet";
import type { HeldMeeting, MeetingsDay } from "@/lib/community/oversight-meetings";

import { dayWords, initials } from "./parts";
import styles from "./oversight-reports.module.css";

const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1);

/**
 * The day's meetings across your groups (Pastor, 29 December 2026), from the reports of those who led
 * them. Reports never say which meeting someone attended, so attendance is a list of its own.
 */
export function MeetingsHeld({ meetings, day, today }: { meetings: MeetingsDay; day: string; today: string }) {
  const [open, setOpen] = useState<HeldMeeting | "attended" | null>(null);
  const { held, attended } = meetings, when = dayWords(day, today);
  const people = new Set(attended.map(row => row.name)).size;
  const close = () => setOpen(null);
  return <>
    <div className={groupStyles.sectionTitle}><h2>Meetings held</h2><span className={styles.when}>{when}</span></div>
    {held.length || attended.length ? <ul className={styles.panel}>
      {held.map(meeting => <li key={meeting.id}><button type="button" className={styles.row} onClick={() => setOpen(meeting)}>
        <span className={styles.meetingTile} aria-hidden="true">{meeting.prayer ? <HandHeartIcon /> : <PresentationIcon />}</span>
        <span className={styles.words}><b>{meeting.kind}</b><small>Led by {meeting.leader}</small>{meeting.time ? <small>{meeting.time}</small> : null}</span>
        <span className={styles.count}><b>{meeting.workers + meeting.members}</b><small>present</small></span>
        <ChevronRightIcon className={styles.go} aria-hidden="true" />
      </button></li>)}
      {attended.length ? <li><button type="button" className={styles.row} onClick={() => setOpen("attended")}>
        <span className={styles.words}><b>Who attended a meeting</b><small>{people} {people === 1 ? "person" : "people"} in your groups</small></span>
        <ChevronRightIcon className={styles.go} aria-hidden="true" />
      </button></li> : null}
    </ul> : <p className={`${styles.panel} px-4 py-3.5 text-[13px] leading-5 text-(--color-text-muted)`}>No meetings reported for this day yet.</p>}
    {open === "attended" ? <ReportSheet title="Who attended a meeting" subtitle={when} onClose={close}>{() => <ul className={styles.attended}>
      {attended.map(row => <li key={row.id}><span className={styles.avatar} aria-hidden="true">{initials(row.name)}</span><span className={styles.words}><b>{row.name}</b><small>{row.line}</small></span></li>)}
    </ul>}</ReportSheet>
      : open ? <ReportSheet title={open.kind} subtitle={when} onClose={close}>{() => <ul className={styles.facts}>
        {([["Led by", capital(open.leader)], ["Group", open.group], ["Time", open.time && open.length ? `${open.time} · ${open.length}` : null], ["Venue", open.venue], ["Taught", open.taught],
          ["Workers", String(open.workers)], ["Members", String(open.members)], ["Present in all", String(open.workers + open.members)]] as const)
          .map(([label, detail]) => detail ? <li key={label}><b>{label}</b><span>{detail}</span></li> : null)}
      </ul>}</ReportSheet> : null}
  </>;
}
