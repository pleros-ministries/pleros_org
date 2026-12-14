"use client";

import { Watches } from "@/components/dashboard/v3/home-watches";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import { bibleSheetFor, capitalise, type DevotionPatch, type DevotionState, type Lesson, type Popup } from "./model";
import { Control, GroupPill, ReportRow } from "./report-row";

function prayerLineText({ kept, otherTimes, prayerLine, canFill }: { kept: string[]; otherTimes: string[]; prayerLine: string | null; canFill: boolean }) {
  if (kept.length) return `${kept.length} of 3 watches kept${otherTimes.length ? " · and other times" : ""}`;
  if (prayerLine) return capitalise(prayerLine);
  return canFill ? "Tap each watch you kept" : "Not recorded";
}

/** Prayer Watch as on Home: the three watches side by side, each ticked as it's tapped, then Another time. */
export function PrayerWatchRow({ number, selected, saved, kept, otherTimes, prayerLine, done, canFill, unfolded, onToggle, onKept, onError, onAnotherTime }: {
  number: number; selected: string;
  /** The watches the server has for the day, which reset the ticks when they change. */
  saved: string[];
  kept: string[]; otherTimes: string[]; prayerLine: string | null; done: boolean; canFill: boolean; unfolded: boolean;
  onToggle: () => void; onKept: (kept: string[]) => void; onError: (message: string) => void; onAnotherTime: () => void;
}) {
  const control = canFill
    ? <Control kind="more" label={unfolded ? "Hide the watches" : "Show the watches"} expanded={unfolded} onClick={onToggle} />
    : done ? <Control kind="done" label="Prayer Watch recorded" /> : null;
  return <ReportRow number={number} family="devotion" title="Prayer Watch" done={done}
    line={prayerLineText({ kept, otherTimes, prayerLine, canFill })}
    onOpen={canFill ? onToggle : undefined} control={control}
    unfolded={unfolded} subs={canFill ? <>
      <Watches key={`${selected}-${saved.join(",")}`} dateKey={selected} kept={kept} onChange={onKept} onError={onError} />
      <li><button type="button" className={rows.subLink} onClick={onAnotherTime}>Another time</button></li>
    </> : undefined} />;
}

/** Bible reading as on Home: the day's planned reading ticked in one tap; its words open the sheet. */
export function BibleRow({ number, done, line, planned, canFill, onOpen, onRead }: {
  number: number; done: boolean; line: string;
  /** There's a plan with a reading for the day, so one tap logs it. */
  planned: boolean;
  canFill: boolean; onOpen: () => void; onRead: () => void;
}) {
  const label = done ? "Bible reading recorded" : planned ? "I’ve read it" : "Report Bible reading";
  const onClick = !canFill ? undefined : !done && planned ? onRead : onOpen;
  return <ReportRow number={number} family="devotion" title="Bible reading" done={done} line={line}
    onOpen={canFill ? onOpen : undefined}
    control={<Control kind={done ? "done" : "check"} label={label} onClick={onClick} />} />;
}

/** Play the day's lesson, and a tick for it heard somewhere else. */
function LessonControls({ lesson, heard, writable, onHeard }: { lesson: Lesson; heard: boolean; writable: boolean; onHeard: (value: boolean) => void }) {
  const tick = writable
    ? <Control kind={heard ? "done" : "check"} label={heard ? "Listened" : "Mark as listened"} onClick={() => onHeard(!heard)} />
    : heard ? <Control kind="done" label="Listened" /> : null;
  return <span className={rows.pair}>
    <Control kind="play" label="Listen" href={lesson.href} />
    {tick}
  </span>;
}

/** Hearing the word as on Home: play, and a tick for a teaching heard somewhere else; the words open the Teaching sheet. */
export function HearingRow({ number, lesson, heard, done, teachingDone, teachingDetail, writable, onOpen, onHeard }: {
  number: number; lesson: Lesson | null; heard: boolean; done: boolean; teachingDone: boolean; teachingDetail: string; writable: boolean;
  onOpen: () => void; onHeard: (value: boolean) => void;
}) {
  const line = !lesson ? teachingDetail : heard ? `Listened · ${lesson.title}` : lesson.title;
  const control = lesson
    ? <LessonControls lesson={lesson} heard={heard} writable={writable} onHeard={onHeard} />
    : <Control kind={teachingDone ? "done" : "check"} label={teachingDone ? "Teaching recorded" : "Report what you heard"} onClick={writable ? onOpen : undefined} />;
  return <ReportRow number={number} family="devotion" title="Hearing the word" done={done} line={line}
    onOpen={writable ? onOpen : undefined} control={control} />;
}

/** The day's quiz, opening the lesson. */
export function AssessmentRow({ number, lesson, isToday }: { number: number; lesson: Lesson; isToday: boolean }) {
  return <ReportRow number={number} family="devotion" title="Assessment" done={lesson.assessed}
    line={lesson.assessed ? "Answered" : `A few questions on ${isToday ? "today’s" : "that day’s"} teaching`} href={lesson.href}
    control={<Control kind={lesson.assessed ? "done" : "go"} label={lesson.assessed ? "View your answers" : "Answer"} href={lesson.href} />} />;
}

/** Devotion's pill and rows: Prayer Watch, Bible reading, Hearing the word and, on the Doctrinal path, Assessment. */
export function DevotionGroup({ note, numbers, selected, isToday, savedWatches, state, hearingDone, lesson, heard, writable, canFill, popupsReady, prayerOpen, onTogglePrayer, onPatch, onError, onOpen, onReadPlanned, onHeard }: {
  /** How far the group has got ("2 of 4"). */
  note: string; numbers: Record<string, number>; selected: string; isToday: boolean;
  /** The watches the server has for the day. */
  savedWatches: string[];
  state: DevotionState; hearingDone: boolean; lesson: Lesson | null; heard: boolean; writable: boolean; canFill: boolean; popupsReady: boolean; prayerOpen: boolean;
  onTogglePrayer: () => void; onPatch: (patch: DevotionPatch) => void; onError: (message: string) => void;
  onOpen: (popup: Popup) => void; onReadPlanned: () => void; onHeard: (value: boolean) => void;
}) {
  const planned = Boolean(state.plan && state.reading);
  const openBible = () => onOpen(bibleSheetFor(planned, popupsReady));
  return <>
    <GroupPill family="devotion" label="Devotion" note={note} />
    <PrayerWatchRow number={numbers.prayer} selected={selected} saved={savedWatches} kept={state.kept} otherTimes={state.otherTimes}
      prayerLine={state.prayerLine} done={state.prayerDone} canFill={canFill} unfolded={prayerOpen} onToggle={onTogglePrayer}
      onKept={list => onPatch({ prayer: list })} onError={onError} onAnotherTime={() => onOpen("prayerWatch")} />
    <BibleRow number={numbers.bible} done={state.bibleDone} line={state.bibleDetail} planned={planned} canFill={canFill}
      onOpen={openBible} onRead={onReadPlanned} />
    <HearingRow number={numbers.teaching} lesson={lesson} heard={heard} done={hearingDone} teachingDone={state.teachingDone} teachingDetail={state.teachingDetail}
      writable={writable} onOpen={() => onOpen("teaching")} onHeard={onHeard} />
    {lesson ? <AssessmentRow number={numbers.assessment} lesson={lesson} isToday={isToday} /> : null}
  </>;
}
