import { CheckIcon } from "lucide-react";

import type { CardRow } from "@/lib/community/report-card";
import { rangeLabel, reportedLine, weekdayName } from "@/lib/community/report-history";
import { shiftDate } from "@/lib/sogp/daily-date";

import { SeenLine } from "../seen-line";
import styles from "./report-card.module.css";

type Day = boolean | null;
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const stateOf = (done: Day) => done === null ? "later" : done ? "done" : "missed";

/** The card's apricot face: the dates, how many days were reported, and a circle for each day. */
export function CardFace({ from, to, reported, count, days, alone = false }: { from: string; to: string; reported: number; count: number; days: Day[]; /** On its own in the pop-up, without the table under it. */ alone?: boolean }) {
  const missed = days.flatMap((done, index) => done === false ? [weekdayName(shiftDate(from, index))] : []);
  return <div className={styles.face} data-alone={alone ? "" : undefined}>
    <p>{rangeLabel(from, to)}</p>
    <p className={styles.big}>{reportedLine({ reported, count })}</p>
    <div className={styles.days} role="img" aria-label={missed.length ? `Not reported: ${missed.join(", ")}` : "Every day reported"}>
      {days.map((done, index) => <span key={index}><i data-state={stateOf(done)}>{done ? <CheckIcon strokeWidth={3} /> : null}</i><small>{LETTERS[index]}</small></span>)}
    </div>
  </div>;
}

/** A week as a report card: its face, every part against its seven days, then who has seen the reports. */
export function ReportCard({ from, to, reported, count, days, rows, seen }: { from: string; to: string; reported: number; count: number; days: Day[]; rows: CardRow[]; seen: string | null }) {
  return <section className={styles.card} aria-label="Report card">
    <CardFace from={from} to={to} reported={reported} count={count} days={days} />
    <table className={styles.table}><caption className="sr-only">What you did each day</caption>
      <thead><tr><th scope="col"><span className="sr-only">Part</span></th>{LETTERS.map((letter, index) => <th key={index} scope="col" aria-label={weekdayName(shiftDate(from, index))}>{letter}</th>)}<th scope="col">Week</th></tr></thead>
      <tbody>{rows.map((row, index) => <tr key={row.label} data-family={row.family} data-first={index && rows[index - 1]!.family !== row.family ? "" : undefined}>
        <th scope="row">{row.label}</th>
        {row.days.map((done, day) => <td key={day}><i data-state={stateOf(done)} aria-hidden="true" /><span className="sr-only">{done === null ? "Not counted" : done ? "Yes" : "No"}</span></td>)}
        <td>{row.total}</td>
      </tr>)}</tbody></table>
    {seen ? <div className={styles.foot}><SeenLine>{seen}</SeenLine></div> : null}
  </section>;
}
