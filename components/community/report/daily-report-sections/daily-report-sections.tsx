"use client";

import { useState } from "react";

import { declareDailyReport } from "@/app/(site)/dashboard/community/_actions/daily-report-actions";
import { deleteMinistryActivity } from "@/app/(site)/dashboard/community/_actions/report-actions";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { NoPart } from "@/lib/community/meeting-report";
import type { MinistryEdit } from "@/lib/community/report-popups";

import type { MeetingInitial } from "../answer-sheets";
import styles from "../daily-report-sections.module.css";
import { useReportAction } from "../use-report-action";
import { AssignmentRows } from "./assignment-rows";
import { DevotionGroup } from "./devotion-rows";
import { MinistryGroup } from "./ministry-group";
import {
  answersState, devotionState, longDate, ministryLineOf, popupForPart, taskCounts, taskNumbers, utcDate, weekday, withDefaults,
  type DailyReportSectionsProps, type Popup,
} from "./model";
import { DayRings, ReportFoot, ReportHead, ReportNotices } from "./report-head";
import { AnswerSheets, DevotionSheets, MinistrySheets } from "./report-sheets";
import { useAnswerSaves } from "./use-answer-saves";
import { useDevotionSaves } from "./use-devotion-saves";

/** The parts Submit waits on, named as their rows are. */
const PART_TITLE = { online: "Online ministry", evangelism: "Evangelism", discipleship: "Discipleship", meetings: "Meetings" } as const;

/**
 * My reports as one page (Pastor, 18 October workers' meeting), in You Home's numbered rows (user,
 * 12 December 2026): each part a row under Devotion, Ministry or Natural assignment, opening its pop-up,
 * never another page; the last eight days as rings to pick from.
 * Bible reading follows a chapter-a-day plan with a one-tap Done; Teaching
 * covers SOGP and the podcast; Evangelism is broadcast or one-to-one;
 * Discipleship is ticked. Online ministry, Evangelism, Discipleship and Meetings
 * are answered Yes or No, and No needs a reason (Pastor, 21 October; Online
 * ministry, user, 16 December 2026). Once every part is
 * answered the person submits it themselves (Pastor, 15 December 2026: sending
 * itself made it flaky); no review step (user, 2 December 2026).
 *
 * A replica of You Home's rows for the day on show (user, 12 December 2026): the same tasks in Home's order,
 * numbered as Home numbers them, each acting as it does there. Natural assignment is optional, never counted.
 */
