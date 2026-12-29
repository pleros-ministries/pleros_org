"use client";

import { BellIcon, CheckIcon, ChevronRightIcon, ClipboardListIcon, StampIcon } from "lucide-react";
import { useState } from "react";

import { ReportSheet, Segmented } from "@/components/community/report/report-sheet";
import o from "@/components/dashboard/church/oversight-reports/oversight-reports.module.css";
import { Status, initials } from "@/components/dashboard/church/oversight-reports/parts";
import { Control } from "@/components/dashboard/v3/row-control";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import m from "./mockup.module.css";

// Sample people only.
const LEADER = "Tunde Bakare";
const PEOPLE = [
  { name: "Kemi Okafor", at: "2026-12-28T18:12:00Z", seen: "7:20 am" },
  { name: "Grace Eze", at: "2026-12-28T18:47:00Z", seen: null },
  { name: "Ade Bello", at: "2026-12-28T19:15:00Z", seen: null },
  { name: "Funmi Lawal", at: "2026-12-28T20:05:00Z", seen: null },
];
const FACTS = [["Prayer Watch", "Morning, evening"], ["Bible reading", "3 chapters, now at 1 Kings 8"], ["Podcast", "1 episode"], ["Evangelism", "No · Not my outreach day"], ["Discipleship", "4 people followed up"], ["Meetings", "Prayer meeting"]];

export function ReportSeenMockup() {
  const [view, setView] = useState<"leader" | "member">("leader");
  const [seen, setSeen] = useState<Record<string, string>>(() => Object.fromEntries(PEOPLE.flatMap(person => person.seen ? [[person.name, person.seen]] : [])));
  const [open, setOpen] = useState<string | null>(null);
  const person = PEOPLE.find(row => row.name === open);
  const next = PEOPLE.find(row => row.name !== open && !seen[row.name]);
  const left = PEOPLE.filter(row => !seen[row.name]).length;
  return <div className={m.page}>
    <p className={m.note}>Preview · sample data · nothing saved</p>
    <Segmented label="Whose view" options={[{ key: "leader", label: "The leader" }, { key: "member", label: "The member" }]} value={view} onChange={setView} />
    {view === "leader" ? <>
      <header><h1 className={m.title}>Campus fellowship</h1><p className={m.sub}>Yesterday · {left ? `${left} ${left === 1 ? "report" : "reports"} you haven’t seen` : "You’ve seen every report"}</p></header>
      <ul className={o.panel}>{PEOPLE.map(row => <li key={row.name}><button type="button" className={o.row} onClick={() => setOpen(row.name)}>
        <span className={o.avatar} aria-hidden="true">{initials(row.name)}</span>
        <span className={o.words}><b>{row.name}</b><Status person={{ userId: row.name, name: row.name, reported: true, at: row.at, missed: 0, groupName: null }} /></span>
        {seen[row.name] ? <span className={m.seen}><CheckIcon aria-hidden="true" />Seen</span> : <span className={m.fresh}>New</span>}
        <ChevronRightIcon className={o.go} aria-hidden="true" />
      </button></li>)}</ul>
      {person ? <ReportSheet key={person.name} title={person.name} onClose={() => setOpen(null)} footer={close => seen[person.name]
        ? <button type="button" className={m.next} onClick={() => next ? setOpen(next.name) : close()}>{next ? <>Next: {next.name}<ChevronRightIcon aria-hidden="true" /></> : "Done"}</button>
        : <button type="button" className={m.mark} onClick={() => setSeen(now => ({ ...now, [person.name]: "just now" }))}><StampIcon aria-hidden="true" />Mark as seen</button>}>{() => <>
        <div className={m.top}><p className={o.sheetLine} data-done="">Reported yesterday</p>
          {seen[person.name] ? <span className={m.stamp} role="status"><b>Seen</b><small>{seen[person.name]}</small></span> : null}</div>
        <ul className={o.facts}>{FACTS.map(([label, detail]) => <li key={label}><b>{label}</b><span>{detail}</span></li>)}</ul>
      </>}</ReportSheet> : null}
    </> : <>
      <header><h1 className={m.title}>My reports</h1><p className={m.sub}>Yesterday, Monday 28 December · 6 of 6 reported</p></header>
      <section className={m.receipt}>
        <span className={m.stamp}><b>Seen</b><small>7:20 am</small></span>
        <span><b>{LEADER} has seen this report</b><small>Submitted yesterday at 7:12 pm</small></span>
      </section>
      <h2 className={m.section}>On Community Home</h2>
      <ul className={rows.list} style={{ marginTop: 0 }}><li className={rows.row} data-done=""><div className={rows.main}>
        <span className={rows.tile} style={{ color: "#2f5be0" }}><ClipboardListIcon aria-hidden="true" /></span>
        <span className={rows.words}><b>Your reports</b><span>Yesterday’s was seen by {LEADER}</span></span><Control kind="done" label="Your reports" />
      </div></li></ul>
      <h2 className={m.section}>In the bell</h2>
      <ul className={o.panel}><li><div className={o.row} style={{ cursor: "default" }}><span className={o.avatar}><BellIcon className="size-4" aria-hidden="true" /></span>
        <span className={o.words}><b>{LEADER} saw your report</b><small>Monday 28 December · 7:20 am</small></span></div></li></ul>
    </>}
  </div>;
}
