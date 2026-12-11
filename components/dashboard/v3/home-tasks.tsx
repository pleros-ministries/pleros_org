"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseIcon, CheckIcon, ChevronRightIcon, GraduationCapIcon, HandHeartIcon, HeadphonesIcon, HeartHandshakeIcon, UsersIcon, type LucideIcon } from "lucide-react";

import { listOwnVenuesAction, saveMeetingAction, saveNoReasonAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import { logPlanReadingAction, saveOnlineMinistryAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import { listSavedReportContactsAction } from "@/app/(site)/dashboard/community/_actions/reporting-v3-actions";
import { togglePrayerWatchAttendanceAction } from "@/app/_actions/prayer-watch-actions";
import { MeetingSheet, ReasonSheet, type MeetingDraft } from "@/components/community/report/answer-sheets";
import { DiscipleshipSheet, EvangelismSheet, type MinistryReport } from "@/components/community/report/ministry-sheets";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { useDayReportSheet, type DayReportState } from "@/components/dashboard/month/day-report-sheet";
import { DayDetail } from "@/components/dashboard/month/month-calendar";
import { ShareLearningProgressDialog } from "@/components/sogp/share-learning-progress-dialog";
import { SogpQueryProvider } from "@/components/sogp/sogp-query-provider";
import type { DashboardHomeData, HomeMonth } from "@/lib/dashboard/home";
import { groupTasks, homeTasks, tasksLead, tasksTitle, type HomeFamily, type HomeTask, type HomeTaskKey } from "@/lib/dashboard/home-tasks";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import { ONLINE_PLATFORMS, onlineLine } from "@/lib/community/online-ministry";
import boxes from "./home-boxes.module.css";
import styles from "./home-tasks.module.css";

/** Each family's colours (from My reports and the SOGP gem) and icon, for its heading and the week's marks. */
const FAMILY_LOOK: Record<HomeFamily | "optional", { bg: string; fg: string; icon: LucideIcon }> = {
  devotion: { bg: "#e4ebfd", fg: "#2331ae", icon: HandHeartIcon },
  learning: { bg: "#fbe3da", fg: "#a8432c", icon: GraduationCapIcon },
  ministry: { bg: "#dcefe3", fg: "#1f6b45", icon: HeartHandshakeIcon },
  fellowship: { bg: "#f6d9de", fg: "#7a2e45", icon: UsersIcon },
  optional: { bg: "#f0dcb4", fg: "#5a3d0c", icon: BriefcaseIcon },
};
const WATCHES = [{ id: "morning", label: "Morning", time: "5:30 am" }, { id: "afternoon", label: "Afternoon", time: "12:30 pm" }, { id: "evening", label: "Evening", time: "8:30 pm" }];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** The Monday-first week holding a Lagos date key. */
function weekOf(dayKey: string) {
  const day = new Date(`${dayKey}T00:00:00.000Z`);
  const monday = new Date(day); monday.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return WEEKDAYS.map((_, index) => { const next = new Date(monday); next.setUTCDate(monday.getUTCDate() + index); return next.toISOString().slice(0, 10); });
}

/**
 * The week under the welcome (Pastor, 11 December 2026: "someone could want to click on yesterday"):
 * a white strip, a mark per family that had something done, and an earlier day opening what it held
 * in place, with Report it where it can still be reported.
 */
function WeekStrip({ month, onReport, busy }: { month: HomeMonth; onReport: (kind: "prayer" | "bible", dateKey: string) => void; busy: string | null }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const week = weekOf(month.todayKey);
  return <>
    <div className={boxes.week} role="group" aria-label="This week">
      {week.map((key, index) => {
        const later = key > month.todayKey, today = key === month.todayKey;
        const day = month.days[key];
        const marks = [day?.prayer || day?.bible ? "devotion" : null, day?.learning?.done ? "learning" : null].filter(Boolean) as HomeFamily[];
        return <button key={key} type="button" className={boxes.day} disabled={later} aria-pressed={picked === key}
          data-today={today ? "" : undefined} data-later={later ? "" : undefined}
          aria-label={`${today ? "Today, " : ""}${longDay.format(new Date(`${key}T00:00:00.000Z`))}${later ? "" : marks.length ? ", something done" : ", nothing recorded"}`}
          onClick={() => { if (picked === key) setPicked(null); else { setPicked(key); setShown(key); } }}>
          <span>{WEEKDAYS[index]}</span><b>{Number(key.slice(8))}</b>
          <em aria-hidden="true">{marks.map(family => <i key={family} style={{ background: FAMILY_LOOK[family].fg }} />)}</em>
        </button>;
      })}
    </div>
    <div className={`${boxes.fold} ${boxes.dayPanel}`} data-open={picked ? "" : undefined} aria-live="polite">
      <div>{shown ? <DayDetail key={shown} dateKey={shown} state={shown < month.todayKey ? "past" : "today"} day={month.days[shown]} podcast={month.podcast} reportDays={month.reportDays} onReport={onReport} busy={busy} /> : null}</div>
    </div>
  </>;
}

/**
 * The three watches, each ticked as it's tapped (Pastor, 11 December 2026); shown at once, rolled back with a message.
 * Keyed by what the server holds, so fresh data starts it afresh.
 */
function Watches({ dateKey, kept, onChange, onError }: { dateKey: string; kept: string[]; onChange: (kept: string[]) => void; onError: (message: string) => void }) {
  const router = useRouter();
  const [on, setOn] = useState(() => new Set(kept));
  const current = useRef(on);
  const [, start] = useTransition();
  const set = (next: Set<string>) => { current.current = next; setOn(next); onChange([...next]); };
  function toggle(id: string) {
    const was = current.current.has(id);
    const next = new Set(current.current); if (was) next.delete(id); else next.add(id);
    set(next);
    start(async () => {
      const form = new FormData();
      form.set("date", dateKey); form.set("session", id); form.set("attended", String(was));
      const result = await togglePrayerWatchAttendanceAction({ error: null }, form).catch(() => ({ error: "That couldn’t be saved. Check your connection and try again." }));
      if (result.error) {
        const back = new Set(current.current); if (was) back.add(id); else back.delete(id);
        set(back); onError(result.error); return;
      }
      router.refresh();
    });
  }
  return <div className={boxes.watches}>{WATCHES.map(watch => {
    const ticked = on.has(watch.id);
    return <button key={watch.id} type="button" className={boxes.watch} aria-pressed={ticked} onClick={() => toggle(watch.id)}>
      <i aria-hidden="true">{ticked ? <CheckIcon strokeWidth={3} /> : null}</i><span>{watch.label}<small>{watch.time}</small></span>
    </button>;
  })}</div>;
}

/**
 * Where the word was shared online today (Pastor, 11 December 2026): each place ticks as it's tapped
 * and the day's set saves at once, rolled back with a message. Keyed by what the server holds.
 */
function OnlinePlaces({ dateKey, saved, onChange, onError }: { dateKey: string; saved: string[]; onChange: (platforms: string[]) => void; onError: (message: string) => void }) {
  const router = useRouter();
  const [on, setOn] = useState(() => new Set(saved));
  const current = useRef(on);
  const [, start] = useTransition();
  const set = (next: Set<string>) => { current.current = next; setOn(next); onChange([...next]); };
  function toggle(key: string) {
    const was = current.current.has(key);
    const next = new Set(current.current); if (was) next.delete(key); else next.add(key);
    set(next);
    start(async () => {
      const result = await saveOnlineMinistryAction({ dateKey, platforms: [...current.current] }).catch(() => ({ ok: false as const, error: "That couldn’t be saved. Check your connection and try again." }));
      if (!result.ok) {
        const back = new Set(current.current); if (was) back.add(key); else back.delete(key);
        set(back); onError(result.error); return;
      }
      router.refresh();
    });
  }
  return <>{ONLINE_PLATFORMS.map(platform => {
    const ticked = on.has(platform.key);
    return <button key={platform.key} type="button" className={boxes.secondary} aria-pressed={ticked} onClick={() => toggle(platform.key)}>
      {ticked ? <CheckIcon strokeWidth={2.6} aria-hidden="true" /> : null}{platform.label}
    </button>;
  })}</>;
}

/** A report saved from a sheet, shown before the server confirms it. */
type Shown = { state: "saving" | "saved"; detail: string } | { state: "cleared" };
const DONE_DETAIL: Partial<Record<HomeTaskKey, string>> = { bible: "Read today", meetings: "Added for today", evangelism: "Added for today", discipleship: "Added for today" };

/**
 * Today's tasks on You Home (Pastor, 11 December 2026; mockup /preview/dashboard-v3/home-boxes):
 * the welcome, the week, the bars, then each task in its own box under its family, finished ones
 * ticked and greyed in place. Every report
 * happens in place, ticked in the box or in the same sheets as My reports, so doing it here is the
 * report. A save shows straight away and rolls back with a message if it fails (user, 9 December 2026).
 */
export function HomeTasks({ data, name }: { data: DashboardHomeData; name?: string }) {
  const router = useRouter();
  const month = data.sogp?.month ?? null;
  const [shown, setShown] = useState<Partial<Record<HomeTaskKey, Shown>>>({});
  const [watchesNow, setWatchesNow] = useState<string[] | null>(null);
  const [onlineNow, setOnlineNow] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The share dialog mounts the first time it opens, then stays so it can animate shut.
  const [shareMounted, setShareMounted] = useState(false);
  // Fresh data from the server takes over from what was shown; saves still running stay.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setWatchesNow(null);
    setOnlineNow(null);
    setShown(current => Object.fromEntries(Object.entries(current).filter(([, value]) => value?.state === "saving")));
  }

  const report = (key: HomeTaskKey, state: "saving" | "saved" | "cleared" | "failed", message?: string) => {
    if (state === "failed") {
      setShown(current => { const next = { ...current }; delete next[key]; return next; });
      setError(message ?? "Couldn’t save that. Check your connection and try again.");
      return;
    }
    if (state === "saving") setError(null);
    setShown(current => ({ ...current, [key]: state === "cleared" ? { state } : { state, detail: DONE_DETAIL[key] ?? "Added for today" } }));
  };
  const onDayReport = (update: DayReportState) => { if (update.dateKey === data.day) report(update.kind, update.state, update.state === "failed" ? update.error : undefined); };
  const onMinistry = (key: "evangelism" | "discipleship"): MinistryReport => update => report(key, update.state, update.state === "failed" ? update.error : undefined);

  const tasks = homeTasks({ day: data.day, card: data.card, today: data.sogp?.today, month, reports: data.tasks?.reports, ministry: data.tasks?.ministry, online: data.tasks?.online, assignment: data.tasks?.assignment, minutesNow: data.tasks?.minutesNow ?? 0 })
    .map(task => {
      if (task.key === "prayer" && task.watches && watchesNow) {
        const count = watchesNow.length;
        return { ...task, watches: watchesNow, done: count > 0, detail: count ? `${count} of 3 watches kept` : "Tap each watch you kept" };
      }
      if (task.key === "evangelism" && task.platforms) {
        // In person and online together: what was just saved shows at once, either half.
        const platforms = onlineNow ?? task.platforms;
        const local = shown.evangelism;
        const inPerson = local ? local.state !== "cleared" : Boolean(task.inPerson);
        const reached = data.tasks?.ministry?.evangelism ?? 0;
        const person = local && local.state !== "cleared" ? "Someone reached in person" : reached ? `${reached} ${reached === 1 ? "person" : "people"} reached` : null;
        const said = [person, onlineLine(platforms)].filter(Boolean).join(" · ");
        return { ...task, platforms, done: inPerson || platforms.length > 0, detail: said || (inPerson ? task.detail : "In person or online, who heard the gospel today?") };
      }
      const local = shown[task.key];
      if (!local) return task;
      if (local.state === "cleared") return task.done ? { ...task, done: false } : task;
      return { ...task, done: true, detail: local.detail, reading: undefined };
    });
  const groups = groupTasks(tasks);
  const reporting = useDayReportSheet(month?.devotion, onDayReport);
  const [open, setOpen] = useState<null | "evangelism" | "discipleship" | "meetings" | "meeting" | "noMeeting" | "share">(null);
  const [contacts, setContacts] = useState<MinistryContact[]>([]);
  const [venues, setVenues] = useState<string[]>([]);

  // Saved people and places load while Home is idle, so the sheets never wait for them.
  useEffect(() => {
    if (!data.tasks?.reports) return;
    let live = true;
    const idle = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 400));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const handle = idle(() => {
      void listSavedReportContactsAction().then(result => { if (live && result.ok) setContacts(result.value); }).catch(() => undefined);
      void listOwnVenuesAction().then(list => { if (live) setVenues(list); }).catch(() => undefined);
    });
    return () => { live = false; cancel(handle); };
  }, [data.tasks?.reports]);

  // Meetings and a "no meeting" reason save the same way: shown at once, confirmed behind.
  const saveMeetings = (action: () => Promise<{ ok: boolean; error?: string }>) => {
    report("meetings", "saving");
    void action().catch(() => ({ ok: false, error: undefined })).then(result => {
      if (result.ok) { report("meetings", "saved"); router.refresh(); }
      else report("meetings", "failed", result.error ?? "Couldn’t save your meeting. Check your connection and try again.");
    });
  };
  // Today's planned reading, logged with one tap.
  const readToday = () => {
    report("bible", "saving");
    void logPlanReadingAction({ dateKey: data.day }).catch(() => ({ ok: false, error: undefined })).then(result => {
      const outcome = result as { ok: boolean; error?: string };
      if (outcome.ok) { report("bible", "saved"); router.refresh(); }
      else report("bible", "failed", outcome.error ?? "Couldn’t save your Bible reading. Check your connection and try again.");
    });
  };

  const act = (task: HomeTask) => {
    if (task.action.kind !== "sheet") return;
    setError(null);
    const sheet = task.action.sheet;
    if (sheet === "prayer" || sheet === "bible") void reporting.start(sheet, data.day);
    else if (sheet === "meetings") setOpen(task.done ? "meeting" : "meetings");
    else { if (sheet === "share") setShareMounted(true); setOpen(sheet); }
  };

  const actions = (task: HomeTask) => {
    const busy = reporting.loading === `${task.key}-${data.day}`;
    const sheetButton = (className: string) => <button type="button" className={className} disabled={busy} onClick={() => act(task)}>{busy ? "Opening…" : task.action.label}</button>;
    if (task.key === "prayer" && task.watches) return <>
      <Watches key={(month?.devotion?.[data.day]?.prayerWatch ?? []).join(",")} dateKey={data.day} kept={task.watches} onChange={setWatchesNow} onError={setError} />
      {sheetButton(boxes.quiet)}
    </>;
    // Evangelism's two halves (user, 11 December 2026): in person, then broadcast online.
    if (task.key === "evangelism" && task.platforms) return <>
      <div className={boxes.part}><small>In person</small>{sheetButton(boxes.secondary)}</div>
      <div className={boxes.part}><small>Online</small><div className={boxes.chips}>
        <OnlinePlaces key={(data.tasks?.online ?? []).join(",")} dateKey={data.day} saved={task.platforms} onChange={setOnlineNow} onError={setError} />
      </div></div>
    </>;
    if (task.key === "bible" && task.reading) return <>
      <button type="button" className={boxes.secondary} onClick={readToday}>I’ve read it</button>
      {sheetButton(boxes.quiet)}
    </>;
    if (task.action.kind === "link") {
      const listen = task.key === "teaching" && !task.done;
      return <Link href={task.action.href} prefetch={false} className={listen ? boxes.primary : boxes.secondary} data-tour={task.key === "teaching" ? "home-learning" : undefined}>
        {task.key === "teaching" && task.action.label.startsWith("Listen") ? <HeadphonesIcon aria-hidden="true" /> : null}{task.action.label}
      </Link>;
    }
    return sheetButton(task.done ? boxes.quiet : boxes.secondary);
  };

  const box = (task: HomeTask) => <li key={task.key} className={boxes.box} data-done={task.done ? "" : undefined}>
    <span className={boxes.copy}>
      <b>{task.title}{task.done ? <i className={boxes.tick} aria-label="Done"><CheckIcon strokeWidth={3.2} /></i> : null}</b>
      <span>{task.detail}</span>
    </span>
    <div className={boxes.body} data-full={task.watches || task.platforms ? "" : undefined}>{actions(task)}</div>
  </li>;
  const heading = (key: string, label: string, look: (typeof FAMILY_LOOK)[keyof typeof FAMILY_LOOK], count?: string) => {
    const Icon = look.icon;
    return <li key={`${key}-heading`} aria-hidden="true" className={boxes.familyHead}>
      <span><i style={{ background: look.bg, color: look.fg } as CSSProperties}><Icon strokeWidth={2} /></i>{label}</span>{count ? <small>{count}</small> : null}
    </li>;
  };

  const choice = (title: string, hint: string, onClick: () => void) => <button type="button" className={sheetStyles.disclosure} onClick={onClick}>
    <span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>{title}</span><span className={sheetStyles.hint}>{hint}</span></span><ChevronRightIcon className="size-4" aria-hidden="true" />
  </button>;
  const close = () => setOpen(null);

  return <>
    <div className={styles.heading}>
      <h1 className={styles.title} data-dashboard-greeting>{name ? `Welcome, ${name}` : "Welcome"}<span>{tasksTitle(groups.done, groups.total)}</span></h1>
      <p className={styles.lead}>{tasksLead(groups.done, groups.total)}</p>
    </div>
    {month ? <WeekStrip month={month} onReport={(kind, dateKey) => void reporting.start(kind, dateKey)} busy={reporting.loading} /> : null}
    <div className={styles.track} aria-hidden="true">{Array.from({ length: groups.total }, (_, index) => <i key={index} data-on={index < groups.done ? "" : undefined} />)}</div>

    <ol className={boxes.list} aria-label="Today’s tasks" data-tour="home-today">
      {groups.families.map(family => [heading(family.key, family.label, FAMILY_LOOK[family.key], family.total ? `${family.done} of ${family.total}` : undefined), ...family.tasks.map(box)])}
      {groups.optional.length ? [heading("optional", "If you’d like", FAMILY_LOOK.optional), ...groups.optional.map(box)] : null}
    </ol>
    {reporting.error || error ? <p role="alert" className={boxes.error}>{reporting.error ?? error}</p> : null}


    {reporting.sheet}
    {open === "evangelism" ? <EvangelismSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry("evangelism")} /> : null}
    {open === "discipleship" ? <DiscipleshipSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry("discipleship")} /> : null}
    {open === "meetings" ? <ReportSheet title="Meetings" subtitle="Did you attend a meeting today?" onClose={close}>
      {() => <div className={styles.choices}>
        {choice("Add a meeting", "A service, teaching or prayer meeting", () => setOpen("meeting"))}
        {choice("No meeting today", "A short reason", () => setOpen("noMeeting"))}
      </div>}
    </ReportSheet> : null}
    {open === "meeting" ? <MeetingSheet venues={venues} ministry={null} onClose={close}
      onSave={(draft: MeetingDraft) => saveMeetings(() => saveMeetingAction({ dateKey: data.day, meeting: draft.meeting }))} /> : null}
    {open === "noMeeting" ? <ReasonSheet part="meetings" onClose={close} onYes={() => setOpen("meeting")}
      onSave={reason => saveMeetings(() => saveNoReasonAction({ dateKey: data.day, part: "meetings", reason }))} /> : null}
    {shareMounted ? <SogpQueryProvider><ShareLearningProgressDialog open={open === "share"} onOpenChange={value => { if (!value) setOpen(null); }} track="sogp" /></SogpQueryProvider> : null}
  </>;
}
