"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { AwardIcon, BookOpenIcon, CheckIcon, ChevronDownIcon, ChevronRightIcon, HeadphonesIcon, HistoryIcon, MessageCircleQuestionIcon, PenLineIcon, PlayIcon, RouteIcon, Share2Icon, VideoIcon, type LucideIcon } from "lucide-react";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import paths from "@/components/sogp/learning/learning-paths.module.css";
import styles from "./mock.module.css";

export type CourseKey = "doctrinal" | "podcast" | "video";
type StepKey = "hear" | "assessment" | "written" | "share";
type Step = { key: StepKey; title: string; line: string };
type Course = { name: string; line: string; unit: string; noun: string; verb: "Listen" | "Watch"; done: string; before: number; minutes: number; items: string[]; steps: Step[]; icon: LucideIcon; tint: [string, string] };

const ASSESSMENT: Step = { key: "assessment", title: "Assessment", line: "A few questions on this teaching" };
const WRITTEN: Step = { key: "written", title: "Written response", line: "What it means for you, in your words" };
const SHARE: Step = { key: "share", title: "Share what you learnt", line: "A reflection card or a short video" };

/** Real teaching, series and video titles; the progress and lengths are sample data. */
const COURSES: Record<CourseKey, Course> = {
  doctrinal: { name: "Doctrinal path", line: "A teaching, assessment and written response each day", unit: "Level 2 · Doctrinal summaries", noun: "teaching", verb: "Listen", done: "Listened", before: 3, minutes: 48, icon: BookOpenIcon, tint: ["#e3eaff", "#2f5be0"], steps: [ASSESSMENT, WRITTEN],
    items: ["Introduction to Doctrinal Summaries", "Bibliology", "God and His Eternal Purpose", "Biblical Origin and Ontology", "Sin and Its Implication", "God’s Wisdom Towards Redemption", "Christology", "Redemption", "Church and Its Mission", "Eschatology", "The New Creation"] },
  podcast: { name: "Podcast", line: "An episode or two each day", unit: "The Reality of God’s Purpose", noun: "episode", verb: "Listen", done: "Listened", before: 4, minutes: 15, icon: HeadphonesIcon, tint: ["#e1f1ff", "#1877c9"], steps: [SHARE],
    items: Array.from({ length: 12 }, (_, index) => `The Reality of God’s Purpose (Part ${index + 1})`) },
  video: { name: "Video series", line: "Short videos, starting with Discipleship foundations", unit: "Discipleship foundations", noun: "video", verb: "Watch", done: "Watched", before: 2, minutes: 12, icon: VideoIcon, tint: ["#fde8f1", "#c23a7a"], steps: [SHARE],
    items: ["Salvation", "Baptism of the Holy Ghost", "Healing", "Intro to God’s Purpose", "The New Creation", "Assignment", "Spiritual Growth", "Faithstand", "Discipline", "Local Church"] },
};
const KEYS = Object.keys(COURSES) as CourseKey[];

const VIEWS = [
  ["Today’s steps", "You Home’s numbered rows, for learning only: hear it, then answer it"],
  ["Welcome, then today", "A warm welcome, today’s steps from 1, then change path, ask and certificate; the level waits at the foot"],
  ["What needs you", "Community Home’s rows: one line for each part of learning, with what’s waiting"],
  ["Listen or watch", "Video beside audio at the top, then what to do after"],
  ["Pick up where you left off", "All three ways to learn as equals, each remembering your place"],
] as const;

type Sheet = "path" | "ask" | null;
/** What one phone remembers: the path it's on and what's been ticked. */
function useLearning(initial: CourseKey) {
  const [course, setCourse] = useState<CourseKey>(initial);
  const [ticked, setTicked] = useState<string[]>([]);
  const [sheet, setSheet] = useState<Sheet>(null);
  const is = (step: StepKey, key = course) => ticked.includes(`${key}-${step}`);
  const tick = (step: StepKey, key = course) => setTicked(list => list.includes(`${key}-${step}`) ? list.filter(item => item !== `${key}-${step}`) : [...list, `${key}-${step}`]);
  const heard = (key: CourseKey) => COURSES[key].before + (is("hear", key) ? 1 : 0);
  return { course, setCourse, data: COURSES[course], is, tick, heard, sheet, setSheet };
}
type Learning = ReturnType<typeof useLearning>;

