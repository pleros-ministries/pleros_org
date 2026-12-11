"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { BookOpenIcon, BriefcaseIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, DoorOpenIcon, GraduationCapIcon, HandHeartIcon, HeadphonesIcon, HeartHandshakeIcon, MegaphoneIcon, PenLineIcon, PlayIcon, PlusIcon, Share2Icon, SparklesIcon, UsersIcon, type LucideIcon } from "lucide-react";

import styles from "./rows.module.css";

/**
 * You Home as light rows (user, 11 December 2026: towards Insight Timer and Tiimo on Mobbin).
 * Sample data only; a tap shows what would open, nothing is saved.
 */
type Family = { label: string; bg: string; fg: string; icon: LucideIcon };
/** Crisp family colours, as Community Home's tiles (user, 11 December 2026): no muddy pastels, no orange. */
const FAMILIES: Record<string, Family> = {
  devotion: { label: "Devotion", bg: "#e9efff", fg: "#2f5be0", icon: HandHeartIcon },
  learning: { label: "Learning", bg: "#efeaff", fg: "#6b4fd8", icon: GraduationCapIcon },
  ministry: { label: "Ministry", bg: "#e2f3ea", fg: "#1f7a4d", icon: HeartHandshakeIcon },
  fellowship: { label: "Fellowship", bg: "#fde8f1", fg: "#c23a7a", icon: UsersIcon },
  optional: { label: "If you’d like", bg: "#fff1d6", fg: "#b86f00", icon: BriefcaseIcon },
};
/** Each task's own icon, on a tile in its family's colours, top-aligned with the title (Tiimo). */
const TASK: Record<string, { family: string; icon: LucideIcon }> = {
  prayer: { family: "devotion", icon: HandHeartIcon }, bible: { family: "devotion", icon: BookOpenIcon },
  teaching: { family: "learning", icon: HeadphonesIcon }, assessment: { family: "learning", icon: PenLineIcon }, share: { family: "learning", icon: Share2Icon },
  evangelism: { family: "ministry", icon: MegaphoneIcon }, discipleship: { family: "ministry", icon: UsersIcon },
  meetings: { family: "fellowship", icon: DoorOpenIcon }, assignment: { family: "optional", icon: BriefcaseIcon },
};
const WATCHES = [{ id: "morning", label: "Morning", time: "5:30 am" }, { id: "afternoon", label: "Afternoon", time: "12:30 pm" }, { id: "evening", label: "Evening", time: "8:30 pm" }];
const WEEK = [{ d: "Mon", n: 19, some: true }, { d: "Tue", n: 20, some: true }, { d: "Wed", n: 21, today: true }, { d: "Thu", n: 22 }, { d: "Fri", n: 23 }, { d: "Sat", n: 24 }, { d: "Sun", n: 25 }];

