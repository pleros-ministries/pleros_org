import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CheckIcon } from "lucide-react";

import { pastDayGroups, type PastDayTask } from "@/lib/dashboard/past-day";
import { FAMILY_LOOK } from "./home-look";
import rows from "./home-rows.module.css";
import styles from "./past-day-view.module.css";

export type PastDay = { dateKey: string; tasks: PastDayTask[]; done: number; total: number; editable: boolean; until: string; reporting: boolean };

const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const at = (key: string) => new Date(`${key}T00:00:00.000Z`);

/**
 * An earlier day on its own page (Pastor, 11 December 2026, second review; mockup
 * /preview/dashboard-v3/home-numbered): what it held, read only, numbered and grouped as Home, then Edit
 * this day while it can still be reported. Editing happens in My reports, as it always has.
 */
export function PastDayView({ day, status, seen }: { day: PastDay; /** Who has seen its report. */ seen?: ReactNode; /** Report history's: whether the day was reported, and when. Its page already has the gutters. */ status?: ReactNode }) {
  return <div className={styles.page} data-inset={status ? "" : undefined}>
    <h1 className={styles.title}>{longDay.format(at(day.dateKey))}</h1>
    <p className={styles.lead}>{day.total ? `${day.done} of ${day.total} done` : "Nothing to show for this day"}</p>
    {status ? <p className={styles.status}>{status}</p> : null}
    {seen}

    {day.total ? <ol className={rows.list} aria-label={`What ${longDay.format(at(day.dateKey))} held`}>
      {pastDayGroups(day.tasks).map(group => {
        const look = FAMILY_LOOK[group.key], Icon = look.icon;
        return [
          <li key={`${group.key}-pill`} aria-hidden="true" className={rows.pill} style={{ "--bg": look.bg, "--fg": look.fg } as CSSProperties}><Icon strokeWidth={2} />{group.label}<small>· {group.tasks.some(task => task.counted) ? `${group.tasks.filter(task => task.counted && task.done).length} of ${group.tasks.filter(task => task.counted).length}` : "optional"}</small></li>,
          ...group.tasks.map(task => <li key={task.key} className={rows.row} data-done={task.done ? "" : undefined}>
            <div className={rows.main}>
              <span className={rows.number} style={{ background: look.tile, color: look.number }} aria-hidden="true">{task.number}</span>
              <div className={rows.words}><b>{task.title}</b><span>{task.detail}</span></div>
              {task.done ? <span className={rows.control} data-kind="done" role="img" aria-label="Done"><i><CheckIcon strokeWidth={3} /></i></span> : null}
            </div>
          </li>),
        ];
      })}
    </ol> : null}

    {day.reporting ? <div className={styles.edit}>
      {day.editable
        ? <><Link href={`/dashboard/community/report?day=${day.dateKey}`} className={styles.primary}>Edit this day</Link>
          <p>You can change this day until {shortDay.format(at(day.until))}.</p></>
        : <p>This day can no longer be changed.</p>}
    </div> : null}
  </div>;
}
