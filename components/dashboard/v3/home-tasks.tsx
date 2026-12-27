"use client";

import Link from "next/link";
import { setSogpListenedAction } from "@/app/_actions/sogp-learning-actions";
import type { TeachingMark } from "@/lib/dashboard/home";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlayIcon, PlusIcon, Share2Icon } from "lucide-react";

import { listOwnVenuesAction, saveMeetingAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import { logPlanReadingAction, saveOnlineMinistryAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import { listSavedReportContactsAction } from "@/app/(site)/dashboard/community/_actions/reporting-v3-actions";
import { Watches } from "./home-watches";
import { MeetingSheet, type MeetingDraft } from "@/components/community/report/answer-sheets";
import { DiscipleshipSheet, EvangelismSheet, type MinistryReport } from "@/components/community/report/ministry-sheets";
import { useDayReportSheet, type DayReportState } from "@/components/dashboard/month/day-report-sheet";
import { ShareLearningProgressDialog } from "@/components/sogp/share-learning-progress-dialog";
import { SogpQueryProvider } from "@/components/sogp/sogp-query-provider";
import type { DashboardHomeData, HomeListen, HomeMonth } from "@/lib/dashboard/home";
import { groupTasks, homeTasks, listensState, tasksLead, tasksTitle, type HomeFamily, type HomeTask, type HomeTaskKey } from "@/lib/dashboard/home-tasks";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import { onlineLine } from "@/lib/community/online-ministry";
import { OnlineMinistrySheet } from "@/components/community/report/online-ministry-row";
import { FAMILY_LOOK } from "./home-look";
import { FinishJoiningRow } from "@/components/sogp/finish-joining-row";
import type { PendingGroupInvite } from "@/lib/sogp/pending-group-invite";
import rows from "./home-rows.module.css";
import styles from "./home-tasks.module.css";

type ControlKind = "check" | "done" | "play" | "plus" | "more" | "go" | "share";
const GLYPH: Record<ControlKind, React.ReactNode> = { check: null, done: <CheckIcon strokeWidth={3} />, play: <PlayIcon />, plus: <PlusIcon strokeWidth={2.4} />, more: <ChevronDownIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, share: <Share2Icon strokeWidth={2.2} /> };
/** The one round control on the right of a row: a button, or a link when it goes to a page. */
function Control({ kind, label, onClick, href, expanded, disabled, tour }: { kind: ControlKind; label: string; onClick?: () => void; href?: string; expanded?: boolean; disabled?: boolean; tour?: string }) {
  const glyph = <i>{GLYPH[kind]}</i>;
  if (href) return <Link href={href} prefetch={false} className={rows.control} data-kind={kind} aria-label={label} data-tour={tour}>{glyph}</Link>;
  return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onClick} data-tour={tour}>{glyph}</button>;
}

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
 * round days as Insight Timer's, today solid, a day with something done softly filled; an earlier
 * day opens what it held in place, with Report it where it can still be reported.
 */
function WeekStrip({ month, today: todayShare }: { month: HomeMonth; today: number }) {
  const week = weekOf(month.todayKey);
  return <div className={rows.week} role="group" aria-label="This week">
    {week.map((key, index) => {
      const later = key > month.todayKey, today = key === month.todayKey;
      const day = month.days[key];
      // Each day's ring fills with how much of it was done (Pastor, 11 December 2026: more life): today
      // from today's tasks, an earlier day from what the month records (Prayer Watch, Bible, the teaching).
      const kept = [day?.prayer, day?.bible, day?.learning?.done].filter(Boolean).length;
      const share = later ? 0 : today ? todayShare : kept / 3;
      const name = longDay.format(new Date(`${key}T00:00:00.000Z`));
      const face = <><span>{WEEKDAYS[index]}</span><b><i>{Number(key.slice(8))}</i></b></>;
      const style = { "--share": share } as CSSProperties;
      // An earlier day opens on its own page (Pastor, 11 December 2026, second review).
      if (!later && !today) return <Link key={key} href={`/dashboard/day/${key}`} prefetch={false} className={rows.day} style={style} aria-label={`${name}${kept ? ", something done" : ", nothing recorded"}`}>{face}</Link>;
      return <span key={key} className={rows.day} data-today={today ? "" : undefined} data-later={later ? "" : undefined} style={style} aria-current={today ? "date" : undefined} aria-label={today ? `Today, ${name}` : name}>{face}</span>;
    })}
  </div>;
}


/** A report saved from a sheet, shown before the server confirms it. */
type Shown = { state: "saving" | "saved"; detail: string } | { state: "cleared" };
const DONE_DETAIL: Partial<Record<HomeTaskKey, string>> = { bible: "Read today", meetings: "Added for today", evangelism: "Added for today", discipleship: "Added for today" };

/**
 * Today's tasks on You Home (Pastor and user, 11 December 2026; mockup /preview/dashboard-v3/home-rows):
 * the welcome and the count, the week, then each task as a light row under its family's pill: its own
 * icon tile, the words, and one round control. A finished row fills with a soft tint and a tick, in
 * place. Every report
 * happens in place, ticked in the box or in the same sheets as My reports, so doing it here is the
 * report. A save shows straight away and rolls back with a message if it fails (user, 9 December 2026).
 */
export function HomeTasks({ data, name, groupInvite = null }: { data: DashboardHomeData; name?: string; groupInvite?: PendingGroupInvite | null }) {
  const router = useRouter();
  const month = data.sogp?.month ?? null;
  const [shown, setShown] = useState<Partial<Record<HomeTaskKey, Shown>>>({});
  const [watchesNow, setWatchesNow] = useState<string[] | null>(null);
  // Where the word was shared online, saved here, before the server confirms it.
  const [onlineNow, setOnlineNow] = useState<string[] | null>(null);
  // Hearing the word ticked here, before the server confirms it.
  const [heardNow, setHeardNow] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The share dialog mounts the first time it opens, then stays so it can animate shut.
  const [shareMounted, setShareMounted] = useState(false);
  // Prayer Watch opens to its watches at first; Evangelism to its two halves when tapped.
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({ prayer: true, teaching: true });
  const flip = (key: string) => setUnfolded(all => ({ ...all, [key]: !all[key] }));
  // Following new episodes: each one ticked apart, shown at once.
  const [listensNow, setListensNow] = useState<Record<string, boolean>>({});
  const [listensSaving, setListensSaving] = useState(0);
  const saves = useRef<{ queue: Promise<unknown>; revision: number }>({ queue: Promise.resolve(), revision: 0 });
  // Fresh data from the server takes over from what was shown; saves still running stay.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setWatchesNow(null);
    setOnlineNow(null);
    setHeardNow(null);
    // Two ticked in a row save one after the other; what was ticked stays shown until both are in.
    if (!listensSaving) setListensNow({});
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

  const tasks = homeTasks({ day: data.day, card: data.card, today: data.sogp?.today, month, reports: data.tasks?.reports, ministry: data.tasks?.ministry, online: data.tasks?.online, reasons: data.tasks?.reasons, assignment: data.tasks?.assignment, minutesNow: data.tasks?.minutesNow ?? 0 })
    .map(task => {
      if (task.key === "prayer" && task.watches && watchesNow) {
        const count = watchesNow.length;
        return { ...task, watches: watchesNow, done: count > 0, detail: count ? `${count} of 3 watches kept` : "Tap each watch you kept" };
      }
      if (task.key === "teaching" && task.heard && heardNow !== null) {
        const base = task.detail.replace(/^Listened · /, "");
        return { ...task, heard: { ...task.heard, listened: heardNow }, done: heardNow, detail: heardNow ? `Listened · ${base}` : base };
      }
      if (task.listens?.length) {
        const listens = task.listens.map(item => ({ ...item, listened: listensNow[item.href] ?? item.listened }));
        return { ...task, listens, ...listensState(listens, data.sogp?.today?.teaching) };
      }
      if (task.key === "online" && task.platforms && onlineNow) {
        // Where the word was shared online, shown at once once saved.
        return { ...task, platforms: onlineNow, done: onlineNow.length > 0 || Boolean(task.reason), detail: onlineLine(onlineNow) || task.reason || "Share the word online, then say where" };
      }
      const local = shown[task.key];
      if (!local) return task;
      if (local.state === "cleared") return task.done ? { ...task, done: false } : task;
      return { ...task, done: true, detail: local.detail, reading: undefined };
    });
  const groups = groupTasks(tasks);
  const reporting = useDayReportSheet(month?.devotion, onDayReport);
  const [open, setOpen] = useState<null | "evangelism" | "online" | "discipleship" | "meeting" | "share">(null);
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

  // A meeting: shown at once, confirmed behind.
  const saveMeetings = (action: () => Promise<{ ok: boolean; error?: string }>) => {
    report("meetings", "saving");
    void action().catch(() => ({ ok: false, error: undefined })).then(result => {
      if (result.ok) { report("meetings", "saved"); router.refresh(); }
      else report("meetings", "failed", result.error ?? "Couldn’t save your meeting. Check your connection and try again.");
    });
  };
  // Online ministry from its sheet: shown at once, saved behind, rolled back with a message.
  const saveOnline = (platforms: string[]) => {
    const before = onlineNow;
    setOnlineNow(platforms);
    setError(null);
    void saveOnlineMinistryAction({ dateKey: data.day, platforms }).catch(() => ({ ok: false as const, error: "Couldn’t save that. Check your connection and try again." })).then(result => {
      if (result.ok) router.refresh();
      else { setOnlineNow(before); setError(result.error); }
    });
  };
  const openShare = () => { setShareMounted(true); setOpen("share"); };
  // Hearing the word, ticked in one tap when it was heard somewhere else: shown at once, rolled back with a message.
  const markHeard = (mark: TeachingMark, listened: boolean) => {
    const before = heardNow;
    setHeardNow(listened);
    setError(null);
    const save = async () => {
      if (mark.kind === "day") {
        const response = await fetch(`/api/sogp/course/day/${mark.dayNumber}/progress`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signal: "audio", done: listened }) });
        return response.ok ? null : "Couldn’t save that. Check your connection and try again.";
      }
      // A plan day's episodes, one after another, each at the plan's latest revision.
      let revision = mark.revision;
      for (const episodeGuid of mark.guids) {
        const result = await setSogpListenedAction({ episodeGuid, listened, expectedRevision: revision });
        if (!result.ok) return result.error;
        revision = result.value.revision;
      }
      return null;
    };
    void save().catch(() => "Couldn’t save that. Check your connection and try again.").then(problem => {
      if (problem) { setHeardNow(before); setError(problem); }
      else router.refresh();
    });
  };
  // One of today's episodes, when following new ones. Saves run in turn, each at the latest revision.
  const markListen = (item: HomeListen, listened: boolean) => {
    setListensNow(now => ({ ...now, [item.href]: listened }));
    setListensSaving(count => count + 1);
    setError(null);
    const run = async () => {
      let problem: string | null = null;
      try {
        for (const episodeGuid of item.mark.guids) {
          const result = await setSogpListenedAction({ episodeGuid, listened, expectedRevision: Math.max(item.mark.revision, saves.current.revision) });
          if (!result.ok) { problem = result.error; break; }
          saves.current.revision = result.value.revision;
        }
      } catch { problem = "Couldn’t save that. Check your connection and try again."; }
      if (problem) { setListensNow(now => ({ ...now, [item.href]: !listened })); setError(problem); }
      setListensSaving(count => count - 1);
      router.refresh();
    };
    saves.current.queue = saves.current.queue.then(run);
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
    else if (sheet === "meetings") setOpen("meeting");
    else if (sheet === "evangelism" || sheet === "discipleship") setOpen(sheet);
    else if (sheet === "share") { setShareMounted(true); setOpen("share"); }
  };

  /** The right-hand control, and any steps folding open under the row. */
  const parts = (task: HomeTask): { control: React.ReactNode; onWords?: () => void; steps?: [number, number]; subs?: React.ReactNode } => {
    const busy = reporting.loading === `${task.key}-${data.day}`;
    const sheet = (kind: ControlKind) => ({ control: <Control kind={kind} label={task.action.label} disabled={busy} onClick={() => act(task)} />, onWords: () => act(task) });
    if (task.key === "prayer" && task.watches) {
      const open = Boolean(unfolded.prayer);
      return { control: <Control kind="more" label={open ? "Hide the watches" : "Show the watches"} expanded={open} onClick={() => flip("prayer")} />, onWords: () => flip("prayer"),
        subs: <>
          <Watches key={(month?.devotion?.[data.day]?.prayerWatch ?? []).join(",")} dateKey={data.day} kept={task.watches} onChange={setWatchesNow} onError={setError} />
          <li><button type="button" className={rows.subLink} disabled={busy} onClick={() => act(task)}>{busy ? "Opening…" : "Another time"}</button></li>
        </> };
    }
    // Online ministry is a plus like the other ministry parts (user, 16 December 2026: Yes or No is for My
    // reports): it opens where you shared, with Share what you learnt in the sheet. Someone who doesn't report
    // has Share what you learnt alone.
    if (task.key === "online") {
      if (!task.platforms) return { control: <Control kind="share" label="Share what you learnt" onClick={openShare} />, onWords: openShare };
      const report = () => { setError(null); setOpen("online"); };
      return { control: <Control kind={task.done ? "done" : "plus"} label="Report where you shared" onClick={report} />, onWords: report };
    }
    // Following new episodes (user, 27 December 2026): the new one and any past one, each played and ticked apart.
    if (task.listens?.length) {
      const open = Boolean(unfolded.teaching);
      return { control: <Control kind="more" label={open ? "Hide today’s episodes" : "Show today’s episodes"} expanded={open} onClick={() => flip("teaching")} />, onWords: () => flip("teaching"),
        subs: task.listens.map((item, index) => <li key={item.href} className={rows.sub}>
          <span>{item.title}<small>{item.line}</small></span>
          <div className={rows.pair}>
            <Control kind="play" label={`Listen to ${item.title}`} href={item.href} tour={index ? undefined : "home-learning"} />
            <Control kind={item.listened ? "done" : "check"} label={item.listened ? `Listened to ${item.title}` : `Mark ${item.title} as listened`} onClick={() => markListen(item, !item.listened)} />
          </div>
        </li>) };
    }
    if (task.listens) return { control: <Control kind="go" label={task.action.label} href={task.action.kind === "link" ? task.action.href : undefined} tour="home-learning" /> };
    // Listen, and beside it the same tick as every other task, for a teaching heard somewhere else.
    if (task.key === "teaching" && task.heard && task.action.kind === "link") {
      const heard = task.heard;
      return { control: <span className={rows.pair}>
        <Control kind="play" label={task.action.label} href={task.action.href} tour="home-learning" />
        <Control kind={heard.listened ? "done" : "check"} label={heard.listened ? "Listened" : "Mark as listened"} onClick={() => markHeard(heard.mark, !heard.listened)} />
      </span> };
    }
    if (task.key === "bible" && task.reading) return { control: <Control kind="check" label="I’ve read it" onClick={readToday} />, onWords: () => act(task) };
    if (task.action.kind === "link") {
      const href = task.action.href;
      const kind: ControlKind = task.done ? "done" : task.key === "teaching" ? "play" : task.key === "assignment" ? "plus" : "go";
      return { control: <Control kind={kind} label={task.action.label} href={href} tour={task.key === "teaching" ? "home-learning" : undefined} /> };
    }
    return sheet(task.done ? "done" : task.key === "prayer" || task.key === "bible" ? "check" : "plus");
  };

  const row = (task: HomeTask & { number: number }) => {
    const look = FAMILY_LOOK[task.family];
    const { control, onWords, steps, subs } = parts(task);
    return <li key={task.key} className={rows.row} data-done={task.done ? "" : undefined}>
      <div className={rows.main}>
        {/* The task's number in its group's colour on a tinted tile; it stays once done (user, 12 December 2026). */}
        <span className={rows.number} style={{ background: look.tile, color: look.number }} aria-hidden="true">{task.number}</span>
        <button type="button" className={rows.words} onClick={onWords} disabled={!onWords}>
          <b>{task.title}</b><span>{task.detail}</span>
          {steps ? <span className={rows.steps} style={{ "--share": `${(steps[0] / steps[1]) * 100}%` } as CSSProperties}><i />{steps[0]}/{steps[1]}</span> : null}
        </button>
        {control}
      </div>
      {subs ? <div className={rows.fold} data-open={unfolded[task.key] ? "" : undefined} inert={!unfolded[task.key] || undefined}><div><ul className={rows.subs}>{subs}</ul></div></div> : null}
    </li>;
  };
  /** A family's pill, in its colours, with how far it has got (Tiimo). */
  const pill = (key: HomeFamily, label: string, count?: string) => {
    const look = FAMILY_LOOK[key]; const Icon = look.icon;
    return <li key={`${key}-pill`} aria-hidden="true" className={rows.pill} style={{ "--bg": look.bg, "--fg": look.fg } as CSSProperties}><Icon strokeWidth={2} />{label}{count ? <small>· {count}</small> : null}</li>;
  };

  const close = () => setOpen(null);

  return <>
    {/* The greeting and the week together, so they can share one surface. */}
    <div className={styles.hero} data-home-hero>
      <div className={styles.heading}>
        <h1 className={styles.title} data-dashboard-greeting>{name ? `Welcome, ${name}` : "Welcome"}<span>{tasksTitle(groups.done, groups.total)}</span></h1>
        <p className={styles.lead}>{tasksLead(groups.done, groups.total)}</p>
      </div>
      {month ? <WeekStrip month={month} today={groups.total ? groups.done / groups.total : 0} /> : null}
    </div>

    {/* A group link brought them in and they still have to confirm (user, 27 December 2026). */}
    {groupInvite ? <FinishJoiningRow invite={groupInvite} className="mt-4" /> : null}

    <ol className={rows.list} aria-label="Today’s tasks" data-tour="home-today">
      {groups.families.map(family => [pill(family.key, family.label, family.total ? `${family.done} of ${family.total}` : family.key === "assignment" ? "optional" : undefined), ...family.tasks.map(row)])}
    </ol>
    {reporting.error || error ? <p role="alert" className={rows.error}>{reporting.error ?? error}</p> : null}

    {reporting.sheet}
    {open === "evangelism" ? <EvangelismSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry("evangelism")} /> : null}
    {open === "discipleship" ? <DiscipleshipSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry("discipleship")} /> : null}
    {open === "meeting" ? <MeetingSheet venues={venues} ministry={null} onClose={close}
      onSave={(draft: MeetingDraft) => saveMeetings(() => saveMeetingAction({ dateKey: data.day, meeting: draft.meeting }))} /> : null}
    {open === "online" ? <OnlineMinistrySheet initial={onlineNow ?? data.tasks?.online ?? []} dayWord="today" onClose={close} onSave={saveOnline}
      onShare={tasks.find(task => task.key === "online")?.canShare ? platforms => { if (platforms.length) saveOnline(platforms); openShare(); } : undefined} /> : null}
    {shareMounted ? <SogpQueryProvider><ShareLearningProgressDialog open={open === "share"} onOpenChange={value => { if (!value) setOpen(null); }} track="sogp" /></SogpQueryProvider> : null}
  </>;
}
