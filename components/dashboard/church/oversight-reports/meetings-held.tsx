"use client";

import { ChevronRightIcon, HandHeartIcon, PresentationIcon } from "lucide-react";
import { useState } from "react";

import groupStyles from "@/components/community/discipleship/discipleship-group.module.css";
import { ReportSheet } from "@/components/community/report/report-sheet";
import { groupMeetings, type HeldMeeting } from "@/lib/community/oversight-meetings";

import { initials, shortDayWords } from "./parts";
import styles from "./oversight-reports.module.css";

const count = (n: number) => `${n} ${n === 1 ? "meeting" : "meetings"}`;
const present = (meeting: HeldMeeting) => meeting.workers + meeting.members;
const TABS = [["type", "Meeting type"], ["leader", "Leader"]] as const;

/** One meeting's details, the numbers present first. */
function MeetingSheet({ meeting, when, onClose }: { meeting: HeldMeeting; when: string; onClose: () => void }) {
  const facts = [["Present", String(present(meeting))], ["Workers", String(meeting.workers)], ["Members", String(meeting.members)],
    ["Time", meeting.time && meeting.length ? `${meeting.time} · ${meeting.length}` : null], ["Venue", meeting.venue], ["Taught", meeting.taught], ["Group", meeting.group]] as const;
  return <ReportSheet title={meeting.kind} subtitle={`Led by ${meeting.leader === "You" ? "you" : meeting.leader} · ${when}`} onClose={onClose}>{() => <ul className={styles.facts}>
    {facts.map(([label, detail]) => detail ? <li key={label}><b>{label}</b><span>{detail}</span></li> : null)}
  </ul>}</ReportSheet>;
}

/**
 * Meetings held (Pastor, 29 December 2026; user, 30 December): the day on show or the last seven days,
 * then the same meetings by type or by leader, both at one level. Who attended isn't listed: reports
 * never say which meeting someone attended.
 */
export function MeetingsHeld({ meetings, day, today, week }: { meetings: HeldMeeting[]; day: string; today: string; week: string[] }) {
  const [wholeWeek, setWholeWeek] = useState(false);
  const [by, setBy] = useState<"type" | "leader">("type");
  const [open, setOpen] = useState<HeldMeeting | null>(null);
  const shown = meetings.filter(meeting => wholeWeek ? week.includes(meeting.day) : meeting.day === day);
  return <>
    <div className={groupStyles.sectionTitle}><h2>Meetings held</h2>{shown.length ? <span className={styles.when}>{count(shown.length)}</span> : null}</div>
    <div className={styles.range} role="group" aria-label="Which days">
      {([[false, shortDayWords(day, today)], [true, "Last 7 days"]] as const).map(([value, label]) => <button key={String(value)} type="button" aria-pressed={wholeWeek === value} onClick={() => setWholeWeek(value)}>{label}</button>)}
    </div>
    {shown.length ? <>
      <div className={styles.lineTabs} role="tablist" aria-label="Group meetings by">
        {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={by === key} onClick={() => setBy(key)}>{label}</button>)}
      </div>
      {groupMeetings(shown, by).map(group => <section key={`${by}-${group.key}`} className={styles.panel} aria-label={group.name}>
        <header className={styles.meetingHead}>
          {by === "leader" ? <span className={styles.avatar} aria-hidden="true">{initials(group.name)}</span>
            : <span className={styles.meetingTile} aria-hidden="true">{group.meetings[0]!.prayer ? <HandHeartIcon /> : <PresentationIcon />}</span>}
          <span className={styles.words}><b>{group.name}</b><small>{count(group.meetings.length)}</small></span>
        </header>
        {group.meetings.map(meeting => <button key={meeting.id} type="button" className={`${styles.row} ${styles.meetingRow}`} onClick={() => setOpen(meeting)}>
          <span className={styles.words}><b>{by === "type" ? meeting.leader : meeting.kind}</b><small>{[wholeWeek ? shortDayWords(meeting.day, today) : null, meeting.time].filter(Boolean).join(" · ")}</small></span>
          <span className={styles.count}><b>{present(meeting)}</b><small>present</small></span>
          <ChevronRightIcon className={styles.go} aria-hidden="true" />
        </button>)}
      </section>)}
    </> : <p className={`${styles.panel} px-4 py-3.5 text-[13px] leading-5 text-(--color-text-muted)`}>{wholeWeek ? "No meetings reported in the last 7 days." : "No meetings reported for this day yet."}</p>}
    {open ? <MeetingSheet meeting={open} when={shortDayWords(open.day, today)} onClose={() => setOpen(null)} /> : null}
  </>;
}
