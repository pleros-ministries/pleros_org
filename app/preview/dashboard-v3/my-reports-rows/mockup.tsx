"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlayIcon, PlusIcon, Share2Icon } from "lucide-react";

import { FAMILY_LOOK } from "@/components/dashboard/v3/home-look";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import styles from "./my-reports.module.css";

/**
 * My reports in You Home's language (user, 12 December 2026: "dissonant from You Home"): the same nine
 * tasks, numbered, in the same three groups, rows and round controls, for any of the last eight days,
 * picked from rings like Home's week. A ministry row can be settled as "None today" in one tap.
 * Sample data only; a tap shows what would open, nothing is saved.
 */
type Key = "prayer" | "bible" | "teaching" | "assessment" | "online" | "evangelism" | "discipleship" | "meetings" | "assignment";
type Group = "devotion" | "ministry" | "assignment";
const TASKS: { key: Key; group: Group; title: string }[] = [
  { key: "prayer", group: "devotion", title: "Prayer Watch" }, { key: "bible", group: "devotion", title: "Bible reading" },
  { key: "teaching", group: "devotion", title: "Hearing the word" }, { key: "assessment", group: "devotion", title: "Assessment" },
  { key: "online", group: "ministry", title: "Online ministry" }, { key: "evangelism", group: "ministry", title: "Evangelism" },
  { key: "discipleship", group: "ministry", title: "Discipleship" }, { key: "meetings", group: "ministry", title: "Meetings" },
  { key: "assignment", group: "assignment", title: "Natural assignment" },
];
const LABELS: Record<Group, string> = { devotion: "Devotion", ministry: "Ministry", assignment: "Natural assignment" };
const WATCHES = [{ id: "morning", label: "Morning", time: "5:30 am" }, { id: "afternoon", label: "Afternoon", time: "12:30 pm" }, { id: "evening", label: "Evening", time: "8:30 pm" }];
/** The last eight days, today last, each with how much of it was reported. */
const DAYS = [
  { key: "05", d: "Sat", n: 5, share: 1 }, { key: "06", d: "Sun", n: 6, share: .5 }, { key: "07", d: "Mon", n: 7, share: .875 }, { key: "08", d: "Tue", n: 8, share: .75 },
  { key: "09", d: "Wed", n: 9, share: .375 }, { key: "10", d: "Thu", n: 10, share: .875 }, { key: "11", d: "Fri", n: 11, share: .25 }, { key: "12", d: "Sat", n: 12, today: true, share: 0 },
];
const DAY_NAMES: Record<string, string> = { "05": "Saturday 5 December", "06": "Sunday 6 December", "07": "Monday 7 December", "08": "Tuesday 8 December", "09": "Wednesday 9 December", "10": "Thursday 10 December", "11": "Friday 11 December", "12": "Today, Saturday 12 December" };

