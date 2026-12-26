"use client";

import { CalendarRangeIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { daysInRange } from "@/lib/community/ministry-report";
import { addMonths, dayLabel, dayNumber, HISTORY_PATH, monthEndOf, monthName, monthStartOf, periodSlug, weekdayIndex } from "@/lib/community/report-history";
import { shiftDate } from "@/lib/sogp/daily-date";
import { enumerateDateKeys } from "@/lib/sogp/daily-participation";

import h from "./history.module.css";

type Range = { from: string; to: string };
type Props = { first: string; today: string; initial?: Range; base?: string };

/** Opens the dates sheet; the chosen days open as a page of their own. */
export function ChooseDates({ base = HISTORY_PATH, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return <>
    <button type="button" className={h.choose} onClick={() => setOpen(true)}><CalendarRangeIcon aria-hidden="true" />{props.initial ? "Change dates" : "Choose dates"}</button>
    {open ? <DatesSheet {...props} onClose={() => setOpen(false)} onPick={range => router.push(`${base}/${periodSlug(range)}`)} /> : null}
  </>;
}

/** Two taps on one calendar: the first day, then the last. Tapping again starts over. */
function DatesSheet({ first, today, initial, onClose, onPick }: Omit<Props, "base"> & { onClose: () => void; onPick: (range: Range) => void }) {
  const [from, setFrom] = useState<string | null>(initial?.from ?? null);
  const [to, setTo] = useState<string | null>(initial?.to ?? null);
  const [month, setMonth] = useState(monthStartOf(initial?.to ?? today));
  const tap = (date: string) => {
    if (!from || to) { setFrom(date); setTo(null); }
    else if (date < from) setFrom(date);
    else setTo(date);
  };
  const back = (days: number) => { const start = shiftDate(today, 1 - days); return start < first ? first : start; };
  const presets: [string, string][] = [["Last 7 days", back(7)], ["Last 30 days", back(30)], ["Since you started", first]];
  const count = from && to ? daysInRange(from, to) : 0;
  return <ReportSheet title="Choose dates" onClose={onClose} footer={close => <button type="button" className={sheetStyles.primary} disabled={!count} onClick={() => {
    if (from && to) { onPick({ from, to }); close(); }
  }}>{count ? `Show ${count} ${count === 1 ? "day" : "days"}` : "Show these days"}</button>}>
    {() => <div className={h.dates}>
      <div className={sheetStyles.chips}>{presets.map(([label, start]) => <button key={label} type="button" className={sheetStyles.chip} aria-pressed={from === start && to === today} onClick={() => { setFrom(start); setTo(today); setMonth(monthStartOf(today)); }}>{label}</button>)}</div>
      <div className={h.ends}>
        <span data-active={!from || to ? undefined : ""}><small>From</small>{from ? dayLabel(from) : "Tap the first day"}</span>
        <span data-active={from && !to ? "" : undefined}><small>To</small>{to ? dayLabel(to) : from ? "Tap the last day" : "–"}</span>
      </div>
      <div className={h.monthHead}><b>{monthName(month)} {month.slice(0, 4)}</b>
        <button type="button" aria-label="Earlier month" disabled={month <= monthStartOf(first)} onClick={() => setMonth(addMonths(month, -1))}><ChevronLeftIcon aria-hidden="true" /></button>
        <button type="button" aria-label="Later month" disabled={month >= monthStartOf(today)} onClick={() => setMonth(addMonths(month, 1))}><ChevronRightIcon aria-hidden="true" /></button></div>
      <div className={h.picker}>
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => <small key={index} aria-hidden="true">{letter}</small>)}
        {Array.from({ length: weekdayIndex(month) }, (_, index) => <span key={`lead-${index}`} />)}
        {enumerateDateKeys(month, monthEndOf(month)).map(date => {
          const end = date === from || date === to;
          const between = Boolean(from && to && date >= from && date <= to);
          return <button key={date} type="button" aria-label={dayLabel(date)} aria-pressed={end || between} disabled={date > today || date < first} onClick={() => tap(date)}
            data-end={end ? "" : undefined} data-between={between ? "" : undefined} data-first={date === from ? "" : undefined} data-last={date === to ? "" : undefined}><i>{dayNumber(date)}</i></button>;
        })}
      </div>
    </div>}
  </ReportSheet>;
}
