import { CheckIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { dayNumber, reportedAt, weekdayIndex, weekdayName, type ReportDay } from "@/lib/community/report-history";
import { shiftDate } from "@/lib/sogp/daily-date";
import { enumerateDateKeys } from "@/lib/sogp/daily-participation";

import h from "./history.module.css";

export function Row({ title, line, lead, href }: { title: string; line: ReactNode; lead?: ReactNode; href: string }) {
  return <li><Link href={href} className={h.row}>{lead}<span><b>{title}</b><span className={h.line}>{line}</span></span><ChevronRightIcon aria-hidden="true" /></Link></li>;
}

/** How much of a week or month was reported: a ring that fills, or a tick when every day is in. The row's words say the same. */
export function Share({ reported, count }: { reported: number; count: number }) {
  const full = count > 0 && reported === count;
  return <i className={h.share} data-full={full ? "" : undefined} style={{ "--share": count ? reported / count : 0 } as CSSProperties} aria-hidden="true">{full ? <CheckIcon /> : null}</i>;
}

export function DayStatus({ day, today }: { day: ReportDay | undefined; today: string }) {
  return day?.at ? <span className={h.done}><CheckIcon aria-hidden="true" />{reportedAt({ key: day.key, at: day.at })}</span>
    : <span className={h.missed}><i />{day?.key === today ? "Not reported yet" : "Not reported"}</span>;
}

function Ring({ date, day, today, small }: { date: string; day: ReportDay | undefined; today: string; small?: boolean }) {
  return <b className={h.ring} data-small={small ? "" : undefined} data-today={date === today ? "" : undefined} data-later={day ? undefined : ""} style={{ "--share": day?.share ?? 0 } as CSSProperties}><i>{dayNumber(date)}</i></b>;
}

/** A week's seven days, as My reports' rings. */
export function WeekRings({ from, days, today }: { from: string; days: ReportDay[]; today: string }) {
  return <div className={h.rings} aria-hidden="true">{enumerateDateKeys(from, shiftDate(from, 6)).map(date => <span key={date}><small>{weekdayName(date).slice(0, 3)}</small><Ring date={date} today={today} day={days.find(day => day.key === date)} /></span>)}</div>;
}

/** A month's days as rings, Monday first. */
export function MonthRings({ from, to, days, today }: { from: string; to: string; days: ReportDay[]; today: string }) {
  return <div className={h.calendar} aria-hidden="true">
    {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => <small key={index}>{letter}</small>)}
    {Array.from({ length: weekdayIndex(from) }, (_, index) => <span key={`lead-${index}`} />)}
    {enumerateDateKeys(from, to).map(date => <Ring key={date} small date={date} today={today} day={days.find(day => day.key === date)} />)}
  </div>;
}
