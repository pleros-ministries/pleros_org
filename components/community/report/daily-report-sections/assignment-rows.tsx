"use client";

import { Control, GroupPill, ReportRow } from "./report-row";

/** Natural assignment (Pastor, 20 October): optional, never part of the daily report. */
export function AssignmentRows({ number, assignment, selected, today }: {
  number: number; assignment: { goals: number; todos: number; done: number }; selected: string; today: string;
}) {
  const href = `/dashboard/community/report/assignment${selected === today ? "" : `?day=${selected}`}`;
  const { goals, todos, done } = assignment;
  return <>
    <GroupPill family="assignment" label="Natural assignment" note="optional" />
    <ReportRow number={number} family="assignment" title="Natural assignment" done={goals > 0} href={href}
      line={goals ? `${goals === 1 ? "1 goal" : `${goals} goals`} · ${done} of ${todos} to-dos done` : "Your goals, to-dos and deadlines for the day"}
      control={<Control kind={goals ? "done" : "plus"} label="Open your natural assignment" href={href} />} />
  </>;
}