const current = (course: Course) => course.items[course.before]!;
const share = (value: number) => ({ "--share": `${Math.round(value * 100)}%` }) as CSSProperties;

function Tick({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <button type="button" className={rows.control} data-kind={on ? "done" : "check"} aria-pressed={on} aria-label={label} onClick={onClick}><i>{on ? <CheckIcon strokeWidth={3} /> : null}</i></button>;
}
function Play({ course }: { course: Course }) {
  return <button type="button" className={rows.control} data-kind="play" aria-label={`${course.verb} to ${current(course)}`.replace("Watch to", "Watch")}><i><PlayIcon /></i></button>;
}
function Pair({ learning, on = learning.course }: { learning: Learning; on?: CourseKey }) {
  const course = COURSES[on];
  return <span className={rows.pair}><Play course={course} /><Tick on={learning.is("hear", on)} label={`Mark ${current(course)} as ${course.done.toLowerCase()}`} onClick={() => learning.tick("hear", on)} /></span>;
}
function Pill({ children, count, tint }: { children: ReactNode; count?: string; tint: [string, string] }) {
  return <li className={rows.pill} style={{ "--bg": tint[0], "--fg": tint[1] } as CSSProperties}>{children}{count ? <small>· {count}</small> : null}</li>;
}
function Row({ lead, title, line, done, control, onClick, children }: { lead: ReactNode; title: string; line: ReactNode; done?: boolean; control?: ReactNode; onClick?: () => void; children?: ReactNode }) {
  return <li className={rows.row} data-done={done ? "" : undefined}>
    <div className={rows.main}>{lead}<button type="button" className={rows.words} onClick={onClick} disabled={!onClick}><b>{title}</b>{typeof line === "string" ? <span>{line}</span> : line}</button>{control}</div>
    {children}
  </li>;
}
const Num = ({ value, tint, quiet }: { value: number; tint?: [string, string]; quiet?: boolean }) => <span className={rows.number} style={quiet ? { background: "#f1f2f5", color: "#58657a" } : { background: tint?.[0], color: tint?.[1] }}>{value}</span>;
const Tile = ({ icon: Icon, tint }: { icon: LucideIcon; tint: [string, string] }) => <span className={rows.tile} style={{ background: tint[0], color: tint[1] }} aria-hidden="true"><Icon strokeWidth={2} /></span>;
const Go = ({ label, onClick }: { label: string; onClick?: () => void }) => <button type="button" className={rows.control} data-kind="go" aria-label={label} onClick={onClick}><i><ChevronRightIcon strokeWidth={2.4} /></i></button>;
const Bar = ({ value }: { value: number }) => <span className={styles.bar} style={share(value)} aria-hidden="true"><i /></span>;

function Hero({ title, line, children }: { title: string; line: string; children?: ReactNode }) {
  return <div className={styles.hero}><h2 className={styles.title}>{title}</h2><p>{line}</p>{children}</div>;
}

/** What you're on right now, as one strip: play, the title, how far in. */
function NowStrip({ learning, play = true }: { learning: Learning; play?: boolean }) {
  const { data } = learning, done = learning.is("hear");
  return <div className={styles.now} data-plain={play ? undefined : ""}>
    {play ? <Play course={data} /> : null}
    <div><small>{done ? data.done : `${data.verb === "Watch" ? "Watching" : "Listening"} now`}</small><b>{current(data)}</b><span className={styles.nowBar}><Bar value={done ? 1 : .35} /><em>{done ? "Done" : `${Math.round(data.minutes * .65)} min left`}</em></span></div>
    <Tick on={done} label={`Mark as ${data.done.toLowerCase()}`} onClick={() => learning.tick("hear")} />
  </div>;
}

const STEP_ICON: Record<StepKey, LucideIcon> = { hear: HeadphonesIcon, assessment: CheckIcon, written: PenLineIcon, share: Share2Icon };
const certificate = (learning: Learning) => `${5 + learning.heard("doctrinal")} of 50 PPC teachings done`;

/** The four places Learning always leads to, as Community Home's rows. */
function Places({ learning, path = true }: { learning: Learning; path?: boolean }) {
  return <>
    {path ? <Row lead={<Tile icon={RouteIcon} tint={["#e9efff", "#2f5be0"]} />} title="Change path" line={`You’re on ${learning.data.name === "Doctrinal path" ? "the Doctrinal path" : learning.data.name === "Podcast" ? "the Podcast path" : "the Video series"}`} onClick={() => learning.setSheet("path")} control={<Go label="Change path" onClick={() => learning.setSheet("path")} />} /> : null}
    <Row lead={<Tile icon={MessageCircleQuestionIcon} tint={["#e1f1ff", "#1877c9"]} />} title="Ask a question" line="About anything you’re learning" onClick={() => learning.setSheet("ask")} control={<Go label="Ask a question" onClick={() => learning.setSheet("ask")} />} />
    <Row lead={<Tile icon={AwardIcon} tint={["#fff1d6", "#8a5300"]} />} title="Certificate" line={certificate(learning)} control={<Go label="Open Certificate" />} />
    <Row lead={<Tile icon={HistoryIcon} tint={["#eceef2", "#3d4553"]} />} title="History" line="What you’ve finished so far" control={<Go label="Open History" />} />
  </>;
}

/** 1. You Home's numbered rows, for learning only. */
function TodaysSteps({ learning }: { learning: Learning }) {
  const { data } = learning, done = [learning.is("hear"), ...data.steps.map(step => learning.is(step.key))].filter(Boolean).length, total = data.steps.length + 1;
  return <>
    <Hero title={done === total ? "Daniel, you’re done for today" : `Daniel, continue your ${data.name === "Doctrinal path" ? data.name : data.name.toLowerCase()}`} line={data.unit}>
      <div className={styles.track} role="img" aria-label={`${learning.heard(learning.course)} of ${data.items.length} done`}>{data.items.map((item, index) => <i key={item} data-on={index < learning.heard(learning.course) || undefined} data-now={index === data.before || undefined} />)}</div>
      <p className={styles.trackLine}>{learning.heard(learning.course)} of {data.items.length} {data.noun}s {data.done.toLowerCase()}</p>
    </Hero>
    <ol className={rows.list}>
      <Pill tint={["#e9efff", "#2f5be0"]} count={`${done} of ${total}`}>Today</Pill>
      <Row lead={<Num value={1} tint={["#e3eaff", "#2f5be0"]} />} title={current(data)} line={learning.is("hear") ? data.done : `${data.verb} · ${data.minutes} min`} done={learning.is("hear")} control={<Pair learning={learning} />} />
      {data.steps.map((step, index) => <Row key={step.key} lead={<Num value={index + 2} tint={["#e3eaff", "#2f5be0"]} />} title={step.title} line={learning.is(step.key) ? "Done" : step.line} done={learning.is(step.key)} onClick={() => learning.tick(step.key)} control={learning.is(step.key) ? <Tick on label={`${step.title} done`} onClick={() => learning.tick(step.key)} /> : <Go label={step.title} onClick={() => learning.tick(step.key)} />} />)}
      <Pill tint={["#fff1d6", "#8a5300"]}>Your learning</Pill>
      <Places learning={learning} />
    </ol>
  </>;
}

/** 2. A welcome, today's steps from 1, the places learning leads to, and the level kept quiet at the foot (user, 27 December 2026). */
function WelcomeToday({ learning }: { learning: Learning }) {
  const { data } = learning, heard = learning.is("hear");
  const [open, setOpen] = useState(false);
  const total = data.steps.length + 1, done = [heard, ...data.steps.map(step => learning.is(step.key))].filter(Boolean).length;
  const count = learning.heard(learning.course);
  const tint: [string, string] = ["#e3eaff", "#2f5be0"];
  return <>
    <div className={styles.hero}>
      <h2 className={styles.title}>Welcome, Daniel<span>{done === total ? "You’re all done for today" : done ? `Carry on with today’s ${data.noun}` : `Here’s today’s ${data.noun} for you`}</span></h2>
      <p>{done === total ? "Well done. Come back tomorrow for the next one" : `${done} of ${total} done`}</p>
    </div>
    <ol className={rows.list} aria-label="Your learning">
      <Row lead={<Num value={1} tint={tint} />} title={current(data)} done={heard} control={<Pair learning={learning} />}
        line={heard ? data.done : <span className={styles.progress}><Bar value={.35} />{Math.round(data.minutes * .65)} min left</span>} />
      {data.steps.map((step, index) => <Row key={step.key} lead={<Num value={index + 2} tint={tint} />} title={step.title} line={learning.is(step.key) ? "Done" : step.line} done={learning.is(step.key)} onClick={() => learning.tick(step.key)} control={learning.is(step.key) ? <Tick on label={`${step.title} done`} onClick={() => learning.tick(step.key)} /> : <Go label={step.title} onClick={() => learning.tick(step.key)} />} />)}
      <Pill tint={["#fff1d6", "#8a5300"]}>Your learning</Pill>
      <Places learning={learning} />
    </ol>
    <div className={styles.level}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}><span><b>{data.unit}</b><small>{count} of {data.items.length} {data.done.toLowerCase()}</small></span><ChevronDownIcon /></button>
      <div className={rows.fold} data-open={open ? "" : undefined} inert={!open || undefined}><div>
        <ul className={styles.plain}>{data.items.map((item, index) => <li key={item}><em>{index + 1}</em><span>{item}</span>{index < count ? <CheckIcon strokeWidth={3} aria-label={data.done} /> : index === data.before ? <small>Today</small> : null}</li>)}</ul>
      </div></div>
    </div>
  </>;
}

