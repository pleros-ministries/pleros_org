"use client";

import { ChevronRightIcon, HandHeartIcon, PresentationIcon } from "lucide-react";
import { useState } from "react";

import { ReportSheet } from "@/components/community/report/report-sheet";
import o from "@/components/dashboard/church/oversight-reports/oversight-reports.module.css";
import { ReportDays, initials } from "@/components/dashboard/church/oversight-reports/parts";
import { RateChip } from "@/components/dashboard/church/group-oversight/rate-chip";
import m from "./mockup.module.css";

// Sample people and meetings only.
type Meeting = { id: string; kind: "Prayer meeting" | "Teaching meeting"; leader: string; group: string; time: string; length: string; venue: string; taught?: string; workers: number; members: number };
const MEETINGS: Meeting[] = [
  { id: "a", kind: "Prayer meeting", leader: "Funmi Lawal", group: "Campus fellowship", time: "6:00 to 7:30 am", length: "1 hr 30 min", venue: "Unilag chapel hall", workers: 4, members: 14 },
  { id: "b", kind: "Teaching meeting", leader: "Ade Bello", group: "Yaba leaders", time: "2:00 to 4:00 pm", length: "2 hr", venue: "Yaba centre", taught: "The new creation", workers: 6, members: 25 },
  { id: "c", kind: "Prayer meeting", leader: "Ifeoma Nwosu", group: "Thursday Bible study", time: "8:00 to 8:45 pm", length: "45 min", venue: "Online", workers: 2, members: 7 },
];
const ATTENDED = [["Grace Eze", "Prayer meeting"], ["Kemi Okafor", "Prayer meeting"], ["Joy Ekpo", "Teaching meeting · brought 2 people"], ["Peter Okon", "Teaching meeting"]] as const;
const GROUPS = [["Campus fellowship", 5, 7], ["Thursday Bible study", 3, 3], ["Yaba leaders", 2, 2]] as const;
const DAYS = [.9, .8, .85, .6, .7, .9, .83].map((share, index) => ({ key: `2026-12-${22 + index}`, share }));

export function MeetingsDayMockup() {
  const [open, setOpen] = useState<Meeting | "attended" | null>(null);
  return <div className={m.page}>
    <p className={m.note}>Preview · sample data · nothing saved</p>
    <header><h1 className={m.title}>Oversight</h1><p className={m.sub}>3 groups you lead · 12 people in all</p></header>
    <div className={m.tabs} aria-hidden="true"><span data-on="">Reports</span><span>Structure</span><span>Updates</span></div>
    <ReportDays days={DAYS} day="2026-12-28" today="2026-12-29" path="/preview/dashboard-v3/meetings-day" />
    <h2 className={m.section}>Groups you lead</h2>
    <ul className={o.panel}>{GROUPS.map(([name, done, total]) => <li key={name}><div className={o.row} style={{ cursor: "default" }}><span className={o.words}><b>{name}</b><span><RateChip done={done} total={total} /></span></span><ChevronRightIcon className={o.go} aria-hidden="true" /></div></li>)}</ul>
    <h2 className={m.section}>Meetings held<small>Yesterday</small></h2>
    <ul className={o.panel}>
      {MEETINGS.map(meeting => <li key={meeting.id}><button type="button" className={o.row} onClick={() => setOpen(meeting)}>
        <span className={m.tile} aria-hidden="true">{meeting.kind === "Prayer meeting" ? <HandHeartIcon /> : <PresentationIcon />}</span>
        <span className={o.words}><b>{meeting.kind}</b><small>Led by {meeting.leader}</small><small>{meeting.time}</small></span>
        <span className={m.count}><b>{meeting.workers + meeting.members}</b><small>present</small></span>
        <ChevronRightIcon className={o.go} aria-hidden="true" />
      </button></li>)}
      <li><button type="button" className={o.row} onClick={() => setOpen("attended")}><span className={o.words}><b>Who attended a meeting</b><small>{ATTENDED.length} people in your groups</small></span><ChevronRightIcon className={o.go} aria-hidden="true" /></button></li>
    </ul>
    {open === "attended" ? <ReportSheet title="Who attended a meeting" subtitle="Yesterday, Monday 28 December" onClose={() => setOpen(null)}>{() => <ul className={m.people}>{ATTENDED.map(([name, line]) => <li key={name}><span className={o.avatar} aria-hidden="true">{initials(name)}</span><span className={o.words}><b>{name}</b><small>{line}</small></span></li>)}</ul>}</ReportSheet>
      : open ? <ReportSheet title={open.kind} subtitle="Yesterday, Monday 28 December" onClose={() => setOpen(null)}>{() => <>
        <div className={m.leader}><span className={o.avatar} aria-hidden="true">{initials(open.leader)}</span><span className={o.words}><b>{open.leader}</b><small>Led it · {open.group}</small></span></div>
        <ul className={o.facts}>{([["Time", `${open.time} · ${open.length}`], ["Venue", open.venue], ...(open.taught ? [["Taught", open.taught]] : []), ["Workers", String(open.workers)], ["Members", String(open.members)], ["Present in all", String(open.workers + open.members)]] as string[][]).map(([label, detail]) => <li key={label}><b>{label}</b><span>{detail}</span></li>)}</ul>
      </>}</ReportSheet> : null}
  </div>;
}
