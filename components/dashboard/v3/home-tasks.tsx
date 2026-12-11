"use client";

import Link from "next/link";
import { setSogpListenedAction } from "@/app/_actions/sogp-learning-actions";
import type { TeachingMark } from "@/lib/dashboard/home";
import { useEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { BookOpenIcon, BriefcaseIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, DoorOpenIcon, GraduationCapIcon, HandHeartIcon, HeadphonesIcon, HeartHandshakeIcon, MegaphoneIcon, PenLineIcon, PlayIcon, PlusIcon, Share2Icon, UsersIcon, type LucideIcon } from "lucide-react";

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
import { onlineLine } from "@/lib/community/online-ministry";
import { OnlineMinistrySheet } from "@/components/community/report/online-ministry-row";
import rows from "./home-rows.module.css";
import styles from "./home-tasks.module.css";

/** Each family's crisp colours and icon, for its pill and its tasks' tiles (user, 11 December 2026: no muddy pastels, no orange). */
const FAMILY_LOOK: Record<HomeFamily | "optional", { bg: string; fg: string; icon: LucideIcon }> = {
  devotion: { bg: "#e9efff", fg: "#2f5be0", icon: HandHeartIcon },
  learning: { bg: "#efeaff", fg: "#6b4fd8", icon: GraduationCapIcon },
  ministry: { bg: "#e2f3ea", fg: "#1f7a4d", icon: HeartHandshakeIcon },
  fellowship: { bg: "#fde8f1", fg: "#c23a7a", icon: UsersIcon },
  optional: { bg: "#fff1d6", fg: "#b86f00", icon: BriefcaseIcon },
};
/** Each task's own icon, on a tile in its family's colours (Tiimo). */
const TASK_ICON: Record<HomeTaskKey, LucideIcon> = {
  prayer: HandHeartIcon, bible: BookOpenIcon, teaching: HeadphonesIcon, assessment: PenLineIcon, share: Share2Icon,
  evangelism: MegaphoneIcon, discipleship: UsersIcon, meetings: DoorOpenIcon, assignment: BriefcaseIcon,
};
type ControlKind = "check" | "done" | "play" | "plus" | "more" | "go" | "share";
const GLYPH: Record<ControlKind, React.ReactNode> = { check: null, done: <CheckIcon strokeWidth={3} />, play: <PlayIcon />, plus: <PlusIcon strokeWidth={2.4} />, more: <ChevronDownIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, share: <Share2Icon strokeWidth={2.2} /> };
/** The one round control on the right of a row: a button, or a link when it goes to a page. */
function Control({ kind, label, onClick, href, expanded, disabled, tour }: { kind: ControlKind; label: string; onClick?: () => void; href?: string; expanded?: boolean; disabled?: boolean; tour?: string }) {
  const glyph = <i>{GLYPH[kind]}</i>;
  if (href) return <Link href={href} prefetch={false} className={rows.control} data-kind={kind} aria-label={label} data-tour={tour}>{glyph}</Link>;
  return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} disabled={disabled} onClick={onClick} data-tour={tour}>{glyph}</button>;
}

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
 * round days as Insight Timer's, today solid, a day with something done softly filled; an earlier
 * day opens what it held in place, with Report it where it can still be reported.
 */
