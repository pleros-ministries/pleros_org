"use client";

import { ChevronLeftIcon, ClipboardCheckIcon, HouseIcon, InboxIcon, ListIcon, NetworkIcon } from "lucide-react";
import { useState, type MouseEvent } from "react";

import { DailyReportSections } from "@/components/community/report/daily-report-sections";
import frame from "@/components/dashboard/shell/dashboard-shell.module.css";
import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import { RootHeader } from "@/components/dashboard/v3/primitives";
import v3 from "@/components/dashboard/v3/dashboard.module.css";
import { emptyMinistryNumbers, reportableDateKeys } from "@/lib/community/ministry-report";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import f from "./frame.module.css";
import { DatesSheet, DayView, HistoryHome, PeriodView, type Period, type View } from "./history";
import { dayLabel, TODAY } from "./sample";

const DAYS = reportableDateKeys(TODAY);
const FOLLOW_UP: MemberActivity = { ...emptyMinistryNumbers(), id: 1, activityDate: TODAY, kind: "follow_up", title: null, mode: null, platform: null, location: null, note: null, followUps: 2, peopleCount: 2 };
const NAV = [["Home", HouseIcon], ["Feed", ListIcon], ["Inbox", InboxIcon], ["Reports", ClipboardCheckIcon], ["Oversight", NetworkIcon]] as const;
type Screen = { at: "report" } | { at: "history" } | { at: "period"; period: Period } | { at: "day"; day: string };
const nameOf = (screen: Screen) => screen.at === "report" ? "My reports" : screen.at === "history" ? "History" : screen.at === "period" ? screen.period.title : dayLabel(screen.day);

/** The live My reports, and the proposed History its link opens. A stack of screens stands in for real pages. */
export function ReportHistoryPreview() {
  const [stack, setStack] = useState<Screen[]>([{ at: "report" }, { at: "history" }]);
  // Kept here so stepping back from a month returns to Months.
  const [view, setView] = useState<View>("weeks");
  const [choosing, setChoosing] = useState(false);
  const screen = stack[stack.length - 1];
  const show = (next: Screen[]) => { setStack(next); window.scrollTo({ top: 0, behavior: "instant" }); };
  const open = (next: Screen) => show([...stack, next]);
  // Nothing here leaves the preview: History opens the proposed page, other links do nothing.
  const onLink = (event: MouseEvent) => {
    const link = (event.target as HTMLElement).closest("a");
    if (!link) return;
    event.preventDefault(); event.stopPropagation();
    if (link.getAttribute("href")?.endsWith("/report/history")) open({ at: "history" });
  };
  const pick = (period: Period) => show([...stack.slice(0, 2), { at: "period", period }]);

  return <div className={`site-font-theme ${dashboardFont.variable} ${dashboardHeadingFont.variable} ${dashboardFont.className} ${v3.root} ${frame.root} ${f.app}`} data-dashboard-v3 onClickCapture={onLink}>
    <RootHeader active="community" className={frame.liveHeader} onMenu={() => undefined} onTab={() => undefined} />
    {stack.length > 1 ? <nav aria-label="Breadcrumb" className={f.crumbs}>
      <button type="button" onClick={() => show(stack.slice(0, -1))}><ChevronLeftIcon aria-hidden="true" />{nameOf(stack[stack.length - 2])}</button><span aria-hidden="true">›</span><b>{nameOf(screen)}</b>
    </nav> : null}
    <main className={f.main}>
      <p className={f.flag}>Preview · sample data · nothing saved</p>
      <div className={f.view}>
        {screen.at === "report" ? <DailyReportSections preview inline enabled={false} today={TODAY} days={DAYS} selected={TODAY} activities={[FOLLOW_UP]} declarations={[]} meetingDetails={[]} pleros={[]}
          devotion={{ prayerWatch: ["morning", "evening"], prayerTimes: [], bible: { chapters: 2, book: "Romans", chapter: 6 } }}
          week={Object.fromEntries(DAYS.map(key => [key, key === TODAY ? "partial" : "complete"]))}
          assignment={{ goals: 0, todos: 0, done: 0 }} online={["whatsapp"]} popupsReady noReasons={{}} meetingReports={[]} venues={[]}
          lesson={{ lessonId: 1, title: "Biblical Origin and Ontology", href: "#", heard: true, assessed: true }} />
          : screen.at === "history" ? <HistoryHome view={view} onView={setView} onOpen={period => open({ at: "period", period })} onChoose={() => setChoosing(true)} />
          : screen.at === "period" ? <PeriodView period={screen.period} onOpen={period => open({ at: "period", period })} onDay={day => day === TODAY ? show([{ at: "report" }]) : open({ at: "day", day })} onChoose={() => setChoosing(true)} />
          : <DayView day={screen.day} />}
      </div>
    </main>
    <nav aria-label="Community" className={f.bar}>
      {NAV.map(([label, Icon]) => <button key={label} type="button" aria-current={label === "Reports" ? "page" : undefined} onClick={() => { if (label === "Reports") show([{ at: "report" }]); }}><Icon strokeWidth={1.8} aria-hidden="true" />{label}</button>)}
    </nav>
    {choosing ? <DatesSheet initial={screen.at === "period" && screen.period.custom ? screen.period : undefined} onClose={() => setChoosing(false)} onPick={pick} /> : null}
  </div>;
}
