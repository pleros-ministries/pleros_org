"use client";

import { useState } from "react";
import { BookOpenIcon, ChevronRightIcon, HandHeartIcon, MegaphoneIcon, PlusIcon, Share2Icon } from "lucide-react";

import {
  ATTENDANCE_MAX, BROUGHT_MAX, EMPHASIS_MAX, MEETING_LABEL, MEETING_NOTE_MAX, NO_REASON_MAX, NO_REASON_MIN, VENUE_MAX,
  durationLabel, meetingLine, meetingMinutes, type MeetingKind, type NoPart,
} from "@/lib/community/meeting-report";

import { SOGP_TRACKS } from "@/lib/sogp/curriculum";

import { ReportSheet, Segmented, Stepper, sheetStyles as sheet } from "./report-sheet";
import styles from "./daily-report-sections.module.css";

/**
 * My reports answered Yes or No (Pastor, 21 October): the row, the reason a
 * No needs, and the meeting pop-up. The sheets hand their answer to the page,
 * which shows it at once and rolls it back with a message if the save fails.
 */

/** No and Yes side by side, before the part is answered. */
export function YesNoRow({ title, question, disabled, onNo, onYes }: { title: string; question: string; disabled?: boolean; onNo: () => void; onYes: () => void }) {
  return <div className={styles.row}>
    <span className={styles.rowCopy} style={{ padding: "8px 0 8px 14px" }}><span className={styles.rowTitle}>{title}</span><span className={styles.rowDetail}>{question}</span></span>
    <span className="mr-3.5 flex shrink-0 gap-1.5" role="group" aria-label={title}>
      <button type="button" className={styles.quick} style={{ borderColor: "var(--color-line)", color: "var(--color-text-strong)" }} disabled={disabled} onClick={onNo}>No</button>
      <button type="button" className={styles.quick} disabled={disabled} onClick={onYes}>Yes</button>
    </span>
  </div>;
}

/** An answered No: the reason, and a tap to change it. */
export function NoRow({ title, reason, onOpen }: { title: string; reason: string; onOpen?: () => void }) {
  return <div className={styles.row}>
    <button type="button" className={styles.rowButton} onClick={onOpen} disabled={!onOpen}>
      <span className={styles.tick} aria-hidden="true" />
      <span className={styles.rowCopy}><span className={styles.rowTitle}>{title}: No</span><span className={styles.rowDetail}>{reason}</span></span>
      {onOpen ? <ChevronRightIcon className={styles.chev} aria-hidden="true" /> : null}
    </button>
  </div>;
}

/** "today", or "this day" when reporting an earlier day (14 December 2026: a past day read "no meeting today"). */
type DayWord = "today" | "this day";
const noMeeting = (dayWord: DayWord) => `There was no meeting ${dayWord === "today" ? "today" : "that day"}`;
const noTitle = (part: NoPart, dayWord: DayWord) => ({ evangelism: `Why no evangelism ${dayWord}?`, discipleship: `Why no discipleship ${dayWord}?`, meetings: `Why no meeting ${dayWord}?`, online: `Why no online ministry ${dayWord}?` })[part];
const noExamples = (part: NoPart, dayWord: DayWord) => ({
  // Plain reasons (Pastor, 22 October; user, 23 October). The most likely comes first, and discipleship offers
  // an honest "Failed to engage" ahead of health and travel (Pastor, 14 December 2026).
  evangelism: ["Not my outreach day", "Health reasons", "Travel reasons"],
  discipleship: ["Failed to engage in discipleship", "Health reasons", "Travel reasons"],
  meetings: [noMeeting(dayWord), "I couldn’t attend"],
  online: ["Failed to engage in online ministry", "Health reasons"],
})[part];

/** Says what to write, in the person's own words (user, 23 October). */
const noPlaceholder = (part: NoPart, dayWord: DayWord) => ({
  evangelism: `In a few words, what kept you from evangelism ${dayWord}?`,
  discipleship: `In a few words, what kept you from discipling someone ${dayWord}?`,
  meetings: `In a few words, why no meeting ${dayWord}?`,
  online: `In a few words, what kept you from sharing the word online ${dayWord}?`,
})[part];

