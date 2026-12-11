"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { BookOpenIcon, BriefcaseIcon, CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, DoorOpenIcon, GlobeIcon, HandHeartIcon, HeadphonesIcon, HeartHandshakeIcon, MegaphoneIcon, PenLineIcon, PlayIcon, PlusIcon, Share2Icon, UsersIcon, type LucideIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import styles from "./numbered.module.css";

/**
 * You Home after the Pastor's second review (11 December 2026, Hex meeting "Pleros dasboard - 11 dec"):
 * the tasks numbered 1 to 9 again under three groups (Devotion, Ministry, Natural assignment), Online
 * ministry on its own with Share and Report, Assessment by that name, more contrast, a livelier week,
 * and a past day opening a page of its own. Sample data only; nothing is saved.
 */
type Group = { label: string; bg: string; fg: string; solid: string; icon: LucideIcon };
const GROUPS: Record<"devotion" | "ministry" | "assignment", Group> = {
  devotion: { label: "Devotion", bg: "#e9efff", fg: "#2f5be0", solid: "#2f5be0", icon: HandHeartIcon },
  ministry: { label: "Ministry", bg: "#e2f3ea", fg: "#1f7a4d", solid: "#1f7a4d", icon: HeartHandshakeIcon },
  assignment: { label: "Natural assignment", bg: "#fff1d6", fg: "#8a5300", solid: "#b86f00", icon: BriefcaseIcon },
};
type Key = "prayer" | "bible" | "teaching" | "assessment" | "online" | "evangelism" | "discipleship" | "meetings" | "assignment";
/** The Pastor's order, one to nine. */
const TASKS: { key: Key; n: number; group: keyof typeof GROUPS; title: string; icon: LucideIcon }[] = [
  { key: "prayer", n: 1, group: "devotion", title: "Prayer Watch", icon: HandHeartIcon },
  { key: "bible", n: 2, group: "devotion", title: "Bible reading", icon: BookOpenIcon },
  { key: "teaching", n: 3, group: "devotion", title: "Hearing the word", icon: HeadphonesIcon },
  { key: "assessment", n: 4, group: "devotion", title: "Assessment", icon: PenLineIcon },
  { key: "online", n: 5, group: "ministry", title: "Online ministry", icon: GlobeIcon },
  { key: "evangelism", n: 6, group: "ministry", title: "Evangelism", icon: MegaphoneIcon },
  { key: "discipleship", n: 7, group: "ministry", title: "Discipleship", icon: UsersIcon },
  { key: "meetings", n: 8, group: "ministry", title: "Meetings", icon: DoorOpenIcon },
  { key: "assignment", n: 9, group: "assignment", title: "Natural assignment", icon: BriefcaseIcon },
];
const WATCHES = [{ id: "morning", label: "Morning", time: "5:30 am" }, { id: "afternoon", label: "Afternoon", time: "12:30 pm" }, { id: "evening", label: "Evening", time: "8:30 pm" }];
/** This week, Monday 7 to Sunday 13 December; each past day with how much of it was done. */
const WEEK = [
  { d: "Mon", n: 7, done: 9, name: "Monday 7 December" }, { d: "Tue", n: 8, done: 6, name: "Tuesday 8 December" }, { d: "Wed", n: 9, done: 3, name: "Wednesday 9 December" },
  { d: "Thu", n: 10, done: 7, name: "Thursday 10 December" }, { d: "Fri", n: 11, today: true, name: "Friday 11 December" }, { d: "Sat", n: 12, later: true, name: "" }, { d: "Sun", n: 13, later: true, name: "" },
];
/** What Tuesday held, for the day page: a word for each task, never a form. */
const TUESDAY: Record<Key, string | null> = {
  prayer: "Morning and evening watches kept", bible: "Read Romans 3–4", teaching: "Listened · Bibliology", assessment: "Answered",
  online: "Shared on WhatsApp", evangelism: null, discipleship: "2 people followed up", meetings: null, assignment: null,
};

