"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlayIcon, PlusIcon } from "lucide-react";

import { declareDailyReport } from "@/app/(site)/dashboard/community/_actions/daily-report-actions";
import { saveMeetingAction, saveNoReasonAction, updateMeetingAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import { deleteMinistryActivity } from "@/app/(site)/dashboard/community/_actions/report-actions";
import { MEETING_LABEL, meetingLine, type NoPart } from "@/lib/community/meeting-report";
import type { NoReasons, OwnMeetingDetail } from "@/lib/db/queries/report-answers";
import { dailyCategoryStatus, type DailyReportCategory, type DailyReportDeclaration, type DailyReportStatus } from "@/lib/community/daily-report";
import { MINISTRY_FIELDS, type ActivityLine } from "@/lib/community/ministry-report";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import { teachingLabel, type MinistryEdit } from "@/lib/community/report-popups";
import { prayerSessionsLine } from "@/lib/prayer-watch-session";
import type { BibleDay, TeachingReport } from "@/lib/db/queries/report-popups";

import { ActivityCard } from "./activity-card";
import { dayHref } from "./day-picker";
import { BibleFreeSheet, BiblePlanSheet, BibleTodaySheet, PrayerWatchSheet, TeachingSheet } from "./devotion-sheets";
import { MeetingSheet, ReasonSheet, type MeetingDraft, type MeetingInitial } from "./answer-sheets";
import { DiscipleshipSheet, EvangelismSheet } from "./ministry-sheets";
import { useReportAction } from "./use-report-action";
import { OnlineMinistryRow } from "./online-ministry-row";
import { FAMILY_LOOK } from "@/components/dashboard/v3/home-look";
import { Watches } from "@/components/dashboard/v3/home-watches";
import { markTeachingHeardAction } from "@/app/(site)/dashboard/library/_actions/library-actions";
import { logPlanReadingAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { HomeFamily } from "@/lib/dashboard/home-tasks";
import styles from "./daily-report-sections.module.css";

/** What a devotion save shows before the page refreshes; undefined fields fall back to the server's data. */
type DevotionOverride = { date: string; prayer?: string[]; times?: string[]; bible?: string; teaching?: string };
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const longDate = (date: Date) => `${weekday.format(date)}, ${dayMonth.format(date)}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "12 reached · 3 saved" from an activity's stored numbers. */
function numbersLine(activity: MemberActivity) {
  const parts = MINISTRY_FIELDS
    .map(field => ({ field, value: (activity as unknown as Record<string, number | null>)[field.key] ?? 0 }))
    .filter(row => row.value > 0)
    .map(row => `${row.value} ${row.field.short.toLowerCase()}`);
  if (parts.length) return parts.join(" · ");
  return activity.kind === "outreach" && !activity.peopleCount ? "reach not counted" : plural(activity.peopleCount, "person", "people");
}

type ControlKind = "check" | "done" | "plus" | "go" | "play" | "more";
const GLYPH: Record<ControlKind, ReactNode> = { check: null, done: <CheckIcon strokeWidth={3} />, plus: <PlusIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, play: <PlayIcon />, more: <ChevronDownIcon strokeWidth={2.4} /> };
/** The one round control on a row, as on You Home: a button, a link, or a quiet tick when nothing can be done. */
function Control({ kind, label, onClick, href, expanded }: { kind: ControlKind; label: string; onClick?: () => void; href?: string; expanded?: boolean }) {
  if (href) return <Link href={href} className={rows.control} data-kind={kind} aria-label={label}><i>{GLYPH[kind]}</i></Link>;
  if (!onClick) return kind === "done" ? <span className={rows.control} data-kind="done" role="img" aria-label={label}><i>{GLYPH.done}</i></span> : null;
  return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} onClick={onClick}><i>{GLYPH[kind]}</i></button>;
}

/**
 * A report part as You Home's row (user, 12 December 2026): its number in its group's colour, the title over
 * one line, one round control; tapping the words opens its pop-up. `extra` sits under the words ("None today");
 * `children` under the whole row (saved entries with Edit and Remove).
 */
function ReportRow({ number, family, title, line, done, control, onOpen, href, extra, children, subs, unfolded }: {
  number: number; family: HomeFamily; title: string; line: string; done: boolean; control?: ReactNode; onOpen?: () => void; href?: string; extra?: ReactNode; children?: ReactNode;
  /** Steps folding open under the row, as on You Home (the watches; share and report). */
  subs?: ReactNode; unfolded?: boolean;
}) {
  const look = FAMILY_LOOK[family];
  const words = <><b>{title}</b><span>{line}</span></>;
  return <li className={rows.row} data-done={done ? "" : undefined}>
    <div className={rows.main}>
      <span className={rows.number} style={{ background: look.tile, color: look.number }} aria-hidden="true">{number}</span>
      <div className={styles.words}>
        {href ? <Link href={href} className={rows.words}>{words}</Link> : <button type="button" className={rows.words} onClick={onOpen} disabled={!onOpen}>{words}</button>}
        {extra}
      </div>
      {control}
    </div>
    {subs ? <div className={rows.fold} data-open={unfolded ? "" : undefined} inert={!unfolded || undefined}><div><ul className={rows.subs}>{subs}</ul></div></div> : null}
    {children ? <div className={styles.under}>{children}</div> : null}
  </li>;
}

/** A group's pill, as on You Home: its icon, name and how far it has got. */
function GroupPill({ family, label, note }: { family: HomeFamily; label: string; note: string }) {
  const look = FAMILY_LOOK[family], Icon = look.icon;
  return <li aria-hidden="true" className={rows.pill} style={{ "--bg": look.bg, "--fg": look.fg } as CSSProperties}><Icon strokeWidth={2} />{label}<small>· {note}</small></li>;
}

type Popup = "biblePlan" | "bibleToday" | "prayerWatch" | "teaching" | "evangelism" | "discipleship" | "meeting";
const PART_KIND = { evangelism: "outreach", discipleship: "follow_up" } as const;
const MEETING_KIND_LABEL: Record<string, string> = { teaching_meeting: MEETING_LABEL.teaching, prayer_meeting: MEETING_LABEL.prayer, outreach_meeting: MEETING_LABEL.outreach };

// Stable empty defaults, so children that compare props don't redraw for nothing.
const NO_EDITS: Record<number, MinistryEdit> = {};
const NO_CONTACTS: MinistryContact[] = [];
const NO_REASONS: NoReasons = {};
const NO_MEETING_REPORTS: OwnMeetingDetail[] = [];
const NO_VENUES: string[] = [];

/**
 * My reports as one page (Pastor, 18 October workers' meeting), in You Home's numbered rows (user,
 * 12 December 2026): each part a row under Devotion, Ministry or Natural assignment, opening its pop-up,
 * never another page; the last eight days as rings to pick from.
 * Bible reading follows a chapter-a-day plan with a one-tap Done; Teaching
 * covers SOGP and the podcast; Evangelism is broadcast or one-to-one;
 * Discipleship is ticked. Evangelism, Discipleship and Meetings are answered
 * Yes or No, and No needs a reason (Pastor, 21 October). The report sends
 * itself once every part is answered (user, 2 December 2026): no review step.
 */
export function DailyReportSections({ today, days, selected, activities, edits = NO_EDITS, pleros, devotion, declarations, meetingDetails, enabled, week = null, inline, contacts = NO_CONTACTS, noReasons = NO_REASONS, meetingReports = NO_MEETING_REPORTS, venues = NO_VENUES, bibleDay, teaching = null, popupsReady = false, assignment, online, lesson = null, preview = false }: {
  today: string; days: string[]; selected: string; activities: MemberActivity[]; pleros: ActivityLine[];
  /** Saved evangelism and discipleship reports that reopen in their pop-up, by activity id. */
  edits?: Record<number, MinistryEdit>;
  /** The day's raw Prayer Watch sessions and Bible reading, for filling them in place. */
  devotion?: { prayerWatch: string[]; prayerTimes?: string[]; bible: { chapters: number; book: string; chapter: number } | null };
  declarations: { category: string; declaration: string }[];
  meetingDetails: { activityId: number; reportingRole: string; taught: string | null; shared?: boolean; attended?: boolean; peopleBrought?: number; totalAttendance?: number | null }[];
  enabled: boolean;
  week?: Record<string, "complete" | "partial" | "missing"> | null;
  /** The pop-up forms need the reporting v3 schema; without it the ministry rows link to the step forms. */
  inline: boolean;
  contacts?: MinistryContact[];
  /** Reasons given for a No this day (migration 0075). */
  noReasons?: NoReasons;
  /** Meetings reported through the meetings pop-up: led or attended, times, numbers. */
  meetingReports?: OwnMeetingDetail[];
  /** Venues of meetings this person led before, to pick from. */
  venues?: string[];
  /** Sample data under /preview: answers and meetings show on screen only, and the other pop-ups stay shut. */
  preview?: boolean;
  /** The Bible reading plan and where it stands on this day (migration 0068). */
  bibleDay?: BibleDay;
  teaching?: TeachingReport | null;
  /** Migration 0068 is applied: plans and Teaching notes can be saved. */
  popupsReady?: boolean;
  /** Where the word was shared online this day (migration 0085); undefined hides the row. */
  online?: string[];
  /** The day's natural assignment (migration 0073), for the Other reports card; undefined hides it. */
  assignment?: { goals: number; todos: number; done: number };
  /** The day's Doctrinal teaching and quiz, for Hearing the word and Assessment as on You Home. */
  lesson?: { lessonId: number; title: string; href: string; heard: boolean; assessed: boolean } | null;
}) {
  const { run, pending, error } = useReportAction();
  const router = useRouter();
  const [popup, setPopup] = useState<Popup | null>(null);
  // Optimistic devotion (user request, 20 October): what was just saved shows at once, for this day only.
  const [override, setOverride] = useState<DevotionOverride>({ date: selected });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [heardNow, setHeardNow] = useState<{ date: string; value: boolean } | null>(null);
  // Prayer Watch opens to its watches at first, as on Home.
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({ prayer: true });
  const shown = override.date === selected ? override : { date: selected };
  const [, startSave] = useTransition();
  /** Shows the patch now, saves in the background, and puts the row back if the save fails. */
  const optimisticSave = (patch: Omit<DevotionOverride, "date">, action: () => Promise<{ ok: boolean; error?: string }>) => {
    const before = shown;
    setOverride({ ...shown, ...patch, date: selected });
    setSaveError(null);
    startSave(async () => {
      const result = await action().catch(() => ({ ok: false, error: "That couldn’t be saved. Try again." }));
      if (!result.ok) { setOverride(before); setSaveError(result.error ?? "That couldn’t be saved. Try again."); return; }
      router.refresh();
    });
  };
  const [editing, setEditing] = useState<MinistryEdit | null>(null);
  // Optimistic answers (Pastor, 21 October): a No or a meeting shows at once and rolls back if the save fails.
  const [localNo, setLocalNo] = useState<{ date: string; reasons: Partial<Record<NoPart, string | null>> }>({ date: selected, reasons: {} });
  // Saved meetings arrive with the refreshed page, so the drafts standing in for them
  // belong to the meetings list they were made against and go when it changes.
  const [draftState, setDraftState] = useState<{ source: typeof activities; list: (MeetingDraft & { id: number })[] }>({ source: activities, list: [] });
  const drafts = draftState.source === activities ? draftState.list : [];
  const setDrafts = (update: (list: (MeetingDraft & { id: number })[]) => (MeetingDraft & { id: number })[]) =>
    setDraftState(state => ({ source: activities, list: update(state.source === activities ? state.list : []) }));
  const [noSheet, setNoSheet] = useState<NoPart | null>(null);
  const close = () => setPopup(null);
  // A preview never saves, so only the meetings pop-up (which saves through the page) opens.
  const open = (next: Popup) => { if (!preview || next === "meeting") setPopup(next); };
  const writable = days.includes(selected);
  const ministry = activities.filter(activity => activity.kind === "outreach" || activity.kind === "follow_up");
  const meetings = activities.filter(activity => activity.kind !== "outreach" && activity.kind !== "follow_up");
  const reasons = localNo.date === selected ? localNo.reasons : {};
  const reasonOf = (part: NoPart) => part in reasons ? reasons[part] ?? null : noReasons[part] ?? null;
  const detailOf = (activityId: number) => meetingReports.find(row => row.activityId === activityId);
  const line = (key: ActivityLine["key"]) => pleros.find(row => row.key === key)?.detail ?? null;
  const sogpDetail = line("sogp"), podcastDetail = line("podcast");
  const teachingDone = Boolean(sogpDetail || podcastDetail || teaching || shown.teaching);
  const bibleDone = shown.bible !== undefined ? Boolean(shown.bible) : Boolean(devotion?.bible ?? line("bible"));
  const prayerLine = shown.prayer !== undefined
    ? prayerSessionsLine(shown.prayer, shown.times ?? devotion?.prayerTimes ?? [])
    : devotion?.prayerTimes?.length ? prayerSessionsLine(devotion.prayerWatch, devotion.prayerTimes) : line("prayerWatch");
  const prayerDone = Boolean(prayerLine);
  const devotionDone = [bibleDone, prayerDone, teachingDone].filter(Boolean).length;
  const declared = (key: DailyReportCategory) => (declarations.find(row => row.category === key)?.declaration ?? null) as DailyReportDeclaration | null;
  const statuses: Record<DailyReportCategory, DailyReportStatus> = {
    devotional: dailyCategoryStatus({ category: "devotional", declaration: declared("devotional"), activityCount: 0, hasDevotionalActivity: devotionDone > 0 }),
    ministry: dailyCategoryStatus({ category: "ministry", declaration: declared("ministry"), activityCount: ministry.length, hasDevotionalActivity: false }),
    meetings: dailyCategoryStatus({ category: "meetings", declaration: declared("meetings"), activityCount: meetings.length, hasDevotionalActivity: false }),
  };
  const submitted = Object.values(statuses).every(status => status !== "missing");
  // Each part is answered by something saved, a reason for No, or an older "nothing" for the day.
  const partAnswered = (part: "evangelism" | "discipleship") => ministry.some(row => row.kind === PART_KIND[part]) || Boolean(reasonOf(part)) || statuses.ministry === "nil";
  const meetingsAnswered = meetings.length > 0 || drafts.length > 0 || Boolean(reasonOf("meetings")) || statuses.meetings === "nil";
  const ministryAnswered = partAnswered("evangelism") && partAnswered("discipleship");
  const allAnswered = ministryAnswered && meetingsAnswered;

  const dayWord = selected === today ? "today" : "this day";
  const addHref = `/dashboard/community/report/new?day=${encodeURIComponent(selected)}`;

  // Sent on fill (user, 2 December 2026): once every part is answered, devotion is confirmed by
  // itself, which is all "Review and submit" used to do. Once per day, so a failure isn't retried in a loop.
  const sentFor = useRef<string | null>(null);
  useEffect(() => {
    if (!writable || !enabled || preview || !allAnswered || statuses.devotional !== "missing" || sentFor.current === selected) return;
    sentFor.current = selected;
    run(() => declareDailyReport({ dateKey: selected, category: "devotional", declaration: "confirmed" }));
  }, [writable, enabled, preview, allAnswered, statuses.devotional, selected, run]);
  /** Shows the No at once, saves it, and takes it back with a message if the save fails. */
  const answerNo = (part: NoPart, reason: string) => {
    const before = reasons;
    setLocalNo({ date: selected, reasons: { ...reasons, [part]: reason } });
    setSaveError(null);
    if (preview) return;
    startSave(async () => {
      const result = await saveNoReasonAction({ dateKey: selected, part, reason }).catch(() => ({ ok: false as const, error: "That couldn’t be saved. Try again." }));
      if (!result.ok) { setLocalNo({ date: selected, reasons: before }); setSaveError(result.error); return; }
      router.refresh();
    });
  };
  const addMeeting = (draft: MeetingDraft) => {
    const id = Date.now();
    setDrafts(list => [...list, { ...draft, id }]);
    setSaveError(null);
    if (preview) return;
    startSave(async () => {
      const result = await saveMeetingAction({ dateKey: selected, meeting: draft.meeting }).catch(() => ({ ok: false as const, error: "That couldn’t be saved. Try again." }));
      if (!result.ok) { setDrafts(list => list.filter(row => row.id !== id)); setSaveError(result.error); return; }
      router.refresh();
    });
  };
  // A saved meeting reopens with its answers (user, 2 December 2026); the row shows the change at once.
  const [editingMeeting, setEditingMeeting] = useState<{ activityId: number; initial: MeetingInitial } | null>(null);
  const [meetingEdits, setMeetingEdits] = useState<Record<number, string>>({});
  const meetingInitial = (activity: MemberActivity): MeetingInitial | null => {
    const detail = detailOf(activity.id);
    const kind = activity.kind === "teaching_meeting" ? "teaching" : activity.kind === "prayer_meeting" ? "prayer" : null;
    if (!detail || !kind) return null;
    return { kind, role: detail.role, brought: detail.peopleBrought, emphasis: activity.title ?? "", from: detail.startsAt?.slice(0, 5) ?? "", to: detail.endsAt?.slice(0, 5) ?? "", venue: activity.location ?? "", workers: detail.workers, members: detail.members, note: activity.note ?? "" };
  };
  const changeMeeting = (activityId: number, draft: MeetingDraft) => {
    setMeetingEdits(edits => ({ ...edits, [activityId]: draft.summary }));
    setSaveError(null);
    if (preview) return;
    startSave(async () => {
      const result = await updateMeetingAction({ dateKey: selected, activityId, meeting: draft.meeting }).catch(() => ({ ok: false as const, error: "That couldn’t be saved. Try again." }));
      setMeetingEdits(edits => { const next = { ...edits }; delete next[activityId]; return next; });
      if (!result.ok) { setSaveError(result.error); return; }
      router.refresh();
    });
  };
  const ministryLine = [
    ...ministry.filter(row => row.kind === "outreach").slice(0, 1).map(row => `Evangelism: ${numbersLine(row)}`),
    ...ministry.filter(row => row.kind === "follow_up").slice(0, 1).map(row => `Discipleship: ${numbersLine(row)}`),
  ].join(" · ") || null;

  // ─── Devotion rows ─────────────────────────────────────────────────────────
  const plan = bibleDay?.plan ?? null, reading = bibleDay?.reading ?? null;
  const bibleLogged = bibleDay?.logged ?? devotion?.bible ?? null;
  const bibleDetail = shown.bible ? shown.bible : bibleLogged
    ? `${plural(bibleLogged.chapters, "chapter")}, now at ${bibleLogged.book} ${bibleLogged.chapter}`
    : reading ? `${reading.label} · ${plural(reading.chapters, "chapter")}`
    : popupsReady ? "Choose a chapters-a-day plan" : "Not recorded";
  const openBible = () => open(plan && reading ? "bibleToday" : popupsReady ? "biblePlan" : "bibleToday");
  const teachingDetail = shown.teaching ?? ([sogpDetail ? `SOGP: ${sogpDetail}` : null, podcastDetail ? `podcast: ${podcastDetail}` : null].filter(Boolean).join(" · ")
    || (teaching ? `${teachingLabel(teaching.source, teaching.otherTitle)}${teaching.note ? " · note added" : ""}` : "SOGP, podcast or other"));
  const canFillDevotion = writable && Boolean(devotion);
  // Online ministry, where the word was shared online, right under Evangelism (Pastor and user, 11 December 2026). It never changes the Ministry status.

  // A replica of You Home's rows for the day on show (user, 12 December 2026): the same tasks in Home's order,
  // numbered as Home numbers them, each acting as it does there. Natural assignment is optional, never counted.
  const showOnline = online !== undefined;
  const order = ["prayer", "bible", "teaching", ...(lesson ? ["assessment"] : []), ...(showOnline ? ["online"] : []), "evangelism", "discipleship", "meetings", ...(assignment ? ["assignment"] : [])];
  const numberOf = (key: string) => order.indexOf(key) + 1;
  const onlineDone = Boolean(online?.length);
  // Hearing the word, ticked here as on Home: shown at once, saved behind, rolled back with a message.
  const heard = heardNow?.date === selected ? heardNow.value : Boolean(lesson?.heard);
  const hearingDone = teachingDone || heard;
  const devotionParts = [prayerDone, bibleDone, hearingDone, ...(lesson ? [lesson.assessed] : [])];
  const devotionCount = devotionParts.filter(Boolean).length;
  const ministryParts = [...(showOnline ? [onlineDone] : []), partAnswered("evangelism"), partAnswered("discipleship"), meetingsAnswered];
  const ministryCount = ministryParts.filter(Boolean).length;
  const reported = devotionCount + ministryCount, total = devotionParts.length + ministryParts.length;
  const markHeard = (value: boolean) => {
    if (!lesson) return;
    const before = heardNow;
    setHeardNow({ date: selected, value });
    setSaveError(null);
    if (preview) return;
    void markTeachingHeardAction({ lessonId: lesson.lessonId, heard: value }).catch(() => ({ ok: false as const, error: "Couldn’t save that. Check your connection and try again." })).then(result => {
      if (result.ok) router.refresh();
      else { setHeardNow(before); setSaveError(result.error); }
    });
  };
  // Today's planned reading, logged in one tap as on Home.
  const readPlanned = () => optimisticSave({ bible: `Read ${reading?.label ?? ""}`.trim() }, () => preview ? Promise.resolve({ ok: true }) : logPlanReadingAction({ dateKey: selected }));
  const kept = shown.prayer ?? devotion?.prayerWatch ?? [];

  /** Evangelism or discipleship: what was saved (with Edit and Remove), its No, or the question with None. */
  const partRow = (part: "evangelism" | "discipleship") => {
    const title = part === "evangelism" ? "Evangelism" : "Discipleship";
    const saved = ministry.filter(row => row.kind === PART_KIND[part]);
    const reason = reasonOf(part);
    // A preview shows the controls but never saves (open() keeps its pop-ups shut).
    const add = writable ? inline ? { onClick: () => open(part) } : { href: `${addHref}&category=ministry` } : null;
    // Done shows as done, a tick, as on You Home; adding more is a quiet link under the words (user, 12 December 2026).
    if (saved.length) return <ReportRow key={part} number={numberOf(part)} family="ministry" title={title} line={saved.map(numbersLine).join(" · ")} done
      onOpen={add && "onClick" in add ? add.onClick : undefined} control={<Control kind="done" label="Reported" />}
      extra={add ? "onClick" in add ? <button type="button" className={styles.none} onClick={add.onClick}>Add another</button> : <Link href={add.href} className={styles.none}>Add another</Link> : null}>
      <ul className={styles.saved}>{saved.map(activity => <ActivityCard key={activity.id} activity={activity} today={today} canChange={writable && !preview} onEdit={inline && edits[activity.id] ? () => setEditing(edits[activity.id]) : undefined} />)}</ul>
    </ReportRow>;
    if (reason || statuses.ministry === "nil") return <ReportRow key={part} number={numberOf(part)} family="ministry" title={title} line={reason ?? `Nothing ${dayWord}`} done
      onOpen={writable ? () => setNoSheet(part) : undefined} control={<Control kind="done" label="Nothing to report" />} />;
    if (!writable) return <ReportRow key={part} number={numberOf(part)} family="ministry" title={title} line="Not answered" done={false} />;
    return <ReportRow key={part} number={numberOf(part)} family="ministry" title={title} done={false}
      line={part === "evangelism" ? `Who heard the gospel from you ${dayWord}?` : `Who did you follow up ${dayWord}?`}
      onOpen={add && "onClick" in add ? add.onClick : undefined} control={add ? <Control kind="plus" label={part === "evangelism" ? "Add people reached" : "Add people followed up"} {...add} /> : null}
      extra={<button type="button" className={styles.none} onClick={() => setNoSheet(part)}>None {dayWord}</button>} />;
  };

  const savedMeetings = meetings.length + drafts.length;
  const meetingsLine = savedMeetings ? plural(savedMeetings, "meeting") : reasonOf("meetings") ?? (statuses.meetings === "nil" ? `Nothing ${dayWord}` : writable ? `A service or meeting you attended ${dayWord}` : "Not answered");
  const legacyMeetings = meetings.filter(activity => !detailOf(activity.id) && activity.kind !== "outreach_meeting");
  const detailedMeetings = meetings.filter(activity => detailOf(activity.id) || activity.kind === "outreach_meeting");

  return <div className={`${styles.page} ${styles.rowsPage}`}>
    <header className={styles.rowsHead}>
      <h1>My reports</h1>
      <Link href="/dashboard/community/report/history" className={styles.quiet}>History</Link>
    </header>
    <p className={styles.lead}>{selected === today ? "Today, " : ""}{longDate(new Date(`${selected}T00:00:00Z`)).replace(",", "")} · {reported} of {total} reported</p>

    {/* The last eight days as Home's week (user, 12 December 2026): each a ring of how much was reported, today solid. */}
    {week ? <nav aria-label="Choose a day" className={`${rows.week} ${styles.days}`}>
      {days.slice().reverse().map(dateKey => {
        const date = new Date(`${dateKey}T00:00:00Z`);
        const state = week[dateKey];
        const share = state === "complete" ? 1 : state === "partial" ? .5 : 0;
        return <Link key={dateKey} href={dayHref(dateKey, today)} className={`${rows.day} ${styles.day}`} data-today={dateKey === today ? "" : undefined}
          aria-current={dateKey === selected ? "page" : undefined} style={{ "--share": share } as CSSProperties} aria-label={`${longDate(date)}: ${state ?? "not reported"}`}>
          <span>{weekday.format(date).slice(0, 3)}</span><b><i>{date.getUTCDate()}</i></b>
        </Link>;
      })}
    </nav> : null}
    {!writable ? <p className={styles.meta}>This day is view only. Reports can be changed for today and the previous seven days.</p> : null}
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    {saveError ? <p role="alert" className={styles.error}>{saveError}</p> : null}

    <ol className={rows.list} aria-label={`Your reports for ${longDate(new Date(`${selected}T00:00:00Z`))}`}>
      <GroupPill family="devotion" label="Devotion" note={`${devotionCount} of ${devotionParts.length}`} />
      {/* Prayer Watch as on Home: the three watches side by side, each ticked as it's tapped, then Another time. */}
      <ReportRow number={numberOf("prayer")} family="devotion" title="Prayer Watch" done={prayerDone}
        line={kept.length ? `${kept.length} of 3 watches kept${(shown.times ?? devotion?.prayerTimes ?? []).length ? " · and other times" : ""}` : prayerLine ? capitalise(prayerLine) : canFillDevotion ? "Tap each watch you kept" : "Not recorded"}
        onOpen={canFillDevotion ? () => setUnfolded(all => ({ ...all, prayer: !all.prayer })) : undefined}
        control={canFillDevotion ? <Control kind="more" label={unfolded.prayer ? "Hide the watches" : "Show the watches"} expanded={Boolean(unfolded.prayer)} onClick={() => setUnfolded(all => ({ ...all, prayer: !all.prayer }))} /> : prayerDone ? <Control kind="done" label="Prayer Watch recorded" /> : null}
        unfolded={Boolean(unfolded.prayer)} subs={canFillDevotion ? <>
          <Watches key={`${selected}-${(devotion?.prayerWatch ?? []).join(",")}`} dateKey={selected} kept={kept} onChange={list => setOverride({ ...shown, prayer: list, date: selected })} onError={setSaveError} />
          <li><button type="button" className={rows.subLink} onClick={() => open("prayerWatch")}>Another time</button></li>
        </> : undefined} />
      {/* Bible reading as on Home: the day's planned reading ticked in one tap; its words open the sheet. */}
      <ReportRow number={numberOf("bible")} family="devotion" title="Bible reading" done={bibleDone} line={bibleDetail}
        onOpen={canFillDevotion ? openBible : undefined}
        control={<Control kind={bibleDone ? "done" : "check"} label={bibleDone ? "Bible reading recorded" : plan && reading ? "I’ve read it" : "Report Bible reading"}
          onClick={!canFillDevotion ? undefined : !bibleDone && plan && reading ? readPlanned : openBible} />} />
      {/* Hearing the word as on Home: play, and a tick for a teaching heard somewhere else; the words open the Teaching sheet. */}
      <ReportRow number={numberOf("teaching")} family="devotion" title="Hearing the word" done={hearingDone}
        line={lesson ? heard ? `Listened · ${lesson.title}` : lesson.title : teachingDetail}
        onOpen={writable ? () => open("teaching") : undefined}
        control={lesson ? <span className={rows.pair}>
          <Control kind="play" label="Listen" href={lesson.href} />
          {writable ? <Control kind={heard ? "done" : "check"} label={heard ? "Listened" : "Mark as listened"} onClick={() => markHeard(!heard)} /> : heard ? <Control kind="done" label="Listened" /> : null}
        </span> : <Control kind={teachingDone ? "done" : "check"} label={teachingDone ? "Teaching recorded" : "Report what you heard"} onClick={writable ? () => open("teaching") : undefined} />} />
      {lesson ? <ReportRow number={numberOf("assessment")} family="devotion" title="Assessment" done={lesson.assessed}
        line={lesson.assessed ? "Answered" : `A few questions on ${selected === today ? "today’s" : "that day’s"} teaching`} href={lesson.href}
        control={<Control kind={lesson.assessed ? "done" : "go"} label={lesson.assessed ? "View your answers" : "Answer"} href={lesson.href} />} /> : null}

      <GroupPill family="ministry" label="Ministry" note={`${ministryCount} of ${ministryParts.length}`} />
      {/* Online ministry, apart from Evangelism (Pastor, 11 December 2026). It never changes the Ministry status. */}
      {showOnline ? <OnlineMinistryRow key={selected} number={numberOf("online")} dateKey={selected} saved={online!} writable={writable} dayWord={dayWord} canShare={Boolean(lesson || teachingDone)} preview={preview} /> : null}
      {partRow("evangelism")}
      {partRow("discipleship")}
      <ReportRow number={numberOf("meetings")} family="ministry" title="Meetings" done={meetingsAnswered} line={meetingsLine}
        onOpen={writable ? savedMeetings || !(reasonOf("meetings") || statuses.meetings === "nil") ? () => open("meeting") : () => setNoSheet("meetings") : undefined}
        control={meetingsAnswered ? <Control kind="done" label="Reported" /> : writable ? <Control kind="plus" label="Add a meeting" onClick={() => open("meeting")} /> : null}
        extra={!writable ? null : savedMeetings ? <button type="button" className={styles.none} onClick={() => open("meeting")}>Add another</button>
          : !(reasonOf("meetings") || statuses.meetings === "nil") ? <button type="button" className={styles.none} onClick={() => setNoSheet("meetings")}>No meeting {dayWord}</button> : null}>
        {legacyMeetings.length || detailedMeetings.length || drafts.length ? <>
          {legacyMeetings.length ? <ul className={styles.saved}>{legacyMeetings.map(activity => <ActivityCard key={activity.id} activity={activity} meetingDetails={meetingDetails.find(row => row.activityId === activity.id)} today={today} canChange={writable && !preview} />)}</ul> : null}
          {detailedMeetings.map(activity => {
            const detail = detailOf(activity.id);
            return <div key={activity.id} className={styles.meeting}>
              <span className={styles.rowCopy}>
                <span className={styles.rowTitle}>{MEETING_KIND_LABEL[activity.kind] ?? "Meeting"}{detail ? detail.role === "led" ? " · you led it" : " · you attended" : ""}</span>
                <span className={styles.rowDetail} style={{ whiteSpace: "normal" }}>{meetingEdits[activity.id] ? meetingEdits[activity.id] : detail ? meetingLine({ ...detail, brought: detail.peopleBrought, emphasis: activity.title, venue: activity.location }) : ministryLine ?? "From your ministry"}</span>
              </span>
              {writable && !preview ? <span className="flex shrink-0 gap-3.5">
                {meetingInitial(activity) ? <button type="button" className={styles.quiet} disabled={pending} onClick={() => setEditingMeeting({ activityId: activity.id, initial: meetingInitial(activity)! })}>Edit</button> : null}
                <button type="button" className={styles.quiet} disabled={pending} onClick={() => run(() => deleteMinistryActivity(activity.id))}>Remove</button>
              </span> : null}
            </div>;
          })}
          {drafts.map(draft => <div key={draft.id} className={styles.meeting}>
            <span className={styles.rowCopy}>
              <span className={styles.rowTitle}>{MEETING_LABEL[draft.kind]}{draft.kind === "outreach" ? "" : draft.led ? " · you led it" : " · you attended"}</span>
              <span className={styles.rowDetail}>{preview ? draft.summary : `Saving… ${draft.summary}`}</span>
            </span>
          </div>)}
        </> : null}
      </ReportRow>

      {/* Natural assignment (Pastor, 20 October): optional, never part of the daily report. */}
      {assignment ? <>
        <GroupPill family="assignment" label="Natural assignment" note="optional" />
        <ReportRow number={numberOf("assignment")} family="assignment" title="Natural assignment" done={assignment.goals > 0}
          href={`/dashboard/community/report/assignment${selected === today ? "" : `?day=${selected}`}`}
          line={assignment.goals ? `${assignment.goals === 1 ? "1 goal" : `${assignment.goals} goals`} · ${assignment.done} of ${assignment.todos} to-dos done` : "Your goals, to-dos and deadlines for the day"}
          control={<Control kind={assignment.goals ? "done" : "plus"} label="Open your natural assignment" href={`/dashboard/community/report/assignment${selected === today ? "" : `?day=${selected}`}`} />} />
      </> : null}
    </ol>

    {writable ? <p className={styles.meta}>You can report up to 7 days back.</p> : null}

    {writable && enabled && submitted ? <p className={styles.sent}><CheckIcon className="size-4" strokeWidth={2.5} aria-hidden="true" />Sent to your oversight for {dayWord}. Anything you add or change goes with it.</p> : null}

    {popup === "biblePlan" ? <BiblePlanSheet dateKey={selected} plan={plan} from={reading?.start} onClose={close} /> : null}
    {popup === "bibleToday" ? plan && reading && bibleDay
      ? <BibleTodaySheet dateKey={selected} day={{ ...bibleDay, plan, reading }} onClose={close} onChangePlan={() => open("biblePlan")} onOptimistic={optimisticSave} />
      : <BibleFreeSheet dateKey={selected} initial={bibleLogged} onClose={close} /> : null}
    {popup === "prayerWatch" ? <PrayerWatchSheet dateKey={selected} attended={shown.prayer ?? devotion?.prayerWatch ?? []} times={shown.times ?? devotion?.prayerTimes ?? []} onClose={close} onChange={(sessions, times) => setOverride({ ...shown, prayer: sessions, times, date: selected })} /> : null}
    {popup === "teaching" ? <TeachingSheet dateKey={selected} sogp={sogpDetail} podcast={podcastDetail} report={teaching} available={popupsReady} onClose={close} onOptimistic={optimisticSave} /> : null}
    {popup === "evangelism" ? <EvangelismSheet dateKey={selected} contacts={contacts} onClose={close} /> : null}
    {popup === "discipleship" ? <DiscipleshipSheet dateKey={selected} contacts={contacts} onClose={close} /> : null}
    {editing?.kind === "outreach" ? <EvangelismSheet key={editing.activityId} dateKey={selected} contacts={contacts} initial={editing} onClose={() => setEditing(null)} /> : null}
    {editing?.kind === "follow_up" ? <DiscipleshipSheet key={editing.activityId} dateKey={selected} contacts={contacts} initial={editing} onClose={() => setEditing(null)} /> : null}
    {popup === "meeting" ? <MeetingSheet venues={venues} ministry={ministryLine} onSave={addMeeting} onClose={close} /> : null}
    {editingMeeting ? <MeetingSheet key={editingMeeting.activityId} venues={venues} ministry={ministryLine} initial={editingMeeting.initial} onSave={draft => changeMeeting(editingMeeting.activityId, draft)} onClose={() => setEditingMeeting(null)} /> : null}
    {noSheet ? <ReasonSheet key={noSheet} part={noSheet} initial={reasonOf(noSheet) ?? undefined} onSave={reason => answerNo(noSheet, reason)}
      onYes={() => { const part = noSheet; setNoSheet(null); open(part === "meetings" ? "meeting" : part); }} onClose={() => setNoSheet(null)} /> : null}

  </div>;
}
