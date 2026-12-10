"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CheckIcon, ChevronRightIcon } from "lucide-react";

import { listOwnVenuesAction, saveMeetingAction, saveNoReasonAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import { listSavedReportContactsAction } from "@/app/(site)/dashboard/community/_actions/reporting-v3-actions";
import { MeetingSheet, ReasonSheet, type MeetingDraft } from "@/components/community/report/answer-sheets";
import { DiscipleshipSheet, EvangelismSheet, type MinistryReport } from "@/components/community/report/ministry-sheets";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { useDayReportSheet, type DayReportState } from "@/components/dashboard/month/day-report-sheet";
import type { DashboardHomeData } from "@/lib/dashboard/home";
import { homeHero, homeTasks, orderTasks, tasksLead, tasksTitle, type HomeTask, type HomeTaskKey } from "@/lib/dashboard/home-tasks";
import hub from "@/components/sogp/learning/learning-hub.module.css";
import { LEVEL_ART } from "@/components/sogp/learning/level-art";
import cards from "./home-cards.module.css";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import styles from "./home-tasks.module.css";

/** The title: the welcome, then how far the day has got (Pastor, 6 December 2026). */
export function TasksHeading({ name, done, total }: { name?: string; done: number; total: number }) {
  return <div className={styles.heading}>
    <h1 className={styles.title} data-dashboard-greeting>{name ? `Welcome, ${name}` : "Welcome"}<span>{tasksTitle(done, total)}</span></h1>
    <p className={styles.lead}>{tasksLead(done, total)}</p>
    <div className={styles.track} aria-hidden="true">{Array.from({ length: total }, (_, index) => <i key={index} data-on={index < done ? "" : undefined} />)}</div>
  </div>;
}

/** A report saved from a sheet, shown before the server confirms it. */
type Shown = { state: "saving" | "saved"; detail: string } | { state: "cleared" };
const DONE_DETAIL: Partial<Record<HomeTaskKey, string>> = { bible: "Read today", meetings: "Added for today", ministry: "Shared for today", prayer: "Watch kept" };

/** Each card's field and ink; the field is the colour its art was cut on (`scripts/cut-home-card-tiles.py`). */
const CARD_LOOK: Record<Exclude<HomeTaskKey, "teaching">, { field: string; ink: string }> = {
  prayer: { field: "#c7d5ed", ink: "#2331ae" },
  bible: { field: "#e8cd9a", ink: "#5c3f0c" },
  ministry: { field: "#f1ceb3", ink: "#8a4322" },
  meetings: { field: "#edc8c6", ink: "#7a2e45" },
  assignment: { field: "#cbd1e6", ink: "#3b4270" },
};

/**
 * Today's tasks on You Home, as cards (Pastor, 10 December 2026; the numbered list of
 * 6 December read soulless): the blue learning card leads, then each part of the day is its
 * own illustrated card, answered in the person's words. Every report happens in place, in the
 * same sheets as My reports, so doing it here is the report. Sheets open at once and a save
 * shows straight away (user, 9 December 2026): the card ticks, the save runs behind it, and a
 * failure rolls back with a message.
 */
export function HomeTasks({ data, name }: { data: DashboardHomeData; name?: string }) {
  const router = useRouter();
  const month = data.sogp?.month ?? null;
  const [shown, setShown] = useState<Partial<Record<HomeTaskKey, Shown>>>({});
  const [error, setError] = useState<string | null>(null);
  // Fresh data from the server takes over from what was shown; saves still running stay.
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setShown(current => Object.fromEntries(Object.entries(current).filter(([, value]) => value?.state === "saving")));
  }

  const report = (key: HomeTaskKey, state: "saving" | "saved" | "cleared" | "failed", message?: string) => {
    if (state === "failed") {
      setShown(current => { const next = { ...current }; delete next[key]; return next; });
      setError(message ?? "Couldn’t save that. Check your connection and try again.");
      return;
    }
    if (state === "saving") setError(null);
    setShown(current => ({ ...current, [key]: state === "cleared" ? { state } : { state, detail: DONE_DETAIL[key] ?? "Reported" } }));
  };
  const onDayReport = (update: DayReportState) => report(update.kind, update.state, update.state === "failed" ? update.error : undefined);
  const onMinistry: MinistryReport = update => report("ministry", update.state, update.state === "failed" ? update.error : undefined);

  const tasks = homeTasks({ day: data.day, card: data.card, today: data.sogp?.today, month, reports: data.tasks?.reports, assignment: data.tasks?.assignment, minutesNow: data.tasks?.minutesNow ?? 0 })
    .map(task => {
      const local = shown[task.key];
      if (!local) return task;
      if (local.state === "cleared") return task.done ? { ...task, done: false } : task;
      return { ...task, done: true, detail: local.detail };
    });
  const hero = homeHero({ card: data.card, today: data.sogp?.today, learning: data.learning });
  const order = orderTasks(tasks);
  const reporting = useDayReportSheet(month?.devotion, onDayReport);
  const [open, setOpen] = useState<null | "ministry" | "evangelism" | "discipleship" | "meetings" | "meeting" | "noMeeting">(null);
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

  const act = (task: HomeTask) => {
    if (task.action.kind !== "sheet") return;
    setError(null);
    if (task.action.sheet === "ministry") setOpen("ministry");
    else if (task.action.sheet === "meetings") setOpen(task.done ? "meeting" : "meetings");
    else void reporting.start(task.action.sheet, data.day);
  };

  const card = (task: HomeTask, wide = false) => {
    if (task.key === "teaching") return null;
    const label = task.action.label;
    const busy = reporting.loading === `${task.key}-${data.day}`;
    const look = CARD_LOOK[task.key];
    const style = { "--field": look.field, "--ink": look.ink, "--art-1x": `url("/assets/dashboard/home-cards/${task.key}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/home-cards/${task.key}-tile-384.webp")` } as CSSProperties;
    const inner = <>
      <span className={cards.top}>
        <span className={cards.name}>{task.title}{task.done ? <i className={cards.tick} aria-hidden="true"><CheckIcon strokeWidth={3} /></i> : null}</span>
        <span className={cards.ask}>{task.detail}</span>
      </span>
      <span className={cards.foot}><span className={cards.act}>{busy ? "Opening…" : label}</span><span className={cards.art} aria-hidden="true" /></span>
    </>;
    const shared = { className: cards.card, style, "data-done": task.done ? "" : undefined, "data-wide": wide ? "" : undefined, "aria-label": `${task.title}: ${task.detail}. ${label}` };
    return task.action.kind === "link"
      ? <Link key={task.key} href={task.action.href} prefetch={false} {...shared}>{inner}</Link>
      : <button key={task.key} type="button" disabled={busy} onClick={() => act(task)} {...shared}>{inner}</button>;
  };
  const find = (key: HomeTaskKey) => tasks.find(task => task.key === key);
  const pair = (id: string, title: string, keys: HomeTaskKey[]) => {
    const items = keys.map(find).filter((task): task is HomeTask => Boolean(task));
    if (!items.length) return null;
    return <section className={cards.section} aria-labelledby={id}>
      <div className={styles.sectionHead}><h2 id={id}>{title}</h2></div>
      <div className={cards.grid}>{items.map(task => card(task))}</div>
    </section>;
  };
  const teaching = find("teaching");
  const assignment = find("assignment");
  const art = LEVEL_ART[hero?.level ?? 1] ?? LEVEL_ART[1]!;

  const choice = (title: string, hint: string, onClick: () => void) => <button type="button" className={sheetStyles.disclosure} onClick={onClick}>
    <span className={sheetStyles.lineCopy}><span className={sheetStyles.lineTitle}>{title}</span><span className={sheetStyles.hint}>{hint}</span></span><ChevronRightIcon className="size-4" aria-hidden="true" />
  </button>;
  const close = () => setOpen(null);

  return <>
    <TasksHeading name={name} done={order.done} total={order.total} />
    {teaching && hero ? <section className={styles.section} aria-labelledby="home-teaching-heading">
      <div className={styles.sectionHead}>
        <h2 id="home-teaching-heading">{data.card?.kind === "start" ? "Your SOGP path" : "Today’s teaching"}</h2>
        {month ? <Link href="/dashboard/sogp/month" prefetch={false} className={styles.quiet}>See your month</Link> : null}
      </div>
      <div className={hub.column}>
        <div className={`${hub.card} ${cards.hero}`} style={{ "--hub-art": `url("/assets/dashboard/learning-card/${art.image}")`, "--hub-art-wide": `url("/assets/dashboard/learning-card/${art.wide}")`, "--hub-field": art.field, "--hub-ink": art.ink, "--hub-accent": art.accent } as CSSProperties}>
          <div className={hub.cardTop}><span>{hero.pill}</span></div>
          <div>
            <h2 data-dashboard-learning-title>{hero.title}</h2>
            <span className={hub.cardMeta}>{teaching.done ? `Listened today · ${hero.meta}` : hero.meta}</span>
            {hero.share !== null ? <div className={hub.meterRow}><div className={hub.meter} aria-hidden="true"><i style={{ width: `${hero.share * 100}%` }} /></div><span>{Math.round(hero.share * 100)}%</span></div> : null}
          </div>
          {teaching.action.kind === "link" ? <Link href={teaching.action.href} prefetch={false} className={hub.resume} data-tour="home-learning">
            {teaching.done ? <CheckIcon className="size-4" strokeWidth={2.5} aria-hidden="true" /> : null}{teaching.action.label}{teaching.done ? null : <ArrowRightIcon className="size-4" strokeWidth={2} aria-hidden="true" />}
          </Link> : null}
        </div>
      </div>
    </section> : null}
    <div data-tour="home-today">
      {pair("home-devotion-heading", "Your devotion", ["prayer", "bible"])}
      {pair("home-service-heading", "Your ministry and meetings", ["ministry", "meetings"])}
      {assignment ? <section className={cards.section} aria-labelledby="home-optional-heading">
        <div className={styles.sectionHead}><h2 id="home-optional-heading">If you’d like</h2></div>
        {card(assignment, true)}
      </section> : null}
    </div>
    {reporting.error || error ? <p role="alert" className={cards.error}>{reporting.error ?? error}</p> : null}
    {reporting.sheet}
    {open === "ministry" ? <ReportSheet title="Ministry" subtitle="What did you do today?" onClose={close}>
      {() => <div className={styles.choices}>
        {choice("Evangelism", "A name and a phone number", () => setOpen("evangelism"))}
        {choice("Discipleship", "A name and what you did", () => setOpen("discipleship"))}
      </div>}
    </ReportSheet> : null}
    {open === "evangelism" ? <EvangelismSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry} /> : null}
    {open === "discipleship" ? <DiscipleshipSheet dateKey={data.day} contacts={contacts} onClose={close} onReport={onMinistry} /> : null}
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
  </>;
}