function WeekStrip({ month, onReport, busy }: { month: HomeMonth; onReport: (kind: "prayer" | "bible", dateKey: string) => void; busy: string | null }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const week = weekOf(month.todayKey);
  return <>
    <div className={rows.week} role="group" aria-label="This week">
      {week.map((key, index) => {
        const later = key > month.todayKey, today = key === month.todayKey;
        const day = month.days[key];
        const some = Boolean(day?.prayer || day?.bible || day?.learning?.done);
        return <button key={key} type="button" className={rows.day} disabled={later} aria-pressed={picked === key}
          data-today={today ? "" : undefined} data-some={!later && some ? "" : undefined}
          aria-label={`${today ? "Today, " : ""}${longDay.format(new Date(`${key}T00:00:00.000Z`))}${later ? "" : some ? ", something done" : ", nothing recorded"}`}
          onClick={() => { if (picked === key) setPicked(null); else { setPicked(key); setShown(key); } }}>
          <span>{WEEKDAYS[index]}</span><b>{Number(key.slice(8))}</b>
        </button>;
      })}
    </div>
    <div className={`${rows.fold} ${rows.dayPanel}`} data-open={picked ? "" : undefined} aria-live="polite">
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
  // The three watches side by side, each one tap (user, 11 December 2026): its tick over its name and time.
  return <li className={rows.watches}>{WATCHES.map(watch => {
    const ticked = on.has(watch.id);
    return <button key={watch.id} type="button" className={rows.watch} aria-pressed={ticked} aria-label={ticked ? `${watch.label} kept` : `Tick ${watch.label}`} onClick={() => toggle(watch.id)}>
      <i aria-hidden="true">{ticked ? <CheckIcon strokeWidth={3} /> : null}</i><b>{watch.label}</b><small>{watch.time}</small>
    </button>;
  })}</li>;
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
export function HomeTasks({ data, name }: { data: DashboardHomeData; name?: string }) {
  const router = useRouter();
  const month = data.sogp?.month ?? null;
  const [shown, setShown] = useState<Partial<Record<HomeTaskKey, Shown>>>({});
  const [watchesNow, setWatchesNow] = useState<string[] | null>(null);
  const [onlineNow, setOnlineNow] = useState<string[] | null>(null);
  // Hearing the word ticked here, before the server confirms it.
  const [heardNow, setHeardNow] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The share dialog mounts the first time it opens, then stays so it can animate shut.
  const [shareMounted, setShareMounted] = useState(false);
  // Prayer Watch opens to its watches at first; Evangelism to its two halves when tapped.
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({ prayer: true });
  const flip = (key: string) => setUnfolded(all => ({ ...all, [key]: !all[key] }));
  // Fresh data from the server takes over from what was shown; saves still running stay.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setWatchesNow(null);
    setOnlineNow(null);
    setHeardNow(null);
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
      if (task.key === "teaching" && task.heard && heardNow !== null) {
        const base = task.detail.replace(/^Listened · /, "");
        return { ...task, heard: { ...task.heard, listened: heardNow }, done: heardNow && task.heard.finishes, detail: heardNow ? `Listened · ${base}` : base };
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
  const [open, setOpen] = useState<null | "evangelism" | "online" | "discipleship" | "meetings" | "meeting" | "noMeeting" | "share">(null);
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
  // Evangelism online from its sheet: shown at once, saved behind, rolled back with a message.
  const saveOnline = (platforms: string[]) => {
    const before = onlineNow;
    setOnlineNow(platforms);
    setError(null);
    void saveOnlineMinistryAction({ dateKey: data.day, platforms }).catch(() => ({ ok: false as const, error: "Couldn’t save that. Check your connection and try again." })).then(result => {
      if (result.ok) router.refresh();
      else { setOnlineNow(before); setError(result.error); }
    });
  };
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

  /** The right-hand control, and any steps folding open under the row. */
  const parts = (task: HomeTask): { control: React.ReactNode; onWords?: () => void; steps?: [number, number]; subs?: React.ReactNode } => {
    const busy = reporting.loading === `${task.key}-${data.day}`;
    const sheet = (kind: ControlKind) => ({ control: <Control kind={kind} label={task.action.label} disabled={busy} onClick={() => act(task)} />, onWords: () => act(task) });
    if (task.key === "prayer" && task.watches) {
      const open = Boolean(unfolded.prayer);
      return { control: <Control kind="more" label={open ? "Hide the watches" : "Show the watches"} expanded={open} onClick={() => flip("prayer")} />, onWords: () => flip("prayer"), steps: [task.watches.length, 3],
        subs: <>
          <Watches key={(month?.devotion?.[data.day]?.prayerWatch ?? []).join(",")} dateKey={data.day} kept={task.watches} onChange={setWatchesNow} onError={setError} />
          <li><button type="button" className={rows.subLink} disabled={busy} onClick={() => act(task)}>{busy ? "Opening…" : "Another time"}</button></li>
        </> };
    }
    // Evangelism's two halves as steps (user, 11 December 2026): in person, then online.
    if (task.key === "evangelism" && task.platforms) {
      const inPerson = shown.evangelism ? shown.evangelism.state !== "cleared" : (data.tasks?.ministry?.evangelism ?? 0) > 0;
      const online = task.platforms.length > 0;
      const open = Boolean(unfolded.evangelism);
      return { control: <Control kind="more" label={open ? "Hide in person and online" : "Show in person and online"} expanded={open} onClick={() => flip("evangelism")} />, onWords: () => flip("evangelism"),
        subs: <>
          <li className={rows.sub}><span>In person<small>{inPerson ? "Add someone else" : "Who heard the gospel from you?"}</small></span><Control kind={inPerson ? "done" : "plus"} label="In person: add people" onClick={() => act(task)} /></li>
          <li className={rows.sub}><span>Online<small>{online ? onlineLine(task.platforms) : "WhatsApp, TikTok and the rest"}</small></span><Control kind={online ? "done" : "plus"} label="Online: where you shared" onClick={() => setOpen("online")} /></li>
        </> };
    }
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
    if (task.key === "share") return sheet("share");
    return sheet(task.done ? "done" : task.key === "prayer" || task.key === "bible" ? "check" : "plus");
  };

  const row = (task: HomeTask) => {
    const look = FAMILY_LOOK[task.family ?? "optional"];
    const Icon = TASK_ICON[task.key];
    const { control, onWords, steps, subs } = parts(task);
    return <li key={task.key} className={rows.row} data-done={task.done ? "" : undefined}>
      <div className={rows.main}>
        <span className={rows.tile} style={{ background: look.bg, color: look.fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>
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
  const pill = (key: HomeFamily | "optional", label: string, count?: string) => {
    const look = FAMILY_LOOK[key]; const Icon = look.icon;
    return <li key={`${key}-pill`} aria-hidden="true" className={rows.pill} style={{ "--bg": look.bg, "--fg": look.fg } as CSSProperties}><Icon strokeWidth={2} />{label}{count ? <small>· {count}</small> : null}</li>;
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

    <ol className={rows.list} aria-label="Today’s tasks" data-tour="home-today">
      {groups.families.map(family => [pill(family.key, family.label, family.total ? `${family.done} of ${family.total}` : undefined), ...family.tasks.map(row)])}
      {groups.optional.length ? [pill("optional", "If you’d like"), ...groups.optional.map(row)] : null}
    </ol>
    {reporting.error || error ? <p role="alert" className={rows.error}>{reporting.error ?? error}</p> : null}

    {reporting.sheet}
    {open === "evangelism" ? <EvangelismSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry("evangelism")} /> : null}
    {open === "online" ? <OnlineMinistrySheet initial={onlineNow ?? data.tasks?.online ?? []} dayWord="today" onClose={close} onSave={saveOnline} /> : null}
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
