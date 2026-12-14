"use client";

import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { findPeople, sortByStatus, type ReportPerson } from "@/lib/community/oversight-reports";

import { PersonSheet } from "./person-sheet";
import { Status, initials, missedWords } from "./parts";
import styles from "./oversight-reports.module.css";

type Filter = "all" | "not" | "done";

/**
 * People with the day's report: a name search, and on a group the All | Not reported | Reported filter
 * (user, 14 December 2026). Not yet first, then by time. A person opens over the list.
 */
export function ReportPeople({ people, day, today, filterable = false, showGroup = false, showStatus = true, empty }: {
  people: ReportPerson[]; day: string; today: string;
  filterable?: boolean; showGroup?: boolean; showStatus?: boolean; empty: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<ReportPerson | null>(null);
  const shown = useMemo(() => findPeople(people.filter(person => filter === "all" || (filter === "done") === person.reported).sort(sortByStatus), query), [people, filter, query]);
  const reported = people.filter(person => person.reported).length;
  if (!people.length) return <p className={`${styles.panel} px-4 py-3.5 text-[13px] leading-5 text-(--color-text-muted)`}>{empty}</p>;
  return <>
    {people.length > 5 ? <label className={styles.search}><SearchIcon aria-hidden="true" />
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find someone by name" aria-label="Find someone by name" autoComplete="off" />
    </label> : null}
    {filterable ? <div className={styles.filter} role="tablist" aria-label="Show">
      {([["all", "All", people.length], ["not", "Not reported", people.length - reported], ["done", "Reported", reported]] as const).map(([key, label, count]) =>
        <button key={key} type="button" role="tab" aria-selected={filter === key} onClick={() => setFilter(key)}>{label}<small>{count}</small></button>)}
    </div> : null}
    {shown.length ? <ul className={styles.panel}>
      {shown.map(person => <li key={person.userId}><button type="button" className={styles.row} onClick={() => setOpen(person)}>
        <span className={styles.avatar} aria-hidden="true">{initials(person.name)}</span>
        <span className={styles.words}>
          <b>{person.name}</b>
          {showStatus ? <Status person={person} /> : null}
          {showGroup && (person.groupName || person.missed >= 3) ? <small>{person.groupName}{person.missed >= 3 ? <em>{person.groupName ? " · " : ""}{missedWords(person.missed)}</em> : null}</small> : null}
        </span>
        <ChevronRightIcon className={styles.go} aria-hidden="true" />
      </button></li>)}
    </ul> : <p className={`${styles.panel} px-4 py-3.5 text-[13px] leading-5 text-(--color-text-muted)`}>{query.trim() ? "No one by that name here." : filter === "not" ? "Everyone has reported." : "No one has reported yet."}</p>}
    {open ? <PersonSheet person={open} day={day} today={today} onClose={() => setOpen(null)} /> : null}
  </>;
}
