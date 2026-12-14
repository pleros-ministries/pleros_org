"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteMinistryActivity } from "@/app/(site)/dashboard/community/_actions/report-actions";
import { discipleshipActionLabel, type MinistryEdit } from "@/lib/community/report-popups";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import { dayHref } from "../day-picker";
import { useReportAction } from "../use-report-action";
import styles from "../daily-report-sections.module.css";
import { partLine, type MinistryPart } from "./model";
import { Control, QuietAction, ReportRow } from "./report-row";

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase() ?? "").join("");
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** One saved report inside the fold: who, what was done, then Edit and Remove once. */
function SavedReport({ activity, part, edit, today, canChange, onEdit }: {
  activity: MemberActivity; part: MinistryPart; edit: MinistryEdit | undefined; today: string; canChange: boolean; onEdit?: () => void;
}) {
  const router = useRouter();
  const { run, pending, error } = useReportAction();
  const people = edit?.contacts ?? [];
  // Discipleship saves what was done once for the report; evangelism ticks each person.
  const did = part === "discipleship" ? (edit?.actions ?? []).map(discipleshipActionLabel).join(" · ") : "";
  const remove = () => {
    if (!window.confirm("Remove this report? People you added with it stay on your People list.")) return;
    run(() => deleteMinistryActivity(activity.id), { refresh: false, onDone: () => router.push(dayHref(activity.activityDate, today, "removed")) });
  };
  return <li className={styles.report}>
    {people.length ? <ul className={styles.people}>
      {people.map(person => {
        const ticks = (edit?.contactOutcomes?.[person.key] ?? []).map(capital).join(" · ");
        return <li key={person.key}>
          <span className={styles.initials} aria-hidden="true">{initials(person.name)}</span>
          <span className={styles.who}><b>{person.name}</b>{ticks ? <span>{ticks}</span> : null}</span>
        </li>;
      })}
    </ul> : null}
    {did ? <p className={styles.did}>{did}</p> : null}
    {canChange ? <div className={styles.entryActions}>
      {onEdit ? <button type="button" onClick={onEdit}>Edit</button> : <Link href={`/dashboard/community/report/${activity.id}`}>Edit</Link>}
      <button type="button" data-quiet="" onClick={remove} disabled={pending}>{pending ? "Removing…" : "Remove"}</button>
    </div> : null}
    {error ? <p role="alert" className={styles.entryError}>{error}</p> : null}
  </li>;
}

/**
 * A part with something saved (user, 14 December 2026; mockup /preview/dashboard-v3/report-saved-people):
 * the day's count on the row, the names folded away behind a chevron until tapped.
 */
export function SavedPart({ part, number, title, saved, edits, today, canChange, inline, onEdit, add }: {
  part: MinistryPart; number: number; title: string; saved: MemberActivity[]; edits: Record<number, MinistryEdit>; today: string;
  canChange: boolean; inline: boolean; onEdit: (edit: MinistryEdit) => void;
  add: { onClick: () => void } | { href: string } | null;
}) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen(was => !was);
  // Nothing to fold open (no names, nothing done, no Edit on a view-only day): the quiet tick, as before.
  const hasMore = canChange || saved.some(activity => edits[activity.id]?.contacts?.length || (part === "discipleship" && edits[activity.id]?.actions?.length));
  if (!hasMore) return <ReportRow number={number} family="ministry" title={title} line={partLine(part, saved)} done control={<Control kind="done" label="Reported" />} />;
  return <ReportRow number={number} family="ministry" title={title} line={partLine(part, saved)} done onOpen={toggle} unfolded={open}
    control={<Control kind="more" label={`${open ? "Hide" : "Show"} who you reported for ${title}`} expanded={open} onClick={toggle} />}
    extra={add ? <QuietAction {...add}>Add another</QuietAction> : null}
    subs={saved.map(activity => {
      const edit = edits[activity.id];
      return <SavedReport key={activity.id} activity={activity} part={part} edit={edit} today={today} canChange={canChange}
        onEdit={inline && edit ? () => onEdit(edit) : undefined} />;
    })} />;
}
