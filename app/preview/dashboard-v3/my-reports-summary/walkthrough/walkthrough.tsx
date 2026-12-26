"use client";

import { ClipboardCheckIcon, HouseIcon, InboxIcon, ListIcon, NetworkIcon } from "lucide-react";
import { useState, type MouseEvent } from "react";

import { CatchUpList } from "@/components/community/catch-up-list";
import { DailyReportSections } from "@/components/community/report/daily-report-sections";
import frame from "@/components/dashboard/shell/dashboard-shell.module.css";
import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import { RootHeader } from "@/components/dashboard/v3/primitives";
import v3 from "@/components/dashboard/v3/dashboard.module.css";
import { catchUpItems } from "@/lib/community/catch-up";
import { emptyMinistryNumbers, reportableDateKeys } from "@/lib/community/ministry-report";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import { DayCard, MonthView, Tabs, WeekView, type View } from "../mockup";
import w from "./walkthrough.module.css";

const TODAY = "2026-12-18";
const DAYS = reportableDateKeys(TODAY);
const FOLLOW_UP: MemberActivity = { ...emptyMinistryNumbers(), id: 1, activityDate: TODAY, kind: "follow_up", title: null, mode: null, platform: null, location: null, note: null, followUps: 2, peopleCount: 2 };
const NAV = [["Home", HouseIcon], ["Feed", ListIcon], ["Inbox", InboxIcon], ["Reports", ClipboardCheckIcon], ["Oversight", NetworkIcon]] as const;
const part = (category: "devotional" | "ministry" | "meetings", title: string, status: string) => ({ category, title, description: "", status, tone: "neutral" as const });

/** The live Community Home list and the live My reports on sample data, with the proposed Day | Week | Month over it. */
export function MyReportsWalkthrough() {
  const [screen, setScreen] = useState<"Home" | "Reports">("Home");
  const [view, setView] = useState<View>("day");
  const [submitted, setSubmitted] = useState(false);
  const [week, setWeek] = useState(1);
  const [openDay, setOpenDay] = useState(false);
  const show = (next: () => void) => { next(); window.scrollTo({ top: 0, behavior: "instant" }); };
  const go = (next: "Home" | "Reports") => show(() => { setScreen(next); setView("day"); setOpenDay(false); });
  // Nothing here leaves the preview: links open its own screens, and Submit is only heard, never saved.
  const onClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement;
    const link = target.closest("a");
    if (link) { event.preventDefault(); event.stopPropagation(); if (link.getAttribute("href")?.includes("/community/report?")) go("Reports"); return; }
    if (target.closest("button")?.textContent?.startsWith("Submit today")) setSubmitted(true);
  };
  const items = catchUpItems({
    day: TODAY, online: true,
    reports: submitted ? [part("devotional", "Devotion", "Confirmed"), part("ministry", "Ministry", "Reported"), part("meetings", "Meetings", "Nil declared")]
      : [part("devotional", "Devotion", "Not reported"), part("ministry", "Evangelism", "Not reported"), part("meetings", "Meetings", "Not reported")],
    feed: { posts: 6, comments: 3 }, unread: 2, updates: { total: 3, groups: [{ name: "Thursday prayer group", posts: 2 }, { name: "Young adults", posts: 1 }] },
    groups: { sent: [], sentCount: 5, total: 8, othersCount: 3, others: [] },
  });

  return <div className={`site-font-theme ${dashboardFont.variable} ${dashboardHeadingFont.variable} ${dashboardFont.className} ${v3.root} ${frame.root} ${w.app}`} data-dashboard-v3 onClickCapture={onClick}>
    <RootHeader active="community" className={frame.liveHeader} onMenu={() => undefined} onTab={() => undefined} />
    <main className={w.main}>
      <p className={w.flag}>Preview · sample data · nothing saved</p>
      {screen === "Home" ? <CatchUpList items={items} firstName="Tolu" /> : <>
        <h1 className={w.title}>My reports</h1>
        <Tabs view={view} onView={next => show(() => { setView(next); setWeek(1); setOpenDay(false); })} />
      </>}
      {/* Kept mounted so the day's answers stay while you look at the week. */}
      <div hidden={screen !== "Reports" || view !== "day"} className={w.day}>
        <DailyReportSections preview inline enabled={false} today={TODAY} days={DAYS} selected={TODAY} activities={[FOLLOW_UP]} declarations={[]} meetingDetails={[]} pleros={[]}
          devotion={{ prayerWatch: ["morning", "evening"], prayerTimes: [], bible: { chapters: 2, book: "Romans", chapter: 6 } }}
          week={Object.fromEntries(DAYS.map(key => [key, key === TODAY && !submitted ? "partial" : "complete"]))}
          assignment={{ goals: 0, todos: 0, done: 0 }} online={["whatsapp"]} popupsReady noReasons={{}} meetingReports={[]} venues={[]}
          lesson={{ lessonId: 1, title: "Biblical Origin and Ontology", href: "#", heard: true, assessed: true }} />
      </div>
      {screen === "Reports" && view === "week" ? <div className={w.view}>{openDay ? <DayCard onBack={() => show(() => setOpenDay(false))} />
        : <WeekView key={week} start={week} submitted={submitted} onDay={date => { if (date === 17) show(() => setOpenDay(true)); else if (date === 18) show(() => setView("day")); }} />}</div> : null}
      {screen === "Reports" && view === "month" ? <div className={w.view}><MonthView submitted={submitted} onWeek={index => { if (index >= 0) show(() => { setWeek(index); setView("week"); }); }} /></div> : null}
    </main>
    <nav aria-label="Community" className={w.bar}>
      {NAV.map(([label, Icon]) => <button key={label} type="button" aria-current={screen === label ? "page" : undefined} onClick={() => { if (label === "Home" || label === "Reports") go(label); }}><Icon strokeWidth={1.8} aria-hidden="true" />{label}</button>)}
    </nav>
  </div>;
}
