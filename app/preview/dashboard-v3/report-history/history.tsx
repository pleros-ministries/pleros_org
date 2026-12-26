"use client";

import { CalendarRangeIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";

import { ReportSheet, Segmented, sheetStyles } from "@/components/community/report/report-sheet";

import h from "./history.module.css";
import { addMonths, dayLabel, dayNumber, daysBetween, daysIn, earlier, FIRST, later, monday, monthEnd, monthName, monthStart, rangeLabel, shift, toDate, TODAY, totals, weekdayName, type SampleDay } from "./sample";

/** What's open over History: a stretch of days, or one day. */
export type Period = { from: string; to: string; title: string; custom?: boolean };

function Ring({ day, date, small }: { day?: SampleDay; date: string; small?: boolean }) {
  return <b className={h.ring} data-small={small ? "" : undefined} data-today={date === TODAY ? "" : undefined} data-later={day ? undefined : ""} style={{ "--share": day?.share ?? 0 } as CSSProperties}><i>{dayNumber(date)}</i></b>;
}

function WeekRings({ from }: { from: string }) {
  return <div className={h.rings} aria-hidden="true">{Array.from({ length: 7 }, (_, index) => shift(from, index)).map(date => <span key={date}><small>{weekdayName(date).slice(0, 3)}</small><Ring date={date} day={daysIn(date, date)[0]} /></span>)}</div>;
}

const reportedLine = (from: string, to: string) => { const { reported, count } = totals(daysIn(from, to)); return `${reported} of ${count} ${count === 1 ? "day" : "days"} reported`; };

function Row({ title, line, lead, onClick }: { title: string; line: ReactNode; lead?: ReactNode; onClick: () => void }) {
  return <li><button type="button" className={h.row} onClick={onClick}>{lead}<span><b>{title}</b><span className={h.line}>{line}</span></span><ChevronRightIcon aria-hidden="true" /></button></li>;
}

/** How much of a week or month was reported: a ring that fills, or a tick when every day is in. The row's words say the same. */
function Share({ from, to }: { from: string; to: string }) {
  const { reported, count } = totals(daysIn(from, to));
  return <i className={h.share} data-full={reported === count ? "" : undefined} style={{ "--share": count ? reported / count : 0 } as CSSProperties} aria-hidden="true">{reported === count ? <CheckIcon /> : null}</i>;
}

export type View = "weeks" | "months";
const VIEWS = [{ key: "weeks", label: "Weeks" }, { key: "months", label: "Months" }] as const;
const SHOWN = 8;

/** Every week, or every month, since they started, newest first. */
function periodsOf(view: View): Period[] {
  const list: Period[] = [];
  if (view === "months") for (let start = monthStart(TODAY); monthEnd(start) >= FIRST; start = addMonths(start, -1)) list.push({ from: later(start, FIRST), to: earlier(monthEnd(start), TODAY), title: list.length ? monthName(start) : "This month" });
  else for (let start = monday(TODAY); shift(start, 6) >= FIRST; start = shift(start, -7)) {
    const from = later(start, FIRST), to = earlier(shift(start, 6), TODAY);
    list.push({ from, to, title: ["This week", "Last week"][list.length] ?? rangeLabel(from, to) });
  }
  return list;
}

export function HistoryHome({ view, onView, onOpen, onChoose }: { view: View; onView: (view: View) => void; onOpen: (period: Period) => void; onChoose: () => void }) {
  const [all, setAll] = useState(false);
  const periods = periodsOf(view);
  const shown = all ? periods : periods.slice(0, SHOWN);
  return <>
    <header className={h.head}><h1>History</h1><button type="button" className={h.choose} onClick={onChoose}><CalendarRangeIcon aria-hidden="true" />Choose dates</button></header>
    <Segmented label="Show your history by" options={VIEWS} value={view} onChange={onView} />
    <ul className={h.panel}>{shown.map(period => {
      const named = period.title.startsWith("This") || period.title.startsWith("Last");
      return <Row key={period.from} title={period.title} lead={<Share from={period.from} to={period.to} />} onClick={() => onOpen(period)}
        line={<>{named ? <>{view === "months" ? monthName(period.from) : rangeLabel(period.from, period.to)} · </> : null}{reportedLine(period.from, period.to)}</>} />;
    })}</ul>
    {shown.length < periods.length ? <button type="button" className={h.more} onClick={() => setAll(true)}>Show earlier weeks</button> : null}
  </>;
}

/** A month as rings, Monday first. */
function MonthRings({ month }: { month: string }) {
  const lead = (toDate(month).getUTCDay() + 6) % 7;
  return <div className={h.calendar} aria-hidden="true">
    {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => <small key={index}>{letter}</small>)}
    {Array.from({ length: lead }, (_, index) => <span key={`lead-${index}`} />)}
    {Array.from({ length: daysBetween(month, monthEnd(month)) }, (_, index) => shift(month, index)).map(date => <Ring key={date} small date={date} day={daysIn(date, date)[0]} />)}
  </div>;
}

