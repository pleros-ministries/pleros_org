"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { BookOpenIcon, BriefcaseIcon, CheckIcon, ChevronDownIcon, GlobeIcon, VideoIcon, ImageIcon, GraduationCapIcon, HeartHandshakeIcon, DoorOpenIcon, HandHeartIcon, HeadphonesIcon, MegaphoneIcon, PenLineIcon, Share2Icon, UsersIcon, type LucideIcon } from "lucide-react";

import base from "../home-tasks/tasks.module.css";
import styles from "./boxes.module.css";

type Watch = "morning" | "afternoon" | "evening";
type Key = "prayer" | "bible" | "teaching" | "assessment" | "share" | "online" | "evangelism" | "discipleship" | "meetings";
type Day = { prayer: Watch[]; bible: boolean; teaching: boolean; assessment: boolean; share: "" | "card" | "video"; online: string[]; evangelism: number; discipleship: number; meetings: "none" | "there" | "nil"; assignment: boolean };

const WATCHES: { key: Watch; label: string; time: string }[] = [
  { key: "morning", label: "Morning", time: "5:30 am" }, { key: "afternoon", label: "Afternoon", time: "12:30 pm" }, { key: "evening", label: "Evening", time: "8:30 pm" },
];
const PLACES = ["WhatsApp", "Instagram", "Facebook", "X", "TikTok", "YouTube", "Other"];
const EMPTY: Day = { prayer: [], bible: false, teaching: false, assessment: false, share: "", online: [], evangelism: 0, discipleship: 0, meetings: "none", assignment: false };
const FULL: Day = { prayer: ["morning", "afternoon", "evening"], bible: true, teaching: true, assessment: true, share: "card", online: ["WhatsApp"], evangelism: 2, discipleship: 1, meetings: "there", assignment: true };

/** This week, Monday first; Thursday 10 December is today. Sample data only. */
const WEEK = [
  { key: "2026-12-07", short: "Mon", date: 7, long: "Monday 7 December", day: { ...FULL, online: [], discipleship: 0 } },
  { key: "2026-12-08", short: "Tue", date: 8, long: "Tuesday 8 December", day: FULL },
  { key: "2026-12-09", short: "Wed", date: 9, long: "Wednesday 9 December", day: { ...EMPTY, prayer: ["morning"] as Watch[], bible: true, teaching: true } },
  { key: "2026-12-10", short: "Thu", date: 10, long: "Today", day: EMPTY },
  { key: "2026-12-11", short: "Fri", date: 11, long: "", day: EMPTY },
  { key: "2026-12-12", short: "Sat", date: 12, long: "", day: EMPTY },
  { key: "2026-12-13", short: "Sun", date: 13, long: "", day: EMPTY },
];
const TODAY = "2026-12-10";

const done = (key: Key, day: Day) => key === "prayer" ? day.prayer.length > 0 : key === "share" ? day.share !== "" : key === "online" ? day.online.length > 0 : key === "evangelism" ? day.evangelism > 0 : key === "discipleship" ? day.discipleship > 0 : key === "meetings" ? day.meetings !== "none" : day[key];
const ICONS: Record<Key | "assignment", LucideIcon> = { prayer: HandHeartIcon, bible: BookOpenIcon, teaching: HeadphonesIcon, assessment: PenLineIcon, share: Share2Icon, online: GlobeIcon, evangelism: MegaphoneIcon, discipleship: UsersIcon, meetings: DoorOpenIcon, assignment: BriefcaseIcon };
/** Family colours, from My reports: devotion blue, learning coral (the SOGP gem), ministry sage, meetings rose, the assignment sand. */
const TONES: Record<Key | "assignment", [string, string]> = {
  prayer: ["#e4ebfd", "#2331ae"], bible: ["#e4ebfd", "#2331ae"],
  teaching: ["#fbe3da", "#a8432c"], assessment: ["#fbe3da", "#a8432c"], share: ["#fbe3da", "#a8432c"],
  online: ["#dcefe3", "#1f6b45"], evangelism: ["#dcefe3", "#1f6b45"], discipleship: ["#dcefe3", "#1f6b45"],
  meetings: ["#f6d9de", "#7a2e45"], assignment: ["#f0dcb4", "#5a3d0c"],
};
/** Quiet labels over the list (Lovi); the numbers still run through in the day's order. */
const FAMILIES: { label: string; keys: Key[]; icon: LucideIcon }[] = [
  { label: "Devotion", keys: ["prayer", "bible"], icon: HandHeartIcon }, { label: "Learning", keys: ["teaching", "assessment", "share"], icon: GraduationCapIcon },
  { label: "Ministry", keys: ["online", "evangelism", "discipleship"], icon: HeartHandshakeIcon }, { label: "Fellowship", keys: ["meetings"], icon: UsersIcon },
];
const FAMILY_OF = Object.fromEntries(FAMILIES.flatMap(family => family.keys.map(key => [key, family.label]))) as Record<Key, string>;
const ORDER: Key[] = ["prayer", "bible", "teaching", "assessment", "share", "online", "evangelism", "discipleship", "meetings"];

