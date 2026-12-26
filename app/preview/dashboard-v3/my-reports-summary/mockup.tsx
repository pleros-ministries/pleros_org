"use client";

import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";

import m from "./mockup.module.css";

// Sample data only: nothing here is a real person's report. "Today" is Friday 18 December 2026.
export type View = "day" | "week" | "month";

/** One day as a leader sees it: each part in a line, what's left called out. */
const TODAY_PARTS: { label: string; detail: string; left?: boolean }[] = [
  { label: "Prayer Watch", detail: "Morning and evening" },
  { label: "Bible reading", detail: "Romans 5–6" },
  { label: "Hearing the word", detail: "Biblical Origin and Ontology" },
  { label: "Online ministry", detail: "Shared on WhatsApp" },
  { label: "Evangelism", detail: "Not answered yet", left: true },
  { label: "Discipleship", detail: "2 people followed up" },
  { label: "Meetings", detail: "Not answered yet", left: true },
];

const THURSDAY_PARTS: [string, string][] = [["Prayer Watch", "All three watches"], ["Bible reading", "Romans 3–4"], ["Hearing the word", "The Word of Truth"], ["Online ministry", "Shared on WhatsApp and TikTok"],
  ["Evangelism", "2 people reached"], ["Discipleship", "1 person followed up"], ["Meetings", "Bible study"]];

/** This week, Monday first: how much of each day was reported, and whether it was submitted. */
type Day = { weekday: string; date: number; share: number; submitted?: string; later?: boolean; today?: boolean };
const WEEKS: { label: string; days: Day[]; totals: [string, string][]; line: string }[] = [
  {
    label: "7 to 13 December",
    line: "6 of 7 days submitted",
    days: [
      { weekday: "Mon", date: 7, share: 1, submitted: "9:02 pm" }, { weekday: "Tue", date: 8, share: 1, submitted: "8:40 pm" },
      { weekday: "Wed", date: 9, share: .6 }, { weekday: "Thu", date: 10, share: 1, submitted: "9:15 pm" },
      { weekday: "Fri", date: 11, share: 1, submitted: "8:55 pm" }, { weekday: "Sat", date: 12, share: 1, submitted: "10:05 pm" },
      { weekday: "Sun", date: 13, share: 1, submitted: "7:30 pm" },
    ],
    totals: [["Prayer Watch", "17 of 21 watches"], ["Bible reading", "7 days · 16 chapters"], ["Hearing the word", "6 of 7 days"], ["Online ministry", "4 days"],
      ["Evangelism", "9 people reached · 2 saved"], ["Discipleship", "6 people followed up"], ["Meetings", "3 attended"]],
  },
  {
    label: "14 to 20 December",
    line: "4 of 5 days submitted so far",
    days: [
      { weekday: "Mon", date: 14, share: 1, submitted: "8:42 pm" }, { weekday: "Tue", date: 15, share: 1, submitted: "9:10 pm" },
      { weekday: "Wed", date: 16, share: 1, submitted: "8:58 pm" }, { weekday: "Thu", date: 17, share: 1, submitted: "9:05 pm" },
      { weekday: "Fri", date: 18, share: .7, today: true }, { weekday: "Sat", date: 19, share: 0, later: true }, { weekday: "Sun", date: 20, share: 0, later: true },
    ],
    totals: [["Prayer Watch", "11 of 15 watches"], ["Bible reading", "5 of 5 days · 12 chapters"], ["Hearing the word", "4 of 5 days"], ["Online ministry", "3 days"],
      ["Evangelism", "6 people reached · 1 saved"], ["Discipleship", "4 people followed up"], ["Meetings", "2 attended"]],
  },
];

/** December so far, Monday first: 30 November is the month's lead-in. Shares are how much of each day was reported. */
const DECEMBER = [.9, 1, 1, .4, 1, 0, 1, 1, .6, 1, 1, 1, 1, 1, 1, 1, 1, .7];
const MONTH_WEEKS: { label: string; line: string; missed?: number }[] = [
  { label: "14 to 20 December", line: "4 of 5 days submitted so far" },
  { label: "7 to 13 December", line: "6 of 7 days submitted", missed: 1 },
  { label: "1 to 6 December", line: "3 of 6 days submitted", missed: 3 },
];
const MONTH_TOTALS: [string, string][] = [["Prayer Watch", "39 of 54 watches"], ["Bible reading", "16 of 18 days · 41 chapters"], ["Hearing the word", "14 of 18 days"], ["Online ministry", "9 days"],
  ["Evangelism", "19 people reached · 4 saved"], ["Discipleship", "13 people followed up"], ["Meetings", "7 attended"]];