/** 3. Community Home's rows: each part of learning, and what's waiting in it. */
function WhatNeedsYou({ learning }: { learning: Learning }) {
  const { data } = learning, first = data.steps[0]!, waiting = [!learning.is("hear"), ...data.steps.map(step => !learning.is(step.key))].filter(Boolean).length;
  const chip = (text: string, rest: string) => <span className={rows.lineWithChip}><em className={rows.chip}><i aria-hidden="true" />{text}</em>{rest}</span>;
  return <>
    <Hero title={waiting ? "Daniel, here’s your learning today" : "Daniel, you’re all caught up"} line={waiting ? `${waiting} ${waiting === 1 ? "thing" : "things"} left on ${current(data)}` : `Next is ${data.items[data.before + 1]}`} />
    <ol className={rows.list}>
      <Row lead={<Tile icon={data.icon} tint={data.tint} />} title={current(data)} line={learning.is("hear") ? data.done : chip(data.verb === "Watch" ? "Not watched yet" : "Not listened yet", `${data.minutes} min`)} done={learning.is("hear")} control={<Pair learning={learning} />} />
      {data.steps.map(step => <Row key={step.key} lead={<Tile icon={STEP_ICON[step.key]} tint={step.key === "written" ? ["#fde8f1", "#c23a7a"] : ["#e9efff", "#2f5be0"]} />} title={step.title} line={learning.is(step.key) ? "Done for today" : step === first && step.key === "assessment" ? chip("1 to answer", "After you listen") : step.line} done={learning.is(step.key)} onClick={() => learning.tick(step.key)} control={learning.is(step.key) ? <Tick on label={step.title} onClick={() => learning.tick(step.key)} /> : <Go label={step.title} onClick={() => learning.tick(step.key)} />} />)}
      <Row lead={<Tile icon={RouteIcon} tint={["#efeaff", "#6b4fd8"]} />} title={data.name} line={<><span>{data.unit.split(" · ")[0]} · {learning.heard(learning.course)} of {data.items.length}</span><Bar value={learning.heard(learning.course) / data.items.length} /></>} onClick={() => learning.setSheet("path")} control={<button type="button" className={styles.textButton} onClick={() => learning.setSheet("path")}>Change</button>} />
      <Row lead={<Tile icon={MessageCircleQuestionIcon} tint={["#e1f1ff", "#1877c9"]} />} title="Your questions" line="1 new answer · ask another" onClick={() => learning.setSheet("ask")} control={<><span className={rows.badge}>1</span><Go label="Your questions" onClick={() => learning.setSheet("ask")} /></>} />
      <Row lead={<Tile icon={AwardIcon} tint={["#fff1d6", "#8a5300"]} />} title="Certificate" line={certificate(learning)} control={<Go label="Open Certificate" />} />
      <Row lead={<Tile icon={HistoryIcon} tint={["#eceef2", "#3d4553"]} />} title="History" line="What you’ve finished so far" control={<Go label="Open History" />} />
    </ol>
  </>;
}