export function HomeBoxesMockup() {
  const [days, setDays] = useState(() => Object.fromEntries(WEEK.map(item => [item.key, item.day])) as Record<string, Day>);
  const [picked, setPicked] = useState(TODAY);
  const [range, setRange] = useState(false);
  const [marks, setMarks] = useState<"numbers" | "icons">("numbers");
  const [showDone, setShowDone] = useState(false);
  const [labels, setLabels] = useState<"inside" | "headings">("inside");
  const mark = (key: Key | "assignment", index: number | null, isDone: boolean) => { const Icon = ICONS[key]; if (marks === "icons") return <><Icon strokeWidth={1.9} />{isDone ? <i className={styles.badge}><CheckIcon strokeWidth={3.4} /></i> : null}</>; return isDone ? <CheckIcon strokeWidth={3} /> : index === null ? null : index + 1; };
  const tone = (key: Key | "assignment") => ({ "--chip-bg": TONES[key][0], "--chip-fg": TONES[key][1] }) as CSSProperties;
  const day = days[picked]!;
  const isToday = picked === TODAY;
  const set = (patch: Partial<Day>) => setDays(all => ({ ...all, [picked]: { ...all[picked]!, ...patch } }));
  const count = ORDER.filter(key => done(key, day)).length;
  const lead = !count ? "You have these tasks to complete today" : count === ORDER.length ? `All ${ORDER.length} done. Well done` : `${count} of ${ORDER.length} done. Keep going`;
  const pickedDay = WEEK.find(item => item.key === picked)!;

  const box = (key: Key, index: number, title: string, line: ReactNode, body?: ReactNode, full = false) => <li key={key} className={styles.box} style={tone(key)} data-done={done(key, day) ? "" : undefined}>
    <span className={styles.num} aria-hidden="true">{mark(key, index, done(key, day))}</span>
    <span className={styles.copy}>{labels === "inside" ? <em className={styles.eyebrow}>{FAMILY_OF[key]}</em> : null}<b>{title}</b><span>{line}</span></span>
    {body ? <div className={styles.body} data-full={full ? "" : undefined}>{body}</div> : null}
  </li>;
  const toggle = (on: boolean, label: string, onLabel: string, flip: () => void, primary = false) =>
    <button type="button" className={on ? styles.secondary : primary ? styles.primary : styles.secondary} aria-pressed={on} onClick={flip}>{on ? <><CheckIcon strokeWidth={2.6} aria-hidden="true" />{onLabel}</> : label}</button>;

  const boxes: Record<Key, ReactNode> = {
    prayer: box("prayer", 0, "Prayer Watch", day.prayer.length ? `${day.prayer.length} of 3 watches kept` : "Tap each watch you kept",
        <div className={styles.watches}>{WATCHES.map(watch => {
          const on = day.prayer.includes(watch.key);
          return <button key={watch.key} type="button" className={styles.watch} aria-pressed={on} onClick={() => set({ prayer: on ? day.prayer.filter(item => item !== watch.key) : [...day.prayer, watch.key] })}>
            <i aria-hidden="true">{on ? <CheckIcon strokeWidth={3} /> : null}</i><span>{watch.label}<small>{watch.time}</small></span>
          </button>;
        })}</div>, true),
    bible: box("bible", 1, "Bible reading", day.bible ? "Read Romans 5–6" : "Romans 5–6 · 2 chapters", <>
        {toggle(day.bible, "I’ve read it", "Read", () => set({ bible: !day.bible }))}
        <button type="button" className={styles.quiet} onClick={() => setRange(open => !open)}>{range ? "Done" : "I read something else"}</button>
        <div className={styles.fold} data-open={range ? "" : undefined}><div>
          <div className={styles.range}>
            <label>Started at<input defaultValue="Romans 5" /></label>
            <label>Finished at<input defaultValue="Romans 6" /></label>
          </div>
        </div></div>
      </>),
    teaching: box("teaching", 2, "Hearing the word", day.teaching ? "Listened · The Walk of Faith" : "Level 1 · The Walk of Faith · 52 min", <>
        <a className={day.teaching ? styles.secondary : styles.primary} href="#"><HeadphonesIcon aria-hidden="true" />{day.teaching ? "Listen again" : "Listen"}</a>
        {toggle(day.teaching, "I’ve listened", "Listened", () => set({ teaching: !day.teaching }))}
      </>),
    assessment: box("assessment", 3, "What did you learn today", day.assessment ? "Answered" : "Three questions and a few lines on today’s teaching",
        toggle(day.assessment, "Answer", "Answered", () => set({ assessment: !day.assessment }))),
    // Its own task (Pastor, 11 December 2026): the reflection card or short video from the lesson sidebar.
    share: box("share", 4, "Share what you learnt", day.share === "card" ? "Shared a card" : day.share === "video" ? "Shared a video" : "Turn one thing from today into a card or a short video", <>
        <button type="button" className={styles.secondary} aria-pressed={day.share === "card"} onClick={() => set({ share: day.share === "card" ? "" : "card" })}>{day.share === "card" ? <CheckIcon strokeWidth={2.6} aria-hidden="true" /> : <ImageIcon aria-hidden="true" />}Write a card</button>
        <button type="button" className={styles.secondary} aria-pressed={day.share === "video"} onClick={() => set({ share: day.share === "video" ? "" : "video" })}>{day.share === "video" ? <CheckIcon strokeWidth={2.6} aria-hidden="true" /> : <VideoIcon aria-hidden="true" />}Record a video</button>
      </>),
    online: box("online", 5, "Online ministry", day.online.length ? `Shared on ${day.online.join(", ")}` : "Where did you share the word online today?",
        <>{PLACES.map(place => {
          const on = day.online.includes(place);
          return <button key={place} type="button" className={styles.secondary} aria-pressed={on} onClick={() => set({ online: on ? day.online.filter(item => item !== place) : [...day.online, place] })}>{on ? <CheckIcon strokeWidth={2.6} aria-hidden="true" /> : null}{place}</button>;
        })}</>),
    evangelism: box("evangelism", 6, "Evangelism", day.evangelism ? `${day.evangelism} ${day.evangelism === 1 ? "person" : "people"} reached` : "Who did you share the gospel with?",
        <button type="button" className={styles.secondary} onClick={() => set({ evangelism: day.evangelism + 1 })}>{day.evangelism ? "Add someone" : "Add people"}</button>),
    discipleship: box("discipleship", 7, "Discipleship", day.discipleship ? `${day.discipleship} ${day.discipleship === 1 ? "person" : "people"} discipled` : "Who did you follow up today?",
        <button type="button" className={styles.secondary} onClick={() => set({ discipleship: day.discipleship + 1 })}>{day.discipleship ? "Add someone" : "Add people"}</button>),
    meetings: box("meetings", 8, "Meetings", day.meetings === "there" ? "Sunday service" : day.meetings === "nil" ? "No meeting today" : "A service or meeting you attended", <>
        {toggle(day.meetings === "there", "I was there", "Attended", () => set({ meetings: day.meetings === "there" ? "none" : "there" }))}
        {day.meetings === "none" ? <button type="button" className={styles.quiet} onClick={() => set({ meetings: "nil" })}>No meeting today</button> : null}
      </>),
  };
  const assignmentBox = <li key="assignment" className={styles.box} style={tone("assignment")} data-done={day.assignment ? "" : undefined}>
    <span className={styles.num} aria-hidden="true">{mark("assignment", null, day.assignment)}</span>
    <span className={styles.copy}>{labels === "inside" ? <em className={styles.eyebrow}>If you’d like</em> : null}<b>Natural assignment</b><span>{day.assignment ? "Added for today" : "Your work or studies today"}</span></span>
    <div className={styles.body}>{toggle(day.assignment, "Add it", "Added", () => set({ assignment: !day.assignment }), false)}</div>
  </li>;
  // Prayer Watch stays out until all three watches are kept, so the rest can still be ticked.
  const folded = (key: Key) => key === "prayer" ? day.prayer.length === 3 : done(key, day);
  const doneKeys = ORDER.filter(folded);

  return <div className={base.page}>
    <div className={base.switch} role="group" aria-label="Mark each task with">
      <button type="button" aria-pressed={marks === "numbers"} onClick={() => setMarks("numbers")}>Numbers</button>
      <button type="button" aria-pressed={marks === "icons"} onClick={() => setMarks("icons")}>Icons</button>
    </div>
    <div className={base.switch} role="group" aria-label="Show the family" style={{ marginTop: -12 }}>
      <button type="button" aria-pressed={labels === "inside"} onClick={() => setLabels("inside")}>In each box</button>
      <button type="button" aria-pressed={labels === "headings"} onClick={() => setLabels("headings")}>As headings</button>
    </div>
    <h1 className={base.title}>Welcome, Tolu<span>{isToday ? (count === ORDER.length ? "You’re all done for today" : "It’s another day in God’s purpose") : pickedDay.long}</span></h1>
    <p className={base.lead}>{isToday ? lead : `${count} of ${ORDER.length} done that day`}</p>

    {/* The calendar under the welcome (Pastor, 11 December 2026): tap a day to see what it held. */}
    <div className={styles.week} role="group" aria-label="This week">
      {WEEK.map(item => {
        const later = item.key > TODAY;
        const n = ORDER.filter(key => done(key, days[item.key]!)).length;
        return <button key={item.key} type="button" className={styles.day} aria-pressed={picked === item.key} disabled={later} onClick={() => setPicked(item.key)}
          data-today={item.key === TODAY ? "" : undefined} data-later={later ? "" : undefined} data-full={!later && n === ORDER.length ? "" : undefined} data-some={!later && n > 0 && n < ORDER.length ? "" : undefined}
          aria-label={later ? `${item.short} ${item.date}` : `${item.key === TODAY ? "Today" : item.long}: ${n} of ${ORDER.length} done`}>
          <span>{item.short}</span><b>{item.date}</b><em aria-hidden="true">{later ? null : FAMILIES.filter(family => family.keys.some(key => done(key, days[item.key]!))).map(family => <i key={family.label} style={{ background: TONES[family.keys[0]!][1] }} />)}</em>
        </button>;
      })}
    </div>
    {!isToday ? <p className={styles.dayNote}>You can still change this day. <button type="button" onClick={() => setPicked(TODAY)}>Back to today</button></p> : null}

    <div className={base.track} aria-hidden="true">{ORDER.map((key, index) => <i key={key} data-on={index < count ? "" : undefined} />)}</div>

    <ol className={styles.list} data-icons={marks === "icons" ? "" : undefined} data-inside={labels === "inside" ? "" : undefined} aria-label={isToday ? "Today’s tasks" : `Tasks for ${pickedDay.long}`}>
      {/* What's left, under quiet family labels (Lovi); finished ones fold into Done (Tiimo). */}
      {FAMILIES.map(family => {
        const left = family.keys.filter(key => !folded(key));
        if (!left.length) return null;
        const kept = family.keys.length - left.length;
        // Headings in the dashboard's own section style, with how far the family has got on the right.
        return labels === "headings"
          ? [<li key={family.label} aria-hidden="true" className={styles.familyHead}><span><i style={{ background: TONES[family.keys[0]!][0], color: TONES[family.keys[0]!][1] }}><family.icon strokeWidth={2} /></i>{family.label}</span><small>{kept} of {family.keys.length}</small></li>, ...left.map(key => boxes[key])]
          : left.map(key => boxes[key]);
      })}
      {!day.assignment ? (labels === "headings" ? [<li key="optional-label" aria-hidden="true" className={styles.familyHead}><span><i style={{ background: TONES.assignment[0], color: TONES.assignment[1] }}><BriefcaseIcon strokeWidth={2} /></i>If you’d like</span></li>, assignmentBox] : assignmentBox) : null}
    </ol>

    {doneKeys.length || day.assignment ? <section className={styles.doneWrap} aria-label="Done">
      <button type="button" className={styles.doneToggle} aria-expanded={showDone} onClick={() => setShowDone(open => !open)}>
        Done ({doneKeys.length + (day.assignment ? 1 : 0)})<ChevronDownIcon aria-hidden="true" />
      </button>
      <div className={styles.fold} data-open={showDone ? "" : undefined}><div>
        <ol className={styles.list} data-icons={marks === "icons" ? "" : undefined} data-inside={labels === "inside" ? "" : undefined} style={{ marginTop: 10 }}>
          {doneKeys.map(key => boxes[key])}
          {day.assignment ? assignmentBox : null}
        </ol>
      </div></div>
    </section> : null}


    <p className={base.optional} style={{ marginTop: 24 }}>Below this, as now: Invite someone to Pleros, then the month’s leaderboard. In the real Home, Evangelism, Discipleship and the assessment open their sheets; here a tap only ticks them. Online ministry is a new report part and needs the Pastor’s list of places.</p>
  </div>;
}
