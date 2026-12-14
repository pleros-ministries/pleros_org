"use client";

import type { MinistryEdit } from "@/lib/community/report-popups";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import { ActivityCard } from "../activity-card";
import { reasonForDay } from "../answer-sheets";
import styles from "../daily-report-sections.module.css";
import { numbersLine, type MinistryPart } from "./model";
import { Control, QuietAction, ReportRow } from "./report-row";

const TITLE: Record<MinistryPart, string> = { evangelism: "Evangelism", discipleship: "Discipleship" };
const ADD_LABEL: Record<MinistryPart, string> = { evangelism: "Add people reached", discipleship: "Add people followed up" };
const question = (part: MinistryPart, dayWord: string) => part === "evangelism" ? `Who heard the gospel from you ${dayWord}?` : `Who did you follow up ${dayWord}?`;

/** How to add to a part: its pop-up, or the step form when the pop-ups aren't there; null on a view-only day. */
type Add = { onClick: () => void } | { href: string } | null;
const clickOf = (add: Add) => add && "onClick" in add ? add.onClick : undefined;

/**
 * Evangelism or discipleship: what was saved (with Edit and Remove), its No, or the question with None.
 * A preview shows the controls but never saves (its pop-ups stay shut).
 */
export function MinistryPartRow({ part, number, saved, reason, nil, writable, inline, preview, addHref, dayWord, today, edits, onAdd, onNone, onEdit }: {
  part: MinistryPart; number: number; saved: MemberActivity[];
  /** The reason given for No, if any; `nil` is an older "nothing" for the day's ministry. */
  reason: string | null; nil: boolean;
  writable: boolean; inline: boolean; preview: boolean; addHref: string; dayWord: string; today: string;
  edits: Record<number, MinistryEdit>;
  onAdd: (part: MinistryPart) => void; onNone: (part: MinistryPart) => void; onEdit: (edit: MinistryEdit) => void;
}) {
  const title = TITLE[part];
  const add: Add = writable ? inline ? { onClick: () => onAdd(part) } : { href: `${addHref}&category=ministry` } : null;
  // Done shows as done, a tick, as on You Home; adding more is a quiet link under the words (user, 12 December 2026).
  if (saved.length) return <ReportRow number={number} family="ministry" title={title} line={saved.map(numbersLine).join(" · ")} done
    onOpen={clickOf(add)} control={<Control kind="done" label="Reported" />}
    extra={add ? <QuietAction {...add}>Add another</QuietAction> : null}>
    <ul className={styles.saved}>{saved.map(activity => <ActivityCard key={activity.id} activity={activity} today={today} canChange={writable && !preview} onEdit={inline && edits[activity.id] ? () => onEdit(edits[activity.id]) : undefined} />)}</ul>
  </ReportRow>;
  if (reason || nil) return <ReportRow number={number} family="ministry" title={title} line={reason ? reasonForDay(reason, dayWord) : `Nothing ${dayWord}`} done
    onOpen={writable ? () => onNone(part) : undefined} control={<Control kind="done" label="Nothing to report" />} />;
  if (!add) return <ReportRow number={number} family="ministry" title={title} line="Not answered" done={false} />;
  return <ReportRow number={number} family="ministry" title={title} done={false} line={question(part, dayWord)}
    onOpen={clickOf(add)} control={<Control kind="plus" label={ADD_LABEL[part]} {...add} />}
    extra={<QuietAction onClick={() => onNone(part)}>None {dayWord}</QuietAction>} />;
}