/** Any stretch of days, the same page for a week, a month or chosen dates: up to a fortnight lists its days, longer its weeks. */
export function PeriodView({ period, onOpen, onDay, onChoose }: { period: Period; onOpen: (period: Period) => void; onDay: (day: string) => void; onChoose: () => void }) {
  const days = daysIn(period.from, period.to);
  const sum = totals(days);
  const wholeMonth = period.from === monthStart(period.from) && (period.to === monthEnd(period.from) || (period.to === TODAY && period.from === monthStart(TODAY)));
  const wholeWeek = period.from === monday(period.from) && days.length <= 7;
  const weeks: { from: string; to: string }[] = [];
  for (let start = monday(period.to); shift(start, 6) >= period.from; start = shift(start, -7)) weeks.push({ from: later(start, period.from), to: earlier(shift(start, 6), period.to) });
  return <>
    <header className={h.head}><div><h1>{period.title}</h1>{period.title === rangeLabel(period.from, period.to) ? null : <p>{rangeLabel(period.from, period.to)}</p>}</div>
      {period.custom ? <button type="button" className={h.choose} onClick={onChoose}><CalendarRangeIcon aria-hidden="true" />Change dates</button> : null}</header>
    <section className={h.card}>
      <p className={h.big}>{sum.reported} of {sum.count} {sum.count === 1 ? "day" : "days"} reported</p>
      {wholeMonth ? <MonthRings month={period.from} /> : wholeWeek ? <WeekRings from={period.from} /> : null}
    </section>
    <h2 className={h.section}>What you did</h2>
    <ul className={h.panel}>{sum.rows.map(([label, detail]) => <li key={label} className={h.fact}><b>{label}</b><span>{detail}</span></li>)}</ul>
    {days.length <= 14 ? <>
      <h2 className={h.section}>Days</h2>
      <ul className={h.panel}>{days.slice().reverse().map(day => <Row key={day.key} title={day.key === TODAY ? "Today" : `${weekdayName(day.key)} ${dayLabel(day.key)}`} onClick={() => onDay(day.key)}
        line={day.reported ? <span className={h.done}><CheckIcon aria-hidden="true" />Reported · {day.reported}</span> : <span className={h.missed}><i />{day.key === TODAY ? "Not reported yet" : "Not reported"}</span>} />)}</ul>
    </> : <>
      <h2 className={h.section}>Weeks</h2>
      <ul className={h.panel}>{weeks.map(week => <Row key={week.from} title={rangeLabel(week.from, week.to)} line={reportedLine(week.from, week.to)} onClick={() => onOpen({ ...week, title: rangeLabel(week.from, week.to) })} />)}</ul>
    </>}
  </>;
}