/** A saved reason as it reads on the day shown: the "no meeting today" preset says "that day" looking back. */
export function reasonForDay(reason: string, dayWord: string) {
  return dayWord !== "today" && reason === noMeeting("today") ? noMeeting("this day") : reason;
}

/**
 * Share what you learnt, offered inside a sheet (Online ministry, user, 16 December 2026): a soft blue card
 * with a share chip, so it stands apart from the reason field above it.
 */
export function ShareChoice({ dayWord, onClick }: { dayWord: DayWord; onClick: () => void }) {
  return <button type="button" className={`${sheet.disclosure} ${sheet.shareChoice}`} onClick={onClick}>
    <span className={sheet.shareIcon} aria-hidden="true"><Share2Icon className="size-4" strokeWidth={2.2} /></span>
    <span className={sheet.lineCopy}><span className={sheet.lineTitle}>Share what you learnt</span><span className={sheet.hint}>A card or a short video from {dayWord === "today" ? "today" : "that day"}</span></span>
    <ChevronRightIcon className="size-4" aria-hidden="true" />
  </button>;
}

/**
 * A No needs a reason. `onYes` takes the No back and opens the Yes pop-up instead. `onShare` offers Share
 * what you learnt under the reason (Online ministry: a No can still share, user, 16 December 2026); it gets
 * the reason when one is ready, so it can be saved on the way.
 */
export function ReasonSheet({ part, initial, dayWord = "today", onSave, onYes, onShare, onClose }: {
  part: NoPart; initial?: string; dayWord?: DayWord;
  onSave: (reason: string) => void;
  onYes?: () => void; onShare?: (reason: string | null) => void; onClose: () => void;
}) {
  const [reason, setReason] = useState(initial ?? "");
  const ready = reason.trim().length >= NO_REASON_MIN;
  return <ReportSheet title={noTitle(part, dayWord)} subtitle="A short reason is needed to save." onClose={onClose}
    footer={close => <button type="button" className={sheet.primary} disabled={!ready} onClick={() => { onSave(reason.trim()); close(); }}>Save</button>}>
    {() => <>
      <div className={sheet.chips}>{noExamples(part, dayWord).map(example => <button key={example} type="button" className={sheet.chip} aria-pressed={reason === example} onClick={() => setReason(example)}>{example}</button>)}</div>
      <label className={sheet.field}><span className={sheet.label}>Reason</span>
        <textarea className={sheet.textarea} maxLength={NO_REASON_MAX} value={reason} onChange={event => setReason(event.target.value)} placeholder={noPlaceholder(part, dayWord)} />
      </label>
      {onShare ? <ShareChoice dayWord={dayWord} onClick={() => onShare(ready ? reason.trim() : null)} /> : null}
      {onYes ? <button type="button" className={sheet.quiet} style={{ justifySelf: "start" }} onClick={onYes}>Change to Yes</button> : null}
    </>}
  </ReportSheet>;
}

/** Pick a venue used before, or type one; someone who has never entered one just types. */
function VenuePicker({ venues, value, onChange }: { venues: string[]; value: string; onChange: (venue: string) => void }) {
  const [other, setOther] = useState(false);
  const typing = !venues.length || other || (value !== "" && !venues.includes(value));
  return <div className={sheet.field}><span className={sheet.label}>Venue</span>
    {venues.length ? <div className={sheet.chips}>
      {venues.map(venue => <button key={venue} type="button" className={sheet.chip} aria-pressed={!typing && value === venue} onClick={() => { setOther(false); onChange(venue); }}>{venue}</button>)}
      <button type="button" className={`${sheet.chip} ${sheet.chipAdd}`} aria-pressed={typing && venues.length > 0} onClick={() => { setOther(true); onChange(""); }}><PlusIcon className="size-3.5" aria-hidden="true" />Somewhere else</button>
    </div> : null}
    {typing ? <input className={sheet.input} maxLength={VENUE_MAX} value={value} onChange={event => onChange(event.target.value)} placeholder="For example, church hall or online" aria-label="Venue" /> : null}
  </div>;
}