export function HomeRowsMockup() {
  const [watches, setWatches] = useState<string[]>(["morning"]);
  const [read, setRead] = useState(false);
  const [listened, setListened] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [reached, setReached] = useState(1);
  const [online, setOnline] = useState<string[]>([]);
  const [followed, setFollowed] = useState(0);
  const [meeting, setMeeting] = useState(false);
  const [assignment, setAssignment] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ prayer: true });
  const [toast, setToast] = useState<string | null>(null);
  const [picked, setPicked] = useState("Wed");
  const say = (text: string) => { setToast(text); window.setTimeout(() => setToast(null), 1600); };
  const flip = (key: string) => setOpen(all => ({ ...all, [key]: !all[key] }));

  const evangelism = reached > 0 || online.length > 0;
  const counted = [watches.length > 0, read, listened, answered, evangelism, followed > 0, meeting];
  const done = counted.filter(Boolean).length, total = counted.length;

  const pill = (key: string, count?: string) => {
    const family = FAMILIES[key]!; const Icon = family.icon;
    return <li key={`${key}-pill`} aria-hidden="true" className={styles.pill} style={{ "--bg": family.bg, "--fg": family.fg } as CSSProperties}><Icon strokeWidth={2} />{family.label}{count ? <small>· {count}</small> : null}</li>;
  };
  /** The one round control on the right. */
  const control = (kind: "check" | "done" | "play" | "plus" | "more" | "go" | "share", label: string, onClick: () => void, expanded?: boolean) => {
    const glyph = { check: null, done: <CheckIcon strokeWidth={3} />, play: <PlayIcon />, plus: <PlusIcon strokeWidth={2.4} />, more: <ChevronDownIcon strokeWidth={2.4} />, go: <ChevronRightIcon strokeWidth={2.4} />, share: <Share2Icon strokeWidth={2.2} /> }[kind];
    return <button type="button" className={styles.control} data-kind={kind} aria-label={label} aria-expanded={expanded} onClick={onClick}><i>{glyph}</i></button>;
  };
  const row = (key: string, title: string, line: string, isDone: boolean, right: ReactNode, opts: { onWords?: () => void; steps?: [number, number]; subs?: ReactNode } = {}) =>
    <li key={key} className={styles.row} data-done={isDone ? "" : undefined}>
      <div className={styles.main}>
        {TASK[key] ? (() => { const look = FAMILIES[TASK[key]!.family]!; const Icon = TASK[key]!.icon; return <span className={styles.tile} style={{ background: look.bg, color: look.fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>; })() : null}
        <button type="button" className={styles.words} onClick={opts.onWords ?? (() => undefined)} disabled={!opts.onWords}>
          <b>{title}</b><span>{line}</span>
          {opts.steps ? <span className={styles.steps} style={{ "--share": `${(opts.steps[0] / opts.steps[1]) * 100}%` } as CSSProperties}><i />{opts.steps[0]}/{opts.steps[1]}</span> : null}
        </button>
        {right}
      </div>
      {opts.subs ? <div className={styles.fold} data-open={open[key] ? "" : undefined}><div><ul className={styles.subs}>{opts.subs}</ul></div></div> : null}
    </li>;
  const sub = (key: string, label: ReactNode, right: ReactNode) => <li key={key} className={styles.sub}><span>{label}</span>{right}</li>;

  return <div className={styles.page}>
    <h1 className={styles.title}>Welcome, Tolu<span>{done === total ? "You’re all done for today" : "It’s another day in God’s purpose"}</span></h1>
    <p className={styles.lead}>{!done ? "You have these tasks to complete today" : done === total ? `All ${total} done. Well done` : `${done} of ${total} done. Keep going`}
      <span className={styles.count}><SparklesIcon aria-hidden="true" />{done} / {total}</span></p>

    <div className={styles.week} role="group" aria-label="This week">
      {WEEK.map(day => <button key={day.d} type="button" className={styles.day} disabled={day.n > 21} aria-pressed={picked === day.d}
        data-today={day.today ? "" : undefined} data-some={day.some ? "" : undefined} onClick={() => { setPicked(day.d); if (!day.today) say(`Opens what ${day.d} held, as now`); }}>
        <span>{day.d}</span><b>{day.n}</b>
      </button>)}
    </div>

    <ol className={styles.list} aria-label="Today’s tasks">
      {pill("devotion", `${[watches.length > 0, read].filter(Boolean).length} of 2`)}
      {row("prayer", "Prayer Watch", watches.length ? `${watches.length} of 3 watches kept` : "Next watch at 12:30 pm", watches.length > 0,
        control("more", open.prayer ? "Hide the watches" : "Show the watches", () => flip("prayer"), Boolean(open.prayer)),
        { steps: [watches.length, 3], onWords: () => flip("prayer"), subs: <>
          {WATCHES.map(watch => { const on = watches.includes(watch.id); return sub(watch.id, <>{watch.label}<small>{watch.time}</small></>,
            control(on ? "done" : "check", on ? `${watch.label} kept` : `Tick ${watch.label}`, () => setWatches(list => on ? list.filter(id => id !== watch.id) : [...list, watch.id]))); })}
          <li><button type="button" className={styles.subLink} onClick={() => say("Opens Another time, as now")}>Another time</button></li>
        </> })}
      {row("bible", "Bible reading", read ? "Read Romans 5–6" : "Romans 5–6 · 2 chapters", read,
        control(read ? "done" : "check", read ? "Read" : "I’ve read it", () => setRead(value => !value)),
        { onWords: () => say("Opens the Bible sheet: read something else") })}

      {pill("learning", `${[listened, answered].filter(Boolean).length} of 2`)}
      {row("teaching", "Hearing the word", listened ? "Listened · Biblical Origin and Ontology" : "Level 1 · Biblical Origin and Ontology · 52 min", listened,
        // Listen, and beside it the same tick as every other task (user, 11 December 2026): mark it listened when
        // it was heard somewhere else. Listening through the player still ticks it by itself.
        <span className={styles.pair}>
          {control("play", listened ? "Listen again" : "Listen", () => say("Opens the teaching to listen"))}
          {control(listened ? "done" : "check", listened ? "Listened" : "Mark as listened", () => setListened(value => !value))}
        </span>)}
      {row("assessment", "What did you learn today", answered ? "Answered" : "A few questions on today’s teaching", answered,
        control(answered ? "done" : "go", answered ? "View your answers" : "Answer", () => setAnswered(true)))}
      {row("share", "Share what you learnt", "A card or a short video from today", false,
        control("share", "Share it", () => say("Opens the share dialog")))}

      {pill("ministry", `${[evangelism, followed > 0].filter(Boolean).length} of 2`)}
      {row("evangelism", "Evangelism", [reached ? `${reached} ${reached === 1 ? "person" : "people"} reached` : null, online.length ? `Shared on ${online.join(", ")}` : null].filter(Boolean).join(" · ") || "In person or online", evangelism,
        control("more", open.evangelism ? "Hide in person and online" : "Show in person and online", () => flip("evangelism"), Boolean(open.evangelism)),
        { onWords: () => flip("evangelism"), subs: <>
          {sub("person", <>In person<small>{reached ? `${reached} reached` : "Who heard the gospel from you?"}</small></>, control(reached ? "done" : "plus", "Add people", () => setReached(n => n + 1)))}
          {sub("online", <>Online<small>{online.length ? online.join(", ") : "WhatsApp, TikTok and the rest"}</small></>, control(online.length ? "done" : "plus", "Where you shared online", () => setOnline(list => list.length ? [] : ["WhatsApp"])))}
        </> })}
      {row("discipleship", "Discipleship", followed ? `${followed} followed up` : "Who did you follow up today?", followed > 0,
        control(followed ? "done" : "plus", "Add people", () => setFollowed(n => n + 1)))}

      {pill("fellowship", `${meeting ? 1 : 0} of 1`)}
      {row("meetings", "Meetings", meeting ? "Sunday service" : "A service or meeting you attended", meeting,
        control(meeting ? "done" : "plus", "Add a meeting", () => setMeeting(value => !value)))}

      {pill("optional")}
      {row("assignment", "Natural assignment", assignment ? "Added for today" : "Your work or studies today", assignment,
        control(assignment ? "done" : "plus", "Add it", () => setAssignment(value => !value)))}
    </ol>

    <p className={styles.note}>Mockup: each round control does what its row does today (ticks a watch, logs today’s reading, plays the teaching, opens a sheet). Tapping a row’s words opens its sheet. Below this, as now: Invite someone and the month’s leaderboard.</p>
    {toast ? <p className={styles.toast} role="status">{toast}</p> : null}
  </div>;
}
