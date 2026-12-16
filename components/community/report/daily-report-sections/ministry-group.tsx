"use client";

import type { NoPart } from "@/lib/community/meeting-report";
import type { MinistryEdit } from "@/lib/community/report-popups";
import type { OwnMeetingDetail } from "@/lib/db/queries/report-answers";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import type { MeetingInitial } from "../answer-sheets";
import { OnlineMinistryRow } from "../online-ministry-row";
import { MeetingsRow } from "./meetings-row";
import { MinistryPartRow } from "./ministry-part-row";
import { PART_KIND, type DraftMeeting, type MeetingDetails, type MinistryPart, type Popup } from "./model";
import { GroupPill } from "./report-row";

/** Ministry's pill and rows: Online ministry, Evangelism, Discipleship and Meetings. */
export function MinistryGroup({ note, numbers, selected, today, dayWord, online, onOnlineAnswered, canShare, ministry, meetings, drafts, meetingDetails, meetingReports, meetingEdits, ministryLine, edits, reasons, nil, meetingsAnswered, writable, inline, preview, pending, onOpen, onNone, onEdit, onEditMeeting, onRemove }: {
  /** How far the group has got ("2 of 4"). */
  note: string; numbers: Record<string, number>; selected: string; today: string; dayWord: string;
  /** Where the word was shared online this day; undefined hides the row. */
  online: string[] | undefined; onOnlineAnswered: (answered: boolean) => void; canShare: boolean;
  ministry: MemberActivity[]; meetings: MemberActivity[]; drafts: DraftMeeting[]; meetingDetails: MeetingDetails[]; meetingReports: OwnMeetingDetail[];
  meetingEdits: Record<number, string>; ministryLine: string | null; edits: Record<number, MinistryEdit>;
  /** The reason given for each part's No, if any. */
  reasons: Record<NoPart, string | null>;
  /** An older "nothing" for the day, by category. */
  nil: { ministry: boolean; meetings: boolean };
  meetingsAnswered: boolean; writable: boolean; inline: boolean; preview: boolean; pending: boolean;
  onOpen: (popup: Popup) => void; onNone: (part: Exclude<NoPart, "online">) => void; onEdit: (edit: MinistryEdit) => void;
  onEditMeeting: (activityId: number, initial: MeetingInitial) => void; onRemove: (activityId: number) => void;
}) {
  const addHref = `/dashboard/community/report/new?day=${encodeURIComponent(selected)}`;
  const partRow = (part: MinistryPart) => <MinistryPartRow part={part} number={numbers[part]} saved={ministry.filter(row => row.kind === PART_KIND[part])}
    reason={reasons[part]} nil={nil.ministry} writable={writable} inline={inline} preview={preview} addHref={addHref} dayWord={dayWord} today={today}
    edits={edits} onAdd={onOpen} onNone={onNone} onEdit={onEdit} />;
  return <>
    <GroupPill family="ministry" label="Ministry" note={note} />
    {/* Online ministry, apart from Evangelism (Pastor, 11 December 2026), answered Yes or No as the others are
        (user, 16 December 2026). It never changes the Ministry status. */}
    {online !== undefined ? <OnlineMinistryRow key={selected} number={numbers.online} dateKey={selected} saved={online} reason={reasons.online} writable={writable}
      dayWord={dayWord} canShare={canShare} preview={preview} onAnswered={onOnlineAnswered} /> : null}
    {partRow("evangelism")}
    {partRow("discipleship")}
    <MeetingsRow number={numbers.meetings} meetings={meetings} drafts={drafts} meetingDetails={meetingDetails} meetingReports={meetingReports} meetingEdits={meetingEdits}
      ministryLine={ministryLine} reason={reasons.meetings} nil={nil.meetings} answered={meetingsAnswered}
      writable={writable} preview={preview} pending={pending} dayWord={dayWord} today={today}
      onAdd={() => onOpen("meeting")} onNone={() => onNone("meetings")} onEdit={onEditMeeting} onRemove={onRemove} />
  </>;
}
