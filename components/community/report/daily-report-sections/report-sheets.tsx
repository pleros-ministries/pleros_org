"use client";

import type { NoPart } from "@/lib/community/meeting-report";
import type { MinistryEdit } from "@/lib/community/report-popups";
import type { MinistryContact } from "@/lib/community/reporting-v3";
import type { BibleDay, TeachingReport } from "@/lib/db/queries/report-popups";

import { MeetingSheet, ReasonSheet, type MeetingDraft, type MeetingInitial } from "../answer-sheets";
import { BibleFreeSheet, BiblePlanSheet, BibleTodaySheet, PrayerWatchSheet, TeachingSheet } from "../devotion-sheets";
import { DiscipleshipSheet, EvangelismSheet } from "../ministry-sheets";
import type { DevotionPatch, DevotionState, OptimisticSave, Popup } from "./model";

/** The Bible reading sheet for the day: today's planned reading, or a free entry when there's no plan. */
function BibleSheet({ selected, state, bibleDay, onClose, onOpen, optimisticSave }: {
  selected: string; state: DevotionState; bibleDay: BibleDay | undefined; onClose: () => void; onOpen: (popup: Popup) => void; optimisticSave: OptimisticSave;
}) {
  const { plan, reading } = state;
  if (plan && reading && bibleDay) return <BibleTodaySheet dateKey={selected} day={{ ...bibleDay, plan, reading }} onClose={onClose} onChangePlan={() => onOpen("biblePlan")} onOptimistic={optimisticSave} />;
  return <BibleFreeSheet dateKey={selected} initial={state.bibleLogged} onClose={onClose} />;
}

/** The devotion pop-ups: Bible reading, its plan, another Prayer Watch time and the Teaching. */
export function DevotionSheets({ popup, selected, state, bibleDay, teaching, popupsReady, onClose, onOpen, optimisticSave, patchShown }: {
  popup: Popup | null; selected: string; state: DevotionState; bibleDay: BibleDay | undefined; teaching: TeachingReport | null; popupsReady: boolean;
  onClose: () => void; onOpen: (popup: Popup) => void; optimisticSave: OptimisticSave; patchShown: (patch: DevotionPatch) => void;
}) {
  return <>
    {popup === "biblePlan" ? <BiblePlanSheet dateKey={selected} plan={state.plan} from={state.reading?.start} onClose={onClose} /> : null}
    {popup === "bibleToday" ? <BibleSheet selected={selected} state={state} bibleDay={bibleDay} onClose={onClose} onOpen={onOpen} optimisticSave={optimisticSave} /> : null}
    {popup === "prayerWatch" ? <PrayerWatchSheet dateKey={selected} attended={state.kept} times={state.otherTimes} onClose={onClose} onChange={(sessions, times) => patchShown({ prayer: sessions, times })} /> : null}
    {popup === "teaching" ? <TeachingSheet dateKey={selected} sogp={state.sogpDetail} podcast={state.podcastDetail} report={teaching} available={popupsReady} onClose={onClose} onOptimistic={optimisticSave} /> : null}
  </>;
}

/** The evangelism and discipleship pop-ups, new or reopened to change a saved report. */
export function MinistrySheets({ popup, selected, contacts, editing, onClose, onCloseEdit }: {
  popup: Popup | null; selected: string; contacts: MinistryContact[]; editing: MinistryEdit | null; onClose: () => void; onCloseEdit: () => void;
}) {
  return <>
    {popup === "evangelism" ? <EvangelismSheet dateKey={selected} contacts={contacts} onClose={onClose} /> : null}
    {popup === "discipleship" ? <DiscipleshipSheet dateKey={selected} contacts={contacts} onClose={onClose} /> : null}
    {editing?.kind === "outreach" ? <EvangelismSheet key={editing.activityId} dateKey={selected} contacts={contacts} initial={editing} onClose={onCloseEdit} /> : null}
    {editing?.kind === "follow_up" ? <DiscipleshipSheet key={editing.activityId} dateKey={selected} contacts={contacts} initial={editing} onClose={onCloseEdit} /> : null}
  </>;
}

/** The meetings pop-up, new or reopened, and the short reason sheet for a None. */
export function AnswerSheets({ popup, venues, ministryLine, editingMeeting, noSheet, reasons, dayWord, onClose, onAddMeeting, onChangeMeeting, onCloseMeeting, onAnswerNo, onYes, onCloseNo }: {
  popup: Popup | null; venues: string[]; ministryLine: string | null;
  editingMeeting: { activityId: number; initial: MeetingInitial } | null;
  noSheet: Exclude<NoPart, "online"> | null; reasons: Record<NoPart, string | null>; dayWord: "today" | "this day";
  onClose: () => void; onAddMeeting: (draft: MeetingDraft) => void; onChangeMeeting: (activityId: number, draft: MeetingDraft) => void; onCloseMeeting: () => void;
  onAnswerNo: (part: NoPart, reason: string) => void; onYes: (part: Exclude<NoPart, "online">) => void; onCloseNo: () => void;
}) {
  return <>
    {popup === "meeting" ? <MeetingSheet venues={venues} ministry={ministryLine} onSave={onAddMeeting} onClose={onClose} /> : null}
    {editingMeeting ? <MeetingSheet key={editingMeeting.activityId} venues={venues} ministry={ministryLine} initial={editingMeeting.initial} onSave={draft => onChangeMeeting(editingMeeting.activityId, draft)} onClose={onCloseMeeting} /> : null}
    {noSheet ? <ReasonSheet key={noSheet} part={noSheet} dayWord={dayWord} initial={reasons[noSheet] ?? undefined} onSave={reason => onAnswerNo(noSheet, reason)}
      onYes={() => onYes(noSheet)} onClose={onCloseNo} /> : null}
  </>;
}