/** 4. Audio and video side by side at the top, then the next few in whichever is on. */
function ListenOrWatch({ learning }: { learning: Learning }) {
  const { data, course } = learning, watch = course === "video";
  // Listen goes back to the audio they were on, the Doctrinal path or the podcast.
  const [audio, setAudio] = useState<CourseKey>(watch ? "doctrinal" : course);
  if (!watch && audio !== course) setAudio(course);
  return <>
    <Hero title={watch ? "Watch today’s video" : `Listen to today’s ${data.noun}`} line={`${data.unit} · ${learning.heard(course)} of ${data.items.length}`}>
      <div className={`${paths.segmented} ${styles.segmented}`} role="tablist" aria-label="Listen or watch">
        <button type="button" role="tab" aria-selected={!watch} onClick={() => learning.setCourse(audio)}><HeadphonesIcon />Listen</button>
        <button type="button" role="tab" aria-selected={watch} onClick={() => learning.setCourse("video")}><VideoIcon />Watch</button>
      </div>
      {watch ? <button type="button" className={styles.still} aria-label={`Watch ${current(data)}`}><i><PlayIcon /></i></button> : null}
      <NowStrip learning={learning} play={!watch} />
    </Hero>
    <ol className={rows.list}>
      <Pill tint={["#e9efff", "#2f5be0"]}>{watch ? "After you watch" : "After you listen"}</Pill>
      {data.steps.map((step, index) => <Row key={step.key} lead={<Num value={index + 1} tint={["#e3eaff", "#2f5be0"]} />} title={step.title} line={learning.is(step.key) ? "Done" : step.line} done={learning.is(step.key)} onClick={() => learning.tick(step.key)} control={learning.is(step.key) ? <Tick on label={step.title} onClick={() => learning.tick(step.key)} /> : <Go label={step.title} onClick={() => learning.tick(step.key)} />} />)}
      <Pill tint={["#fff1d6", "#8a5300"]}>Your learning</Pill>
      <Places learning={learning} />
    </ol>
  </>;
}