export function Tabs({ view, onView }: { view: View; onView: (view: View) => void }) {
  return <div className={m.tabs} role="tablist" aria-label="See your reports by">
    {(["day", "week", "month"] as const).map(key => <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => onView(key)}>
      {key === "day" ? "Day" : key === "week" ? "Week" : "Month"}
    </button>)}
  </div>;
}

/** Steps back and forward a week or a month, never past today. */
function Stepper({ label, onBack, onNext }: { label: string; onBack?: () => void; onNext?: () => void }) {
  return <div className={m.stepper}>
    <button type="button" aria-label="Earlier" disabled={!onBack} onClick={onBack}><ChevronLeftIcon aria-hidden="true" /></button>
    <b>{label}</b>
    <button type="button" aria-label="Later" disabled={!onNext} onClick={onNext}><ChevronRightIcon aria-hidden="true" /></button>
  </div>;
}

function Totals({ rows }: { rows: [string, string][] }) {
  return <>
    <div className={m.sectionTitle}><h3>What you did</h3></div>
    <ul className={m.panel}>{rows.map(([label, detail]) => <li key={label} className={m.fact}><b>{label}</b><span>{detail}</span></li>)}</ul>
  </>;
}

function Ring({ share, children, picked, muted }: { share: number; children: ReactNode; picked?: boolean; muted?: boolean }) {
  return <b className={m.ring} data-picked={picked ? "" : undefined} data-muted={muted ? "" : undefined} style={{ "--share": share } as CSSProperties}><i>{children}</i></b>;
}

function DayView() {
  return <>
    <p className={m.sub}>Today, Friday 18 December</p>
    {/* The day's card: what a leader sees when they open you, in your own words. */}
    <section className={m.card}>
      <div className={m.cardHead}><span className={m.chip}><i />2 to answer</span><span>Not submitted yet</span></div>
      <ul className={m.facts}>{TODAY_PARTS.map(part => <li key={part.label} data-left={part.left ? "" : undefined}><b>{part.label}</b><span>{part.detail}</span></li>)}</ul>
    </section>
    <p className={m.then}>Then today’s rows and Submit, as now.</p>
  </>;
}

/** `submitted` is today handed in, so the week and month count it; `onDay` opens a day's card. */
export function WeekView({ submitted = false, start = WEEKS.length - 1, onDay }: { submitted?: boolean; start?: number; onDay?: (date: number) => void }) {
  const [index, setIndex] = useState(start);
  const now = index === WEEKS.length - 1;
  const week = now && submitted ? { ...WEEKS[index], line: "5 of 5 days submitted so far", days: WEEKS[index].days.map(day => day.today ? { ...day, share: 1, submitted: "8:47 pm" } : day) } : WEEKS[index];
  return <>
    <Stepper label={now ? "This week" : week.label} onBack={index > 0 ? () => setIndex(index - 1) : undefined} onNext={index < WEEKS.length - 1 ? () => setIndex(index + 1) : undefined} />
    <section className={m.card}>
      <p className={m.big}>{week.line}</p>
      <p className={m.cardSub}>{week.label}</p>
      <div className={m.rings}>{week.days.map(day => <span key={day.date}><small>{day.weekday}</small><Ring share={day.share} picked={day.today} muted={day.later}>{day.date}</Ring></span>)}</div>
    </section>
    <Totals rows={week.totals} />
    <div className={m.sectionTitle}><h3>Days</h3></div>
    <ul className={m.panel}>
      {week.days.filter(day => !day.later).slice().reverse().map(day => <li key={day.date}><button type="button" className={m.row} onClick={() => onDay?.(day.date)}>
        <span className={m.words}><b>{day.today ? "Today" : `${day.weekday} ${day.date} December`}</b>
          {day.submitted ? <span className={m.status} data-done=""><CheckIcon aria-hidden="true" />Submitted · {day.submitted}</span>
            : day.today ? <span className={m.line}><span className={m.chip}><i />2 to answer</span>Not submitted yet</span>
            : <span className={m.line}><span className={m.chip}><i />Not submitted</span>Ministry and Meetings unanswered</span>}
        </span>
        <ChevronRightIcon className={m.go} aria-hidden="true" />
      </button></li>)}
    </ul>
  </>;
}