/** SOGP track titles short enough to show whole in the field on a phone. */
const SHORT_TRACKS = SOGP_TRACKS.map(track => track.title).filter(title => title.length <= 22);
const digits = (text: string) => text.replace(/\D/g, "").slice(0, String(ATTENDANCE_MAX).length);
const KIND_CHOICES = [
  ["teaching", BookOpenIcon, "#e4ebfd", "#2331ae", "A Bible study, class or teaching"],
  ["prayer", HandHeartIcon, "#f6d9de", "#7a2e45", "A prayer meeting or vigil"],
  ["outreach", MegaphoneIcon, "#dcefe3", "#1f6b45", "Taken from your Evangelism and Discipleship today"],
] as const;

/** A teaching or prayer meeting you led or attended, or an outreach meeting drawn from your ministry. */
export type MeetingDraft = { meeting: Record<string, unknown>; kind: MeetingKind; led: boolean; summary: string };
/** A saved meeting reopened to change it (user, 2 December 2026); its kind stays. */
export type MeetingInitial = { kind: Exclude<MeetingKind, "outreach">; role: "led" | "attended"; brought: number; emphasis: string; from: string; to: string; venue: string; workers: number | null; members: number | null; note: string };

export function MeetingSheet({ venues, ministry, onSave, onClose, initial }: {
  venues: string[];
  /** The day's evangelism and discipleship in a line; null when there's none. */
  ministry: string | null;
  onSave: (draft: MeetingDraft) => void;
  onClose: () => void;
  initial?: MeetingInitial;
}) {
  const [kind, setKind] = useState<MeetingKind | null>(initial?.kind ?? null);
  const [role, setRole] = useState<"led" | "attended">(initial?.role ?? "attended");
  const [brought, setBrought] = useState(initial?.brought ?? 0);
  const [emphasis, setEmphasis] = useState(initial?.emphasis ?? "");
  const [from, setFrom] = useState(initial?.from ?? "");
  const [to, setTo] = useState(initial?.to ?? "");
  const [venue, setVenue] = useState(initial?.venue ?? "");
  const [workers, setWorkers] = useState(initial?.workers != null ? String(initial.workers) : "");
  const [members, setMembers] = useState(initial?.members != null ? String(initial.members) : "");
  const [note, setNote] = useState(initial?.note ?? "");
  // An SOGP track as the example emphasis, so it reads familiar; picked once when the pop-up opens.
  const [example] = useState(() => SHORT_TRACKS[Math.floor(Math.random() * SHORT_TRACKS.length)] ?? "The Walk of Faith");

  if (!kind) return <ReportSheet title="Which meeting?" onClose={onClose}>
    {() => <div className="grid gap-2.5">
      {KIND_CHOICES.map(([key, Icon, bg, fg, text]) => <button key={key} type="button" className={sheet.kind} onClick={() => setKind(key)}>
        <span className={sheet.kindIcon} style={{ background: bg, color: fg }} aria-hidden="true"><Icon className="size-5" strokeWidth={2} /></span>
        <span><h3>{MEETING_LABEL[key]}</h3><p>{text}</p></span>
      </button>)}
    </div>}
  </ReportSheet>;

  const led = kind !== "outreach" && role === "led";
  const timed = Boolean(from && to && from !== to);
  const total = Number(workers || 0) + Number(members || 0);
  const complete = kind === "outreach" ? Boolean(ministry)
    : !led || (timed && venue.trim().length > 1 && total > 0 && (kind === "prayer" || emphasis.trim().length > 1));
  const save = (close: () => void) => {
    const meeting = kind === "outreach" ? { kind } : led
      ? { kind, role, emphasis, startsAt: from, endsAt: to, venue, workers: Number(workers || 0), members: Number(members || 0), note }
      : { kind, role, brought, note };
    const summary = kind === "outreach" ? ministry ?? "" : meetingLine(led
      ? { role: "led", emphasis: kind === "teaching" ? emphasis.trim() : null, startsAt: from, endsAt: to, venue: venue.trim(), workers: Number(workers || 0), members: Number(members || 0), brought: 0 }
      : { role: "attended", emphasis: null, startsAt: null, endsAt: null, venue: null, workers: null, members: null, brought });
    onSave({ meeting, kind, led, summary });
    close();
  };

  return <ReportSheet title={MEETING_LABEL[kind]} back={initial ? undefined : "Which meeting?"} onBack={initial ? undefined : () => setKind(null)} onClose={onClose}
    footer={close => <button type="button" className={sheet.primary} disabled={!complete} onClick={() => save(close)}>Save</button>}>
    {() => kind === "outreach" ? <>
      {ministry ? <>
        <p className={sheet.muted}>From what you reported in Ministry today:</p>
        <div className={sheet.box}><div className={sheet.line}><span className={sheet.lineCopy}><span className={sheet.lineTitle}>Your ministry today</span><span className={sheet.lineMeta} style={{ whiteSpace: "normal" }}>{ministry}</span></span></div></div>
      </> : <p className={sheet.muted}>Answer Yes to Evangelism or Discipleship first and fill it in. An outreach meeting is drawn from them.</p>}
    </> : <>
      <Segmented label="Your part" options={[{ key: "attended", label: "I attended" }, { key: "led", label: "I led it" }]} value={role} onChange={setRole} />
      {led ? <>
        {kind === "teaching" ? <label className={sheet.field}><span className={sheet.label}>Teaching emphasis</span>
          <input className={sheet.input} maxLength={EMPHASIS_MAX} value={emphasis} onChange={event => setEmphasis(event.target.value)} placeholder={`For example, ${example}`} />
        </label> : null}
        <div className={sheet.field}>
          <div className="flex gap-2.5">
            <label className={sheet.field} style={{ flex: 1 }}><span className={sheet.label}>Started</span><input type="time" className={sheet.input} value={from} onChange={event => setFrom(event.target.value)} /></label>
            <label className={sheet.field} style={{ flex: 1 }}><span className={sheet.label}>Ended</span><input type="time" className={sheet.input} value={to} onChange={event => setTo(event.target.value)} /></label>
          </div>
          {timed ? <span className={sheet.hint} aria-live="polite">{durationLabel(meetingMinutes(from, to))}{to < from ? ", ending the next day" : ""}</span> : null}
        </div>
        <VenuePicker venues={venues} value={venue} onChange={setVenue} />
        <div className={sheet.field}><span className={sheet.label}>Who was there?</span>
          <div className="flex gap-2.5">
            <label className={sheet.field} style={{ flex: 1 }}><span className={sheet.hint}>Workers</span><input className={sheet.input} inputMode="numeric" value={workers} onChange={event => setWorkers(digits(event.target.value))} placeholder="0" /></label>
            <label className={sheet.field} style={{ flex: 1 }}><span className={sheet.hint}>Members</span><input className={sheet.input} inputMode="numeric" value={members} onChange={event => setMembers(digits(event.target.value))} placeholder="0" /></label>
          </div>
          {total ? <span className={sheet.hint} aria-live="polite">{total === 1 ? "1 person" : `${total} people`} in all</span> : null}
        </div>
      </> : <div className={sheet.field}><span className={sheet.label}>People you brought</span>
        <Stepper label="People you brought" value={brought} onChange={setBrought} max={BROUGHT_MAX} unit={["person", "people"]} />
      </div>}
      <label className={sheet.field}><span className={sheet.label}>Note <em>Optional</em></span>
        <textarea className={sheet.textarea} maxLength={MEETING_NOTE_MAX} value={note} onChange={event => setNote(event.target.value)} />
      </label>
    </>}
  </ReportSheet>;
}