/** 5. Every way to learn as an equal row, each keeping its place and opening to what's next. */
function PickUp({ learning }: { learning: Learning }) {
  const [open, setOpen] = useState<CourseKey | null>(learning.course);
  const order = [learning.course, ...KEYS.filter(key => key !== learning.course)];
  return <>
    <Hero title="Daniel, pick up where you left off" line="Choose any one for today" />
    <ol className={rows.list}>
      {order.map((key, position) => { const course = COURSES[key], heard = learning.heard(key), unfolded = open === key;
        return <Row key={key} lead={<Num value={position + 1} tint={course.tint} />} title={course.name} done={learning.is("hear", key)} onClick={() => setOpen(unfolded ? null : key)}
          line={<><span>{current(course)}</span><span className={styles.progress}><Bar value={heard / course.items.length} />{heard} of {course.items.length}</span></>}
          control={<span className={rows.pair}><Play course={course} /><button type="button" className={rows.control} data-kind="more" aria-expanded={unfolded} aria-label={`${unfolded ? "Hide" : "Show"} ${course.name}`} onClick={() => setOpen(unfolded ? null : key)}><i><ChevronDownIcon strokeWidth={2.4} /></i></button></span>}>
          <div className={rows.fold} data-open={unfolded ? "" : undefined} inert={!unfolded || undefined}><div><ul className={rows.subs}>
            <li className={rows.sub}><span>{course.verb === "Watch" ? "Watched it" : "Listened to it"}<small>{course.minutes} min</small></span><Tick on={learning.is("hear", key)} label={`Mark as ${course.done.toLowerCase()}`} onClick={() => learning.tick("hear", key)} /></li>
            {course.steps.map(step => <li key={step.key} className={rows.sub}><span>{step.title}<small>{learning.is(step.key, key) ? "Done" : step.line}</small></span><Tick on={learning.is(step.key, key)} label={step.title} onClick={() => learning.tick(step.key, key)} /></li>)}
          </ul></div></div>
        </Row>; })}
      <Pill tint={["#fff1d6", "#8a5300"]}>Your learning</Pill>
      <Places learning={learning} path={false} />
    </ol>
  </>;
}

