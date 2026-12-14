import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import type { CSSProperties } from "react";

import type { ReportsGroup } from "@/lib/db/queries/oversight-reports";
import { reportTime, type ReportPerson } from "@/lib/community/oversight-reports";

import styles from "./oversight-reports.module.css";

export const REPORTS_PATH = "/dashboard/community/oversight/reports";
/** `?day=` only when the day isn't today. */
export const withDay = (path: string, day: string, today: string, extra = "") => {
  const query = [extra, day === today ? "" : `day=${day}`].filter(Boolean).join("&");
  return query ? `${path}?${query}` : path;
};
export const groupPath = (id: number) => `${REPORTS_PATH}/group/${id}`;
export const NOT_YET_PATH = `${REPORTS_PATH}/not-yet`;

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const utc = (key: string) => new Date(`${key}T00:00:00Z`);
/** "Today", "Yesterday" or "Saturday 12 December". */
export const dayWords = (day: string, today: string) => {
  const gap = Math.round((utc(today).getTime() - utc(day).getTime()) / 86_400_000);
  return gap === 0 ? "Today" : gap === 1 ? "Yesterday" : longDay.format(utc(day));
};

/** The last seven days as My reports' rings, each filling with how much of everyone reported. */
export function ReportDays({ days, day, today, path, extra = "" }: { days: Array<{ key: string; share: number }>; day: string; today: string; path: string; extra?: string }) {
  return <nav className={styles.rings} aria-label="Choose a day">
    {days.map(item => <Link key={item.key} href={withDay(path, item.key, today, extra)} scroll={false} replace className={styles.ring}
      aria-current={item.key === day ? "date" : undefined} aria-label={`${dayWords(item.key, today)}, ${Math.round(item.share * 100)}% reported`}>
      <span>{weekday.format(utc(item.key))}</span>
      <b style={{ "--share": item.share } as CSSProperties}><i>{Number(item.key.slice(8))}</i></b>
    </Link>)}
  </nav>;
}

/** What a group is waiting on: only the waiting part, or that everyone is in (user, 14 December 2026). */
export function Waiting({ group }: { group: ReportsGroup }) {
  return group.left
    ? <span className={styles.chip}><i aria-hidden="true" />{group.left} yet to report</span>
    : <span className={styles.allIn}><i aria-hidden="true" />{group.total ? `All ${group.total} reported` : "No one yet"}</span>;
}

export function Status({ person }: { person: ReportPerson }) {
  return person.reported
    ? <span className={styles.status} data-done=""><i aria-hidden="true" />Reported{person.at ? ` · ${reportTime(person.at)}` : ""}</span>
    : <span className={styles.status}><i aria-hidden="true" />Not reported</span>;
}

export function GroupRows({ groups, day, today }: { groups: ReportsGroup[]; day: string; today: string }) {
  return <ul className={styles.panel}>
    {groups.map(group => <li key={group.id}><Link href={withDay(groupPath(group.id), day, today)} className={styles.row}>
      <span className={styles.words}><b>{group.name}</b>{group.leader ? <small>Led by {group.leader}</small> : null}<span><Waiting group={group} /></span></span>
      <ChevronRightIcon className={styles.go} aria-hidden="true" />
    </Link></li>)}
  </ul>;
}

export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase() ?? "").join("");
/** "3 days missed", "7+ days missed" (one line on a phone, user 14 December 2026). */
export const missedWords = (missed: number) => missed >= 7 ? "7+ days missed" : `${missed} days missed`;