export function DailyReportSections(props: DailyReportSectionsProps) {
  const { today, days, selected, activities, edits, pleros, devotion, declarations, meetingDetails, enabled, week, inline, contacts, noReasons, meetingReports, venues, bibleDay, teaching, popupsReady, assignment, online, lesson, preview } = withDefaults(props);
  const { run, pending, error } = useReportAction();
  const [popup, setPopup] = useState<Popup | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Prayer Watch opens to its watches at first, as on Home.
  const [prayerOpen, setPrayerOpen] = useState(true);
  const [editing, setEditing] = useState<MinistryEdit | null>(null);
  const [editingMeeting, setEditingMeeting] = useState<{ activityId: number; initial: MeetingInitial } | null>(null);
  // Online ministry keeps its own No sheet.
  const [noSheet, setNoSheet] = useState<Exclude<NoPart, "online"> | null>(null);
  const { shown, patchShown, optimisticSave, readPlanned, heard, heardCounts, markHeard } = useDevotionSaves({ selected, lesson, preview, setSaveError });
  const { reasonOf, answerNo, drafts, addMeeting, meetingEdits, changeMeeting } = useAnswerSaves({ selected, activities, noReasons, preview, setSaveError });

  const close = () => setPopup(null);
  // A preview never saves, so only the meetings pop-up (which saves through the page) opens.
  const open = (next: Popup) => { if (!preview || next === "meeting") setPopup(next); };
  const writable = days.includes(selected);
  const dayWord = selected === today ? "today" as const : "this day" as const;
  const reasons = { evangelism: reasonOf("evangelism"), discipleship: reasonOf("discipleship"), meetings: reasonOf("meetings"), online: reasonOf("online") };
  // Online ministry keeps its own answers; the page hears when it's answered, for the counts and Submit.
  const [onlineNow, setOnlineNow] = useState<{ date: string; answered: boolean } | null>(null);
  const onlineAnswered = online === undefined ? undefined : onlineNow?.date === selected ? onlineNow.answered : online.length > 0 || Boolean(reasons.online);

  const devotionNow = devotionState({ pleros, devotion, teaching, shown, bibleDay, popupsReady });
  const { ministry, meetings, statuses, answered, submitted, allAnswered } = answersState({
    activities, declarations, devotionActive: [devotionNow.bibleDone, devotionNow.prayerDone, devotionNow.teachingDone].some(Boolean), reasonOf, drafts,
  });
  // Submitting is the person's own act (Pastor, 15 December 2026); it shows at once and rolls back if the save fails.
  const [submittedNow, setSubmittedNow] = useState<string | null>(null);
  const isSubmitted = submitted || submittedNow === selected;
  const answeredNow = { ...answered, online: onlineAnswered ?? true };
  const unanswered = (["online", "evangelism", "discipleship", "meetings"] as const).filter(part => !answeredNow[part]).map(part => PART_TITLE[part]);
  const submit = () => {
    setSubmittedNow(selected);
    if (preview) return;
    run(async () => {
      const result = await declareDailyReport({ dateKey: selected, category: "devotional", declaration: "confirmed" }).catch(() => null);
      if (!result?.ok) setSubmittedNow(null);
      return result ?? { ok: false as const, error: "Couldn’t submit that. Check your connection and try again." };
    });
  };
  const ministryLine = ministryLineOf(ministry);
  const numbers = taskNumbers({ lesson: Boolean(lesson), showOnline: online !== undefined, assignment: Boolean(assignment) });
  const counts = taskCounts({ devotion: devotionNow, answered, heard: heardCounts, lesson, online: onlineAnswered });

  return <div className={`${styles.page} ${styles.rowsPage}`}>
    <ReportHead selected={selected} today={today} reported={counts.reported} total={counts.total}
      seenBy={isSubmitted || !writable ? props.seenBy : undefined} />
    {week ? <DayRings days={days} week={week} today={today} selected={selected} /> : null}
    <ReportNotices writable={writable} error={error} saveError={saveError} />

    <ol className={rows.list} aria-label={`Your reports for ${longDate(utcDate(selected))}`}>
      <DevotionGroup note={counts.devotion} numbers={numbers} selected={selected} isToday={selected === today} savedWatches={devotion?.prayerWatch ?? []}
        state={devotionNow} hearingDone={counts.hearingDone} lesson={lesson} heard={heard} writable={writable} canFill={writable && Boolean(devotion)} popupsReady={popupsReady}
        prayerOpen={prayerOpen} onTogglePrayer={() => setPrayerOpen(isOpen => !isOpen)} onPatch={patchShown} onError={setSaveError}
        onOpen={open} onReadPlanned={() => readPlanned(devotionNow.reading?.label)} onHeard={markHeard} />
      <MinistryGroup note={counts.ministry} numbers={numbers} selected={selected} today={today} dayWord={dayWord} online={online}
        onOnlineAnswered={answeredOnline => setOnlineNow({ date: selected, answered: answeredOnline })} canShare={Boolean(lesson || devotionNow.teachingDone)}
        ministry={ministry} meetings={meetings} drafts={drafts} meetingDetails={meetingDetails} meetingReports={meetingReports} meetingEdits={meetingEdits}
        ministryLine={ministryLine} edits={edits} reasons={reasons} nil={{ ministry: statuses.ministry === "nil", meetings: statuses.meetings === "nil" }}
        meetingsAnswered={answered.meetings} writable={writable} inline={inline} preview={preview} pending={pending}
        onOpen={open} onNone={setNoSheet} onEdit={setEditing} onEditMeeting={(activityId, initial) => setEditingMeeting({ activityId, initial })}
        onRemove={activityId => run(() => deleteMinistryActivity(activityId))} />
      {assignment ? <AssignmentRows number={numbers.assignment} assignment={assignment} selected={selected} today={today} /> : null}
    </ol>

    <ReportFoot writable={writable && (enabled || Boolean(preview))} submitted={isSubmitted} ready={allAnswered && answeredNow.online} unanswered={unanswered}
      dayName={selected === today ? "today’s" : `${weekday.format(utcDate(selected))}’s`} dayWord={dayWord} pending={pending} onSubmit={submit} />

    <DevotionSheets popup={popup} selected={selected} state={devotionNow} bibleDay={bibleDay} teaching={teaching} popupsReady={popupsReady}
      onClose={close} onOpen={open} optimisticSave={optimisticSave} patchShown={patchShown} />
    <MinistrySheets popup={popup} selected={selected} contacts={contacts} editing={editing} onClose={close} onCloseEdit={() => setEditing(null)} />
    <AnswerSheets popup={popup} venues={venues} ministryLine={ministryLine} editingMeeting={editingMeeting} noSheet={noSheet} reasons={reasons} dayWord={dayWord}
      onClose={close} onAddMeeting={addMeeting} onChangeMeeting={changeMeeting} onCloseMeeting={() => setEditingMeeting(null)}
      onAnswerNo={answerNo} onYes={part => { setNoSheet(null); open(popupForPart(part)); }} onCloseNo={() => setNoSheet(null)} />
  </div>;
}
