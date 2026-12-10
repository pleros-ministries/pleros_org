import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import group from "@/components/community/discipleship/discipleship-group.module.css";
import { monthCarryNote, type MonthCalendarData } from "@/lib/dashboard/month-data";

import { MonthCalendar } from "./month-calendar";
import styles from "./month-calendar.module.css";
import { daysLeftLabel } from "@/lib/learning/month-calendar";

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });
const nameOf = (key: string) => monthName.format(new Date(`${key}-01T00:00:00.000Z`));

/** ‹ › beside the month's name (user, 10 December 2026): step back to the months before. */
function Step({ to, current, label, children }: { to: string | null; current: string; label: string; children: ReactNode }) {
  const look = "grid size-8 place-items-center rounded-[10px] border border-(--dashboard-panel-edge,#e2e5ea) bg-white text-(--color-community-ink) [&>svg]:size-4";
  return to
    ? <Link href={to === current ? "/dashboard/sogp/month" : `/dashboard/sogp/month?month=${to}`} scroll={false} aria-label={`See ${nameOf(to)}`} className={look}>{children}</Link>
    : <span aria-label={label} className={`${look} opacity-40`}>{children}</span>;
}

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/**
 * The month page (Pastor, 25 November 2026): the month's counts, the whole
 * month, and the rest of your plan, dated to the month's end. Opened from
 * Home's calendar, Your path and the SOGP page.
 */
export function MonthView({ data, reportDays = null }: { data: MonthCalendarData; reportDays?: string[] | null }) {
  const { month } = data;
  const first = month.daysSoFar === 1 && !data.past;
  const note = data.past ? null : monthCarryNote(data);
  const current = data.todayKey.slice(0, 7);
  return <section className={styles.page}>
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1>{month.name}</h1>
        <p className={group.sub}>{data.past ? `What you did in ${month.name}` : `Your plan and what you did · ${first ? "a new month" : daysLeftLabel(month.daysLeft)}`}</p>
      </div>
      {data.prevKey || data.past ? <nav className="flex shrink-0 gap-1.5 pt-0.5" aria-label="Months">
        <Step to={data.prevKey} current={current} label="No earlier month"><ChevronLeftIcon strokeWidth={2} /></Step>
        <Step to={data.nextKey} current={current} label="No later month"><ChevronRightIcon strokeWidth={2} /></Step>
      </nav> : null}
    </header>

    <div className={group.strip}>
      <div><span>Days learnt</span><strong>{data.counts.learnt}</strong></div>
      <div><span>Prayer Watch</span><strong>{data.counts.prayer}</strong></div>
      <div><span>Days read</span><strong>{data.counts.bible}</strong></div>
    </div>

    <div className={`${group.panel} ${styles.calendarPanel}`}>
      <MonthCalendar key={month.key} monthKey={month.key} todayKey={data.todayKey} days={data.days} podcast={data.podcast} reportDays={reportDays} legend selectToday={!data.past} />
    </div>

    {data.past ? null : <>
    <div className={group.sectionTitle}>
      <h2>{first ? `Your ${month.name} plan` : `Rest of ${month.name}`}</h2>
      {data.rest.length ? <span className={group.rowMeta}>{plural(data.rest.length, "day")}</span> : null}
    </div>
    <div className={group.panel}>{data.rest.length ? <ul className={group.list}>{data.rest.map(({ dateKey, item }) => {
      const body = <>
        <span className={group.rowCopy}><span className={group.rowTitle}>{item.title}</span><span className={group.rowMeta}>{item.meta}</span></span>
        <span className={group.rowMeta}>{dateKey === data.todayKey ? "Today" : dayMonth.format(new Date(`${dateKey}T00:00:00.000Z`))}</span>
        {item.href ? <ChevronRightIcon className={`${group.chev} size-4`} strokeWidth={2} aria-hidden="true" /> : null}
      </>;
      return <li key={dateKey}>{item.href ? <Link href={item.href} className={group.row}>{body}</Link> : <div className={group.row}>{body}</div>}</li>;
    })}</ul> : <p className={group.empty}>{data.path ? "Nothing planned for the rest of the month. Choose what’s next on Learning." : "Choose your SOGP path and your plan for the month appears here."}</p>}</div>
    </>}

    {note ? <p className={group.note}>{note}</p> : null}
    {data.path || data.past ? null : <Link href="/dashboard/sogp/path" className={`${group.quiet} inline-flex items-center gap-0.5 justify-self-start`}>Choose your SOGP path<ChevronRightIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" /></Link>}
  </section>;
}
