"use client";
import { useState, type CSSProperties } from "react";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import hub from "@/components/sogp/learning/learning-hub.module.css";
import { tasksLead, tasksTitle } from "@/lib/dashboard/home-tasks";
import base from "../home-tasks/tasks.module.css";
import styles from "@/components/dashboard/v3/home-cards.module.css";

type Key = "teaching" | "prayer" | "bible" | "ministry" | "meetings";
type CardKey = Exclude<Key, "teaching"> | "assignment";
/** One illustrated card: its field and ink, what it asks, and the friendly words that answer it. */
type Card = { key: CardKey; title: string; ask: string; done: string; action: string; field: string; ink: string };

const DEVOTION: Card[] = [
  { key: "prayer", title: "Prayer Watch", ask: "Next watch at 12:30 pm", done: "Morning watch kept", action: "I’ve prayed", field: "#c7d5ed", ink: "#2331ae" },
  { key: "bible", title: "Bible reading", ask: "Romans 5–6 · 2 chapters", done: "Romans 5–6 read", action: "I’ve read it", field: "#e8cd9a", ink: "#5c3f0c" },
];
const SERVICE: Card[] = [
  { key: "ministry", title: "Ministry", ask: "Who did you reach or disciple?", done: "2 people reached", action: "Share it", field: "#f1ceb3", ink: "#8a4322" },
  { key: "meetings", title: "Meetings", ask: "A service or meeting today", done: "Sunday service", action: "I was there", field: "#edc8c6", ink: "#7a2e45" },
];
const ASSIGNMENT: Card = { key: "assignment", title: "Natural assignment", ask: "Your work or studies today", done: "Added for today", action: "Add it", field: "#cbd1e6", ink: "#3b4270" };

const COUNTED: Key[] = ["teaching", "prayer", "bible", "ministry", "meetings"];
const STATES = { fresh: [] as Key[], partway: ["teaching", "prayer"] as Key[], done: COUNTED };

const art = (key: CardKey) => ({ "--art-1x": `url("/assets/dashboard/home-cards/${key}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/home-cards/${key}-tile-384.webp")` });

export function HomeSoulMockup() {
  const [state, setState] = useState<keyof typeof STATES>("fresh");
  const [done, setDone] = useState<(Key | "assignment")[]>(STATES.fresh);
  const pick = (next: keyof typeof STATES) => { setState(next); setDone(next === "done" ? [...COUNTED, "assignment"] : STATES[next]); };
  const toggle = (key: Key | "assignment") => setDone(list => list.includes(key) ? list.filter(item => item !== key) : [...list, key]);
  const count = COUNTED.filter(key => done.includes(key)).length;
  const listened = done.includes("teaching");

  const card = (item: Card, wide = false) => {
    const isDone = done.includes(item.key);
    return <button key={item.key} type="button" className={styles.card} data-done={isDone ? "" : undefined} data-wide={wide ? "" : undefined}
      style={{ "--field": item.field, "--ink": item.ink, ...art(item.key) } as CSSProperties} onClick={() => toggle(item.key)}
      aria-label={isDone ? `${item.title}: ${item.done}. Edit` : `${item.title}: ${item.action}`}>
      <span className={styles.top}>
        <span className={styles.name}>{item.title}{isDone ? <i className={styles.tick} aria-hidden="true"><CheckIcon strokeWidth={3} /></i> : null}</span>
        <span className={styles.ask}>{isDone ? item.done : item.ask}</span>
      </span>
      <span className={styles.foot}><span className={styles.act}>{isDone ? "Edit" : item.action}</span><span className={styles.art} aria-hidden="true" /></span>
    </button>;
  };

  return <div className={base.page}>
    <div className={base.switch} role="group" aria-label="Sample day">
      {([["fresh", "Fresh day"], ["partway", "Part way"], ["done", "All done"]] as const).map(([key, label]) =>
        <button key={key} type="button" aria-pressed={state === key} onClick={() => pick(key)}>{label}</button>)}
    </div>

    <h1 className={base.title}>Welcome, Tolu<span>{tasksTitle(count, COUNTED.length)}</span></h1>
    <p className={base.lead}>{tasksLead(count, COUNTED.length)}</p>
    <div className={base.track} aria-hidden="true">{COUNTED.map((key, index) => <i key={key} data-on={index < count ? "" : undefined} />)}</div>

    <section className={styles.section} aria-labelledby="soul-teaching">
      <div className={base.sectionHead}><h2 id="soul-teaching">Today’s teaching</h2><a className={base.quiet} href="#">See your month</a></div>
      <div className={hub.column}>
        <div className={`${hub.card} ${styles.hero}`} style={{ "--hub-art": `url("/assets/dashboard/learning-card/my-learning-background-v5.webp")`, "--hub-art-wide": `url("/assets/dashboard/learning-card/my-learning-background-v5-wide.webp")`, "--hub-field": "#2056d6", "--hub-ink": "#2056d6", "--hub-accent": "#d8ff65" } as CSSProperties}>
          <div className={hub.cardTop}><span>Level 1 · 1 hr a day</span></div>
          <div>
            <h2 data-dashboard-learning-title>The Walk of Faith</h2>
            <span className={hub.cardMeta}>{listened ? "Listened today · 6 of 24 tracks done" : "5 of 24 tracks done"}</span>
            <div className={hub.meterRow}><div className={hub.meter} aria-hidden="true"><i style={{ width: listened ? "25%" : "21%" }} /></div><span>{listened ? "25%" : "21%"}</span></div>
          </div>
          <button type="button" className={hub.resume} style={{ border: 0, fontFamily: "inherit", cursor: "pointer" }} onClick={() => toggle("teaching")}>
            {listened ? <><CheckIcon className="size-4" strokeWidth={2.5} aria-hidden="true" />Listen again</> : <>Listen now <ArrowRightIcon className="size-4" strokeWidth={2} aria-hidden="true" /></>}
          </button>
        </div>
      </div>
    </section>

    <section className={styles.section} aria-labelledby="soul-devotion">
      <div className={base.sectionHead}><h2 id="soul-devotion">Your devotion</h2></div>
      <div className={styles.grid}>{DEVOTION.map(item => card(item))}</div>
    </section>

    <section className={styles.section} aria-labelledby="soul-service">
      <div className={base.sectionHead}><h2 id="soul-service">Your ministry and meetings</h2></div>
      <div className={styles.grid}>{SERVICE.map(item => card(item))}</div>
    </section>

    <section className={styles.section} aria-labelledby="soul-optional">
      <div className={base.sectionHead}><h2 id="soul-optional">If you’d like</h2></div>
      {card(ASSIGNMENT, true)}
    </section>

    <p className={base.optional} style={{ marginTop: 28 }}>Below this, as now: Invite someone to Pleros, then the month’s leaderboard. Each card opens the same sheet as today; here a tap only ticks it.</p>
  </div>;
}