export function DayView({ day: key }: { day: string }) {
  const [day] = daysIn(key, key);
  const facts: [string, string][] = [
    ["Prayer Watch", day.prayer ? `${day.prayer} of 3 watches` : "Not recorded"], ["Bible reading", day.chapters ? `${day.chapters} chapters` : "Not recorded"],
    ["Hearing the word", day.heard ? "Listened" : "Not recorded"], ["Online ministry", day.online ? "Shared on WhatsApp" : day.reported ? "No" : "Not recorded"],
    ["Evangelism", day.reached ? `${day.reached} people reached${day.saved ? ` · ${day.saved} saved` : ""}` : day.reported ? "Not my outreach day" : "Not recorded"],
    ["Discipleship", day.followedUp ? `${day.followedUp} followed up` : day.reported ? "No" : "Not recorded"], ["Meetings", day.meetings ? "1 attended" : day.reported ? "There was no meeting" : "Not recorded"]];
  return <>
    <header className={h.head}><div><h1>{weekdayName(key)} {dayLabel(key)}</h1><p>{day.reported ? <span className={h.done}><CheckIcon aria-hidden="true" />Reported · {day.reported}</span> : <span className={h.missed}><i />Not reported</span>}</p></div></header>
    <ul className={h.panel}>{facts.map(([label, detail]) => <li key={label} className={h.fact}><b>{label}</b><span>{detail}</span></li>)}</ul>
    {key >= shift(TODAY, -7) ? <button type="button" className={h.edit}>Edit this day</button> : <p className={h.note}>This day can no longer be changed.</p>}
  </>;
}

const PRESETS: [string, string, string][] = [["Last 7 days", shift(TODAY, -6), TODAY], ["Last 30 days", shift(TODAY, -29), TODAY], ["Since you started", FIRST, TODAY]];

/** Two taps on one calendar: the first day, then the last. Tapping again starts over. */
export function DatesSheet({ initial, onClose, onPick }: { initial?: Period; onClose: () => void; onPick: (period: Period) => void }) {
  const [from, setFrom] = useState<string | null>(initial?.from ?? null);
  const [to, setTo] = useState<string | null>(initial?.to ?? null);
  const [month, setMonth] = useState(monthStart(initial?.to ?? TODAY));
  const tap = (date: string) => {
    if (!from || to) { setFrom(date); setTo(null); }
    else if (date < from) setFrom(date);
    else setTo(date);
  };
  const lead = (toDate(month).getUTCDay() + 6) % 7;
  const count = from ? daysBetween(from, to ?? from) : 0;
  return <ReportSheet title="Choose dates" onClose={onClose} footer={close => <button type="button" className={sheetStyles.primary} disabled={!from || !to} onClick={() => {
    if (from && to) { onPick({ from, to, title: rangeLabel(from, to), custom: true }); close(); }
  }}>{from && to ? `Show ${count} ${count === 1 ? "day" : "days"}` : "Show these days"}</button>}>
    {() => <div className={h.dates}>
      <div className={sheetStyles.chips}>{PRESETS.map(([label, start, end]) => <button key={label} type="button" className={sheetStyles.chip} aria-pressed={from === start && to === end} onClick={() => { setFrom(start); setTo(end); setMonth(monthStart(end)); }}>{label}</button>)}</div>
      <div className={h.ends}>
        <span data-active={!from || to ? undefined : ""}><small>From</small>{from ? dayLabel(from) : "Tap the first day"}</span>
        <span data-active={from && !to ? "" : undefined}><small>To</small>{to ? dayLabel(to) : from ? "Tap the last day" : "–"}</span>
      </div>
      <div className={h.monthHead}><b>{monthName(month)} {month.slice(0, 4)}</b>
        <button type="button" aria-label="Earlier month" disabled={month <= monthStart(FIRST)} onClick={() => setMonth(addMonths(month, -1))}><ChevronLeftIcon aria-hidden="true" /></button>
        <button type="button" aria-label="Later month" disabled={month >= monthStart(TODAY)} onClick={() => setMonth(addMonths(month, 1))}><ChevronRightIcon aria-hidden="true" /></button></div>
      <div className={h.picker}>
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => <small key={index} aria-hidden="true">{letter}</small>)}
        {Array.from({ length: lead }, (_, index) => <span key={`lead-${index}`} />)}
        {Array.from({ length: daysBetween(month, monthEnd(month)) }, (_, index) => shift(month, index)).map(date => {
          const end = date === from || date === to;
          const between = Boolean(from && to && date >= from && date <= to);
          return <button key={date} type="button" aria-label={dayLabel(date)} aria-pressed={end || between} disabled={date > TODAY || date < FIRST} onClick={() => tap(date)}
            data-end={end ? "" : undefined} data-between={between ? "" : undefined} data-first={date === from ? "" : undefined} data-last={date === to ? "" : undefined}><i>{dayNumber(date)}</i></button>;
        })}
      </div>
    </div>}
  </ReportSheet>;
}