export function HomeNumberedMockup() {
  const [style, setStyle] = useState<"tile" | "badge">("tile");
  const [watches, setWatches] = useState<string[]>(["morning"]);
  const [read, setRead] = useState(true);
  const [listened, setListened] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [shared, setShared] = useState<string[]>([]);
  const [reached, setReached] = useState(0);
  const [followed, setFollowed] = useState(0);
  const [meeting, setMeeting] = useState(false);
  const [assignment, setAssignment] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ prayer: true });
  const [day, setDay] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const say = (text: string) => { setToast(text); window.setTimeout(() => setToast(null), 1700); };
  const flip = (key: string) => setOpen(all => ({ ...all, [key]: !all[key] }));

  const done: Record<Key, boolean> = { prayer: watches.length > 0, bible: read, teaching: listened, assessment: answered, online: shared.length > 0,
    evangelism: reached > 0, discipleship: followed > 0, meetings: meeting, assignment };
  const count = Object.values(done).filter(Boolean).length, total = TASKS.length;

  const control = (kind: "check" | "done" | "play" | "plus" | "more" | "go" | "share", label: string, onClick: () => void, expanded?: boolean) => {
    const glyph = { check: null, done: <CheckIcon strokeWidth={3} />, play: <PlayIcon />, plus: <PlusIcon strokeWidth={2.4} />, more: <ChevronDownIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, share: <Share2Icon strokeWidth={2.2} /> }[kind];
    return <button type="button" className={rows.control} data-kind={kind} aria-label={label} aria-expanded={expanded} onClick={onClick}><i>{glyph}</i></button>;
  };
  /** The number, in one of the two styles: in a solid tile, or as a badge on the task's icon. It stays when
      the task is done (the row's tint and tick say that), so the one to nine never breaks. */
  const mark = (key: Key) => {
    const task = TASKS.find(item => item.key === key)!, group = GROUPS[task.group], Icon = task.icon;
    if (style === "tile") return <span className={styles.numberTile} style={{ "--solid": group.solid } as CSSProperties} aria-hidden="true">{task.n}</span>;
    return <span className={styles.iconTile} style={{ background: group.bg, color: group.fg, "--solid": group.solid } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /><em>{task.n}</em></span>;
  };
  const row = (key: Key, line: string, right: ReactNode, opts: { onWords?: () => void; steps?: [number, number]; subs?: ReactNode } = {}) => {
    const task = TASKS.find(item => item.key === key)!;
    return <li key={key} className={`${rows.row} ${styles.row}`} data-done={done[key] ? "" : undefined} style={{ "--solid": GROUPS[task.group].solid } as CSSProperties}>
      <div className={rows.main}>
        {mark(key)}
        <button type="button" className={rows.words} onClick={opts.onWords ?? (() => undefined)} disabled={!opts.onWords}>
          <b>{task.title}</b><span>{line}</span>
        </button>
        {right}
      </div>
      {opts.subs ? <div className={rows.fold} data-open={open[key] ? "" : undefined}><div><ul className={rows.subs}>{opts.subs}</ul></div></div> : null}
    </li>;
  };
  const sub = (key: string, label: ReactNode, right: ReactNode) => <li key={key} className={rows.sub}><span>{label}</span>{right}</li>;
  const heading = (key: keyof typeof GROUPS) => {
    const group = GROUPS[key], Icon = group.icon, keys = TASKS.filter(task => task.group === key).map(task => task.key);
    const n = keys.filter(item => done[item]).length;
    return <li key={`${key}-heading`} aria-hidden="true" className={rows.pill} style={{ "--bg": group.bg, "--fg": group.fg } as CSSProperties}><Icon strokeWidth={2} />{group.label}<small>· {n} of {keys.length}</small></li>;
  };

  const switcher = <div className={styles.switch} role="tablist" aria-label="Number style">
    <button type="button" role="tab" aria-selected={style === "tile"} onClick={() => setStyle("tile")}>A · Number in a solid tile</button>
    <button type="button" role="tab" aria-selected={style === "badge"} onClick={() => setStyle("badge")}>B · Icon with a number</button>
  </div>;

  // A past day as a page of its own (Pastor): what it held, read only, then Edit while it can still change.
  if (day) {
    const picked = WEEK.find(item => item.d === day)!;
    const held = day === "Tue" ? TUESDAY : Object.fromEntries(TASKS.map((task, index) => [task.key, index < (picked.done ?? 0) ? "Done" : null])) as Record<Key, string | null>;
    const kept = Object.values(held).filter(Boolean).length;
    return <div className={styles.page}>
      {switcher}
      <button type="button" className={styles.back} onClick={() => setDay(null)}><ChevronLeftIcon aria-hidden="true" />Today</button>
      <h1 className={styles.title}>{picked.name}</h1>
      <p className={styles.lead}>{kept} of {total} done</p>
      <ol className={rows.list} aria-label={`What ${picked.name} held`}>
        {(["devotion", "ministry", "assignment"] as const).map(group => [
          <li key={`${group}-h`} aria-hidden="true" className={rows.pill} style={{ "--bg": GROUPS[group].bg, "--fg": GROUPS[group].fg } as CSSProperties}>{GROUPS[group].label}</li>,
          ...TASKS.filter(task => task.group === group).map(task => <li key={task.key} className={`${rows.row} ${styles.row}`} data-done={held[task.key] ? "" : undefined} style={{ "--solid": GROUPS[group].solid } as CSSProperties}>
            <div className={rows.main}>{mark(task.key)}<div className={rows.words}><b>{task.title}</b><span>{held[task.key] ?? "Not recorded"}</span></div>
              {held[task.key] ? <span className={rows.control} data-kind="done" aria-label="Done"><i><CheckIcon strokeWidth={3} /></i></span> : null}</div>
          </li>),
        ])}
      </ol>
      <div className={styles.edit}>
        <button type="button" className={styles.primary} onClick={() => say("Opens My reports for this day, to change it")}>Edit this day</button>
        <p>You can change this day until {picked.n + 8} December.</p>
      </div>
      {toast ? <p className={styles.toast} role="status">{toast}</p> : null}
    </div>;
  }

  return <div className={styles.page}>
    {switcher}
    <h1 className={styles.title}>Welcome, Tolu<span>{count === total ? "You’re all done for today" : "It’s another day in God’s purpose"}</span></h1>
    <p className={styles.lead}>{count === total ? `All ${total} of today’s tasks done. Well done` : `You have these tasks to complete today · ${count} of ${total} done`}</p>

    {/* The week with more life (Pastor): each day's ring fills with how much of it was done. */}
    <div className={rows.week} role="group" aria-label="This week">
      {WEEK.map(item => {
        const share = item.today ? count / total : (item.done ?? 0) / total;
        return <button key={item.d} type="button" className={styles.day} disabled={item.later} data-today={item.today ? "" : undefined} style={{ "--share": share } as CSSProperties}
          onClick={() => { if (!item.today) setDay(item.d); }} aria-label={item.later ? undefined : `${item.name}: ${item.today ? count : item.done} of ${total} done`}>
          <span>{item.d}</span><b><i>{item.n}</i></b>
        </button>;
      })}
    </div>

    <ol className={rows.list} aria-label="Today’s tasks">
      {heading("devotion")}
      {row("prayer", watches.length ? `${watches.length} of 3 watches kept` : "Next watch at 12:30 pm",
        control("more", open.prayer ? "Hide the watches" : "Show the watches", () => flip("prayer"), Boolean(open.prayer)),
        { onWords: () => flip("prayer"), subs: <>
          <li className={rows.watches}>{WATCHES.map(watch => { const on = watches.includes(watch.id); return <button key={watch.id} type="button" className={rows.watch} aria-pressed={on}
            onClick={() => setWatches(list => on ? list.filter(id => id !== watch.id) : [...list, watch.id])}><i aria-hidden="true">{on ? <CheckIcon strokeWidth={3} /> : null}</i><b>{watch.label}</b><small>{watch.time}</small></button>; })}</li>
          <li><button type="button" className={rows.subLink} onClick={() => say("Opens Another time, as now")}>Another time</button></li>
        </> })}
      {row("bible", read ? "Read Romans 5–6" : "Romans 5–6 · 2 chapters", control(read ? "done" : "check", read ? "Read" : "I’ve read it", () => setRead(value => !value)), { onWords: () => say("Opens the Bible sheet") })}
      {row("teaching", listened ? "Listened · Biblical Origin and Ontology" : "Level 1 · Biblical Origin and Ontology",
        <span className={rows.pair}>{control("play", "Listen", () => say("Opens the teaching to listen"))}{control(listened ? "done" : "check", listened ? "Listened" : "Mark as listened", () => setListened(value => !value))}</span>)}
      {row("assessment", answered ? "Answered" : "A few questions on today’s teaching", control(answered ? "done" : "go", answered ? "View your answers" : "Answer", () => setAnswered(true)))}

      {heading("ministry")}
      {/* Online ministry on its own (Pastor): share what you learnt, or report where you shared the word. */}
      {row("online", shared.length ? `Shared on ${shared.join(", ")}` : "Share the word online, then say where",
        control("more", open.online ? "Hide share and report" : "Show share and report", () => flip("online"), Boolean(open.online)),
        { onWords: () => flip("online"), subs: <>
          {sub("share", <>Share what you learnt<small>A card or a short video from today</small></>, control("share", "Share it", () => say("Opens the share pop-up")))}
          {sub("report", <>Report where you shared<small>{shared.length ? shared.join(", ") : "WhatsApp, TikTok and the rest"}</small></>, control(shared.length ? "done" : "plus", "Report where you shared", () => setShared(list => list.length ? [] : ["WhatsApp"])))}
        </> })}
      {row("evangelism", reached ? `${reached} ${reached === 1 ? "person" : "people"} reached` : "Who heard the gospel from you today?", control(reached ? "done" : "plus", "Add people", () => setReached(n => n + 1)))}
      {row("discipleship", followed ? `${followed} followed up` : "Who did you follow up today?", control(followed ? "done" : "plus", "Add people", () => setFollowed(n => n + 1)))}
      {row("meetings", meeting ? "Sunday service" : "A service or meeting you attended", control(meeting ? "done" : "plus", "Add a meeting", () => setMeeting(value => !value)))}

      {heading("assignment")}
      {row("assignment", assignment ? "Added for today" : "Your work or studies today", control(assignment ? "done" : "plus", "Add it", () => setAssignment(value => !value)))}
    </ol>

    <p className={styles.note}>Mockup: the tasks numbered one to nine under Devotion, Ministry and Natural assignment; Online ministry apart from Evangelism; tap Mon to Thu in the week to open that day. Below this, as now: Invite someone and the month’s leaderboard.</p>
    {toast ? <p className={styles.toast} role="status">{toast}</p> : null}
  </div>;
}