export function MyReportsRowsMockup() {
  const [day, setDay] = useState("12");
  const [watches, setWatches] = useState<string[]>(["morning"]);
  const [read, setRead] = useState(false);
  const [heard, setHeard] = useState(true);
  const [answered, setAnswered] = useState(false);
  const [shared, setShared] = useState<string[]>([]);
  // A ministry part: people added, or settled as nothing that day.
  const [ministry, setMinistry] = useState<Record<"evangelism" | "discipleship" | "meetings", number | "none">>({ evangelism: 0, discipleship: 0, meetings: 0 });
  const [assignment, setAssignment] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ prayer: true });
  const [toast, setToast] = useState<string | null>(null);
  const say = (text: string) => { setToast(text); window.setTimeout(() => setToast(null), 1700); };
  const flip = (key: string) => setOpen(all => ({ ...all, [key]: !all[key] }));
  const settled = (key: "evangelism" | "discipleship" | "meetings") => ministry[key] === "none" || (ministry[key] as number) > 0;

  const done: Record<Key, boolean> = { prayer: watches.length > 0, bible: read, teaching: heard, assessment: answered, online: shared.length > 0,
    evangelism: settled("evangelism"), discipleship: settled("discipleship"), meetings: settled("meetings"), assignment };
  const counted = TASKS.filter(task => task.key !== "assignment");
  const count = counted.filter(task => done[task.key]).length;

  const control = (kind: "check" | "done" | "play" | "plus" | "more" | "go" | "share", label: string, onClick: () => void, expanded?: boolean) => {
    const glyph = { check: null, done: <CheckIcon strokeWidth={3} />, play: <PlayIcon />, plus: <PlusIcon strokeWidth={2.4} />, more: <ChevronDownIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, share: <Share2Icon strokeWidth={2.2} /> }[kind];
    return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} onClick={onClick}><i>{glyph}</i></button>;
  };
  const row = (key: Key, line: string, right: ReactNode, opts: { onWords?: () => void; subs?: ReactNode; extra?: ReactNode } = {}) => {
    const index = TASKS.findIndex(task => task.key === key), task = TASKS[index]!, look = FAMILY_LOOK[task.group];
    return <li key={key} className={rows.row} data-done={done[key] ? "" : undefined}>
      <div className={rows.main}>
        <span className={rows.number} style={{ background: look.tile, color: look.number }} aria-hidden="true">{index + 1}</span>
        <div className={styles.words}>
          <button type="button" className={rows.words} onClick={opts.onWords ?? (() => undefined)} disabled={!opts.onWords}><b>{task.title}</b><span>{line}</span></button>
          {opts.extra}
        </div>
        {right}
      </div>
      {opts.subs ? <div className={rows.fold} data-open={open[key] ? "" : undefined}><div><ul className={rows.subs}>{opts.subs}</ul></div></div> : null}
    </li>;
  };
  const heading = (group: Group) => {
    const look = FAMILY_LOOK[group], Icon = look.icon, mine = TASKS.filter(task => task.group === group);
    const note = group === "assignment" ? "optional" : `${mine.filter(task => done[task.key]).length} of ${mine.length}`;
    return <li key={`${group}-h`} aria-hidden="true" className={rows.pill} style={{ "--bg": look.bg, "--fg": look.fg } as CSSProperties}><Icon strokeWidth={2} />{LABELS[group]}<small>· {note}</small></li>;
  };
  /** A ministry part: add people, or settle it as nothing that day (a nil report) in one tap. */
  const ministryRow = (key: "evangelism" | "discipleship" | "meetings", ask: string, added: (n: number) => string) => {
    const value = ministry[key];
    const line = value === "none" ? (key === "meetings" ? "No meeting" : "Nothing to report") : value ? added(value) : ask;
    return row(key, line, control(done[key] ? "done" : "plus", key === "meetings" ? "Add a meeting" : "Add people", () => setMinistry(all => ({ ...all, [key]: value === "none" ? 0 : (value as number) + 1 }))),
      { onWords: () => say(`Opens the ${key} sheet, as now`),
        extra: value === 0 ? <button type="button" className={styles.none} onClick={() => setMinistry(all => ({ ...all, [key]: "none" }))}>{key === "meetings" ? "No meeting" : "None"} {day === "12" ? "today" : "that day"}</button>
          : value === "none" ? <button type="button" className={styles.none} onClick={() => setMinistry(all => ({ ...all, [key]: 0 }))}>Undo</button> : null });
  };

  const picked = DAYS.find(item => item.key === day)!;
  return <div className={styles.page}>
    <div className={styles.head}>
      <h1 className={styles.title}>My reports</h1>
      <button type="button" className={styles.quiet} onClick={() => say("Opens your report history, as now")}>History</button>
    </div>
    <p className={styles.lead}>{DAY_NAMES[day]} · {day === "12" ? count : Math.round(picked.share * 8)} of 8 reported</p>

    {/* The last eight days, as Home's week: each a ring of how much was reported; today solid. */}
    <div className={`${rows.week} ${styles.days}`} role="tablist" aria-label="The last eight days">
      {DAYS.map(item => <button key={item.key} type="button" role="tab" aria-selected={day === item.key} className={`${rows.day} ${styles.day}`}
        data-today={item.today ? "" : undefined} style={{ "--share": item.today ? count / 8 : item.share } as CSSProperties} onClick={() => setDay(item.key)}>
        <span>{item.d}</span><b><i>{item.n}</i></b>
      </button>)}
    </div>

    <ol className={rows.list} aria-label={`Reports for ${DAY_NAMES[day]}`}>
      {heading("devotion")}
      {row("prayer", watches.length ? `${watches.length} of 3 watches kept` : "Tap each watch you kept",
        control("more", open.prayer ? "Hide the watches" : "Show the watches", () => flip("prayer"), Boolean(open.prayer)),
        { onWords: () => flip("prayer"), subs: <>
          <li className={rows.watches}>{WATCHES.map(watch => { const on = watches.includes(watch.id); return <button key={watch.id} type="button" className={rows.watch} aria-pressed={on}
            onClick={() => setWatches(list => on ? list.filter(id => id !== watch.id) : [...list, watch.id])}><i aria-hidden="true">{on ? <CheckIcon strokeWidth={3} /> : null}</i><b>{watch.label}</b><small>{watch.time}</small></button>; })}</li>
          <li><button type="button" className={rows.subLink} onClick={() => say("Opens Another time, as now")}>Another time</button></li>
        </> })}
      {row("bible", read ? "Read Romans 5–6" : "Romans 5–6 · 2 chapters", control(read ? "done" : "check", read ? "Read" : "I’ve read it", () => setRead(value => !value)), { onWords: () => say("Opens the Bible sheet, as now") })}
      {row("teaching", heard ? "Listened · Biblical Origin and Ontology" : "Level 1 · Biblical Origin and Ontology",
        control(heard ? "done" : "check", heard ? "Listened" : "Mark as listened", () => setHeard(value => !value)), { onWords: () => say("Opens the teaching sheet: SOGP, podcast or other, as now") })}
      {row("assessment", answered ? "Answered" : "A few questions on that day’s teaching", control(answered ? "done" : "go", "Answer", () => setAnswered(true)))}

      {heading("ministry")}
      {row("online", shared.length ? `Shared on ${shared.join(", ")}` : "Where did you share the word online?",
        control(shared.length ? "done" : "plus", "Report where you shared", () => setShared(list => list.length ? [] : ["WhatsApp"])), { onWords: () => say("Opens the places sheet, as now") })}
      {ministryRow("evangelism", "Who heard the gospel from you?", n => `${n} ${n === 1 ? "person" : "people"} reached`)}
      {ministryRow("discipleship", "Who did you follow up?", n => `${n} ${n === 1 ? "person" : "people"} followed up`)}
      {ministryRow("meetings", "A service or meeting you attended", n => `${n} ${n === 1 ? "meeting" : "meetings"}`)}

      {heading("assignment")}
      {row("assignment", assignment ? "Added" : "Your work or studies", control(assignment ? "done" : "plus", "Add it", () => setAssignment(value => !value)))}
    </ol>

    <p className={styles.note}>You can report up to 7 days back.</p>
    <p className={styles.mock}>Mockup: the same tasks, numbers and controls as You Home, for any of the last eight days. Each sheet is the one My reports opens today.</p>
    {toast ? <p className={styles.toast} role="status">{toast}</p> : null}
  </div>;
}
