"use client";

import { useState } from "react";

import { Segmented } from "@/components/community/report/report-sheet";
import { countedDays, HISTORY_PATH, monthName, periodSlug, periodsSince, periodTitle, rangeLabel, reportedIn, reportedLine, type HistoryView, type ReportDay } from "@/lib/community/report-history";

import { ChooseDates } from "./choose-dates";
import h from "./history.module.css";
import { Row, Share } from "./parts";

const VIEWS = [{ key: "weeks", label: "Weeks" }, { key: "months", label: "Months" }] as const;
const SHOWN = 8;

/**
 * Report history (user, 26 December 2026; mockup PR 188): every week or every month since the first
 * report, newest first, each opening to what it held. No totals here, only the days reported.
 */
export function HistoryHome({ days, first, today, initialView = "weeks", base = HISTORY_PATH }: { days: ReportDay[]; first: string; today: string; initialView?: HistoryView; base?: string }) {
  const [view, setView] = useState(initialView);
  const [all, setAll] = useState(false);
  const periods = periodsSince(view, first, today);
  const shown = all ? periods : periods.slice(0, SHOWN);
  // Kept in the address, so stepping back from a month returns to Months.
  const show = (next: HistoryView) => { setView(next); setAll(false); window.history.replaceState(null, "", next === "months" ? `${base}?view=months` : base); };
  return <div className={h.page}>
    <header className={h.head}><h1>History</h1><ChooseDates first={first} today={today} base={base} /></header>
    <Segmented label="Show your history by" options={VIEWS} value={view} onChange={show} />
    <ul className={h.panel}>{shown.map(period => {
      const title = periodTitle(period, today), counted = countedDays(period, first, today)!;
      const sum = reportedIn(days, counted.from, counted.to);
      // "This week" and "This month" say which they are.
      const dates = view === "months" ? monthName(period.from) : rangeLabel(counted.from, counted.to);
      const named = /^(This|Last) /.test(title);
      return <Row key={period.from} href={`${base}/${periodSlug(period)}`} title={title} lead={<Share {...sum} />} line={`${named ? `${dates} · ` : ""}${reportedLine(sum)}`} />;
    })}</ul>
    {shown.length < periods.length ? <button type="button" className={h.more} onClick={() => setAll(true)}>Show earlier {view}</button> : null}
  </div>;
}