const SCREENS = [TodaysSteps, WelcomeToday, WhatNeedsYou, ListenOrWatch, PickUp];

function Phone({ index, course }: { index: number; course: CourseKey }) {
  const learning = useLearning(course), Screen = SCREENS[index]!, [question, setQuestion] = useState("");
  return <div className={styles.screen}>
    <Screen learning={learning} />
    {learning.sheet === "path" ? <ReportSheet title="Change path" onClose={() => learning.setSheet(null)} footer={close => <button type="button" className={sheetStyles.primary} onClick={close}>Done</button>}>
      {() => <ul className={styles.choices}>{KEYS.map(key => { const item = COURSES[key], on = learning.course === key;
        return <li key={key}><button type="button" aria-pressed={on} onClick={() => learning.setCourse(key)}><Tile icon={item.icon} tint={item.tint} /><span><b>{item.name}</b><small>{item.line}</small></span><i>{on ? <CheckIcon strokeWidth={3} /> : null}</i></button></li>; })}
        <li className={styles.keep}>You keep your place in each one</li></ul>}
    </ReportSheet> : null}
    {learning.sheet === "ask" ? <ReportSheet title="Ask a question" onClose={() => learning.setSheet(null)} footer={close => <button type="button" className={sheetStyles.primary} disabled={!question.trim()} onClick={() => { setQuestion(""); close(); }}>Send</button>}>
      {() => <label className={styles.ask}><span>About {current(learning.data)}</span><textarea rows={4} value={question} onChange={event => setQuestion(event.target.value)} placeholder="What would you like to ask?" /><small>Goes privately to the person who leads your group</small></label>}
    </ReportSheet> : null}
  </div>;
}

export function LearningHomeMockup({ view: firstView, course: firstCourse }: { view: number; course: CourseKey }) {
  const [view, setView] = useState(firstView), [course, setCourse] = useState(firstCourse);
  const shown = view ? [view - 1] : VIEWS.map((_, index) => index);
  return <>
    <div className={styles.switch}>
      <div role="group" aria-label="Which version">{["All", 1, 2, 3, 4, 5].map((label, index) => <button key={label} type="button" aria-pressed={view === index} onClick={() => setView(index)}>{label}</button>)}</div>
      <div role="group" aria-label="Which path">{KEYS.map(key => <button key={key} type="button" aria-pressed={course === key} onClick={() => setCourse(key)}>{COURSES[key].name}</button>)}</div>
    </div>
    <main className={styles.board} data-one={view ? "" : undefined}>{shown.map(index => <section key={index} aria-label={VIEWS[index]![0]}>
      <header><h1>{index + 1}. {VIEWS[index]![0]}</h1><p>{VIEWS[index]![1]}</p></header>
      <Phone key={`${index}-${course}`} index={index} course={course} />
    </section>)}</main>
  </>;
}
