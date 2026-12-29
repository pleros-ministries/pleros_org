import { countedDays, dayLabel, HISTORY_PATH, listsDays, periodSlug, periodTitle, rangeLabel, reportedIn, reportedLine, weekdayName, weeksWithin, type HistoryPeriod, type ReportDay } from "@/lib/community/report-history";

import { shiftDate } from "@/lib/sogp/daily-date";
import type { CardRow } from "@/lib/community/report-card";

import { ReportCard } from "../report-card/report-card";
import { ChooseDates } from "./choose-dates";
import h from "./history.module.css";
import { DayStatus, MonthRings, Row } from "./parts";

/**
 * Any stretch of days, the same page for a week, a month or chosen dates: how many were reported, what
 * the person did, then its days (up to a fortnight) or its weeks. Today opens My reports itself. A week
 * is its report card instead (Pastor, 29 December 2026).
 */
export function PeriodView({ period, days, totals = [], card, first, today, base = HISTORY_PATH }: {
  period: HistoryPeriod; days: ReportDay[]; totals?: [string, string][];
  /** A week's table, and who has seen its reports. */
  card?: { rows: CardRow[]; seen: string | null }; first: string; today: string; base?: string;
}) {
  const { from, to } = countedDays(period, first, today)!;
  const title = periodTitle(period, today), dates = rangeLabel(from, to);
  const dayHref = (key: string) => key === today ? "/dashboard/community/report" : `${base}/day/${key}`;
  if (period.kind === "week" && card) {
    const before = { from: shiftDate(period.from, -7), to: shiftDate(period.from, -1) }, earlier = countedDays(before, first, today);
    const at = new Map(days.map(day => [day.key, Boolean(day.at)]));
    return <div className={h.page}>
      <header className={h.head}><div><h1>Your report card</h1>{title === dates ? null : <p>{title}</p>}</div></header>
      <ReportCard from={period.from} to={period.to} {...reportedIn(days, from, to)} days={Array.from({ length: 7 }, (_, index) => at.get(shiftDate(period.from, index)) ?? null)} rows={card.rows} seen={card.seen} />
      <h2 className={h.section}>Days</h2>
      <DayRows days={days} today={today} dayHref={dayHref} />
      {earlier ? <ul className={h.panel}><Row href={`${base}/${periodSlug(before)}`} title="The week before" line={rangeLabel(earlier.from, earlier.to)} /></ul> : null}
    </div>;
  }
  return <div className={h.page}>
    <header className={h.head}><div><h1>{title}</h1>{title === dates ? null : <p>{dates}</p>}</div>
      {period.kind === "dates" ? <ChooseDates first={first} today={today} base={base} initial={{ from, to }} /> : null}</header>
    <section className={h.card}>
      <p className={h.big}>{reportedLine(reportedIn(days, from, to))}</p>
      {period.kind === "month" ? <MonthRings from={period.from} to={period.to} days={days} today={today} /> : null}
    </section>
    <h2 className={h.section}>What you did</h2>
    <ul className={h.panel}>{totals.map(([label, detail]) => <li key={label} className={h.fact}><b>{label}</b><span>{detail}</span></li>)}</ul>
    {listsDays(from, to) ? <>
      <h2 className={h.section}>Days</h2>
      <DayRows days={days} today={today} dayHref={dayHref} />
    </> : <>
      <h2 className={h.section}>Weeks</h2>
      <ul className={h.panel}>{weeksWithin(from, to).map(week => <Row key={week.from} title={rangeLabel(week.from, week.to)} line={reportedLine(reportedIn(days, week.from, week.to))}
        href={week.from === week.to ? dayHref(week.from) : `${base}/${periodSlug(week)}`} />)}</ul>
    </>}
  </div>;
}

function DayRows({ days, today, dayHref }: { days: ReportDay[]; today: string; dayHref: (key: string) => string }) {
  return <ul className={h.panel}>{days.slice().reverse().map(day => <Row key={day.key} href={dayHref(day.key)} title={day.key === today ? "Today" : `${weekdayName(day.key)} ${dayLabel(day.key)}`} line={<DayStatus day={day} today={today} />} />)}</ul>;
}
