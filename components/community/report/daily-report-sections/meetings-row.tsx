"use client";

import { MEETING_LABEL, meetingLine } from "@/lib/community/meeting-report";
import type { OwnMeetingDetail } from "@/lib/db/queries/report-answers";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import { ActivityCard } from "../activity-card";
import { reasonForDay, type MeetingInitial } from "../answer-sheets";
import styles from "../daily-report-sections.module.css";
import { MEETING_KIND_LABEL, meetingInitial, plural, type DraftMeeting, type MeetingDetails } from "./model";
import { Control, QuietAction, ReportRow } from "./report-row";

/** A meeting saved through the meetings pop-up: what it was, its line, then Edit and Remove. */
function SavedMeeting({ activity, detail, edited, ministryLine, canChange, pending, onEdit, onRemove }: {
  activity: MemberActivity; detail: OwnMeetingDetail | undefined;
  /** The new line of a change still saving. */
  edited: string | undefined;
  ministryLine: string | null; canChange: boolean; pending: boolean;
  onEdit: (activityId: number, initial: MeetingInitial) => void; onRemove: (activityId: number) => void;
}) {
  const initial = meetingInitial(activity, detail);
  const role = detail ? detail.role === "led" ? " · you led it" : " · you attended" : "";
  const line = edited ? edited : detail ? meetingLine({ ...detail, brought: detail.peopleBrought, emphasis: activity.title, venue: activity.location }) : ministryLine ?? "From your ministry";
  return <div className={styles.meeting}>
    <span className={styles.rowCopy}>
      <span className={styles.rowTitle}>{MEETING_KIND_LABEL[activity.kind] ?? "Meeting"}{role}</span>
      <span className={styles.rowDetail} style={{ whiteSpace: "normal" }}>{line}</span>
    </span>
    {canChange ? <span className="flex shrink-0 gap-3.5">
      {initial ? <button type="button" className={styles.quiet} disabled={pending} onClick={() => onEdit(activity.id, initial)}>Edit</button> : null}
      <button type="button" className={styles.quiet} disabled={pending} onClick={() => onRemove(activity.id)}>Remove</button>
    </span> : null}
  </div>;
}

/** A meeting just added, standing in until the page refreshes with it. */
function DraftMeetingEntry({ draft, preview }: { draft: DraftMeeting; preview: boolean }) {
  return <div className={styles.meeting}>
    <span className={styles.rowCopy}>
      <span className={styles.rowTitle}>{MEETING_LABEL[draft.kind]}{draft.kind === "outreach" ? "" : draft.led ? " · you led it" : " · you attended"}</span>
      <span className={styles.rowDetail}>{preview ? draft.summary : `Saving… ${draft.summary}`}</span>
    </span>
  </div>;
}

type MeetingsRowProps = {
  number: number; meetings: MemberActivity[]; drafts: DraftMeeting[]; meetingDetails: MeetingDetails[];
  /** Meetings reported through the meetings pop-up: led or attended, times, numbers. */
  meetingReports: OwnMeetingDetail[];
  meetingEdits: Record<number, string>; ministryLine: string | null;
  /** The reason given for No, if any; `nil` is an older "nothing" for the day's meetings. */
  reason: string | null; nil: boolean; answered: boolean;
  writable: boolean; preview: boolean; pending: boolean; dayWord: string; today: string;
  onAdd: () => void; onNone: () => void; onEdit: (activityId: number, initial: MeetingInitial) => void; onRemove: (activityId: number) => void;
};

/** The day's meetings under their row: older ones as activity cards, then those with details, then drafts. */
function MeetingEntries({ meetings, drafts, meetingDetails, meetingReports, meetingEdits, ministryLine, writable, preview, pending, today, onEdit, onRemove }: MeetingsRowProps) {
  const detailOf = (activityId: number) => meetingReports.find(row => row.activityId === activityId);
  const legacy = meetings.filter(activity => !detailOf(activity.id) && activity.kind !== "outreach_meeting");
  const detailed = meetings.filter(activity => detailOf(activity.id) || activity.kind === "outreach_meeting");
  const canChange = writable && !preview;
  return <>
    {legacy.length ? <ul className={styles.saved}>{legacy.map(activity => <ActivityCard key={activity.id} activity={activity} meetingDetails={meetingDetails.find(row => row.activityId === activity.id)} today={today} canChange={canChange} />)}</ul> : null}
    {detailed.map(activity => <SavedMeeting key={activity.id} activity={activity} detail={detailOf(activity.id)} edited={meetingEdits[activity.id]} ministryLine={ministryLine}
      canChange={canChange} pending={pending} onEdit={onEdit} onRemove={onRemove} />)}
    {drafts.map(draft => <DraftMeetingEntry key={draft.id} draft={draft} preview={preview} />)}
  </>;
}

function meetingsLineOf({ saved, reason, nil, writable, dayWord }: { saved: number; reason: string | null; nil: boolean; writable: boolean; dayWord: string }) {
  if (saved) return plural(saved, "meeting");
  if (reason !== null) return reasonForDay(reason, dayWord);
  if (nil) return `Nothing ${dayWord}`;
  return writable ? `A service or meeting you attended ${dayWord}` : "Not answered";
}

/** The quiet link under Meetings' words: Add another once there's one, No meeting until it's answered. */
function MeetingsExtra({ saved, declined, dayWord, onAdd, onNone }: { saved: number; declined: boolean; dayWord: string; onAdd: () => void; onNone: () => void }) {
  if (saved) return <QuietAction onClick={onAdd}>Add another</QuietAction>;
  return declined ? null : <QuietAction onClick={onNone}>No meeting {dayWord}</QuietAction>;
}

/** Meetings: what was saved (with Edit and Remove), its No, or the question with No meeting. */
export function MeetingsRow(props: MeetingsRowProps) {
  const { number, meetings, drafts, reason, nil, answered, writable, dayWord, onAdd, onNone } = props;
  const saved = meetings.length + drafts.length;
  const declined = Boolean(reason || nil);
  const control = answered ? <Control kind="done" label="Reported" /> : writable ? <Control kind="plus" label="Add a meeting" onClick={onAdd} /> : null;
  return <ReportRow number={number} family="ministry" title="Meetings" done={answered} line={meetingsLineOf({ saved, reason, nil, writable, dayWord })}
    onOpen={writable ? saved || !declined ? onAdd : onNone : undefined} control={control}
    extra={writable ? <MeetingsExtra saved={saved} declined={declined} dayWord={dayWord} onAdd={onAdd} onNone={onNone} /> : null}>
    {saved ? <MeetingEntries {...props} /> : null}
  </ReportRow>;
}