/** A day opened from the week: the card a leader sees when they open you, and the way to change it. */
export function DayCard({ onBack }: { onBack: () => void }) {
  return <>
    <button type="button" className={m.back} onClick={onBack}><ChevronLeftIcon aria-hidden="true" />This week</button>
    <h3 className={m.dayTitle}>Thursday 17 December</h3>
    <section className={m.card}>
      <div className={m.cardHead}><span className={m.status} data-done=""><CheckIcon aria-hidden="true" />Submitted · 9:05 pm</span></div>
      <ul className={m.facts}>{THURSDAY_PARTS.map(([label, detail]) => <li key={label}><b>{label}</b><span>{detail}</span></li>)}</ul>
    </section>
    <button type="button" className={m.edit}>Edit this day</button>
  </>;
}

export function MonthView({ submitted = false, onWeek }: { submitted?: boolean; onWeek?: (index: number) => void }) {
  // 1 December 2026 is a Tuesday: one empty cell for Monday 30 November.
  return <>
    <Stepper label="December so far" onBack={() => undefined} />
    <section className={m.card}>
      <p className={m.big}>{submitted ? 14 : 13} of 18 days submitted</p>
      <p className={m.cardSub}>1 to 18 December</p>
      <div className={m.calendar}>
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => <small key={index}>{letter}</small>)}
        <span aria-hidden="true" />
        {DECEMBER.map((share, index) => <span key={index}><Ring share={submitted && index === 17 ? 1 : share} picked={index === 17}>{index + 1}</Ring></span>)}
        {Array.from({ length: 13 }, (_, index) => <span key={`later-${index}`}><Ring share={0} muted>{index + 19}</Ring></span>)}
      </div>
    </section>
    <Totals rows={MONTH_TOTALS} />
    <div className={m.sectionTitle}><h3>Weeks</h3></div>
    <ul className={m.panel}>
      {MONTH_WEEKS.map((week, index) => <li key={week.label}><button type="button" className={m.row} onClick={() => onWeek?.(WEEKS.length - 1 - index)}>
        <span className={m.words}><b>{week.label}</b>
          <span className={m.line}>{week.missed ? <span className={m.chip}><i />{week.missed} not submitted</span> : null}{submitted && index === 0 ? "5 of 5 days submitted so far" : week.line}</span></span>
        <ChevronRightIcon className={m.go} aria-hidden="true" />
      </button></li>)}
    </ul>
  </>;
}

export function MyReportsSummaryMockup() {
  const [view, setView] = useState<View>("week");
  return <div>
    <p className={m.flag}>Preview · sample data · nothing saved</p>
    <h1 className={m.h1}>My reports by day, week and month</h1>
    <p className={m.sub}>From the Pastor, 15 December 2026: see your own reports as a leader does</p>

    <div className={m.phone}>
      <div className={m.head}><h2>My reports</h2></div>
      <Tabs view={view} onView={setView} />
      {view === "day" ? <DayView /> : view === "week" ? <WeekView /> : <MonthView />}
    </div>

    <ul className={m.points}>
      <li><b>Day</b> opens with the card a leader sees when they open you: each part in a line, what’s left called out. Today’s rows and Submit follow, as now.</li>
      <li><b>Week</b> is the week so far, Monday first: days submitted, each day’s ring, what you did in all, then each day to open.</li>
      <li><b>Month</b> is the month so far as a calendar of rings, the same totals, then each week to open.</li>
      <li>‹ › step back a week or a month. History folds into Week and Month, so its link goes.</li>
      <li>Counts only ever say what you did. A day you didn’t submit is named, never scored.</li>
    </ul>
  </div>;
}
