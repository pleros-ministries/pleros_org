"use client";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "lucide-react";

import { DashboardIcon } from "@/components/dashboard/v3/primitives";
import { fulfillPageLevels } from "@/lib/fulfill-page-content";
import learn from "@/components/sogp/learning/learning.module.css";
import styles from "@/components/sogp/learning/learning-paths.module.css";

/** PPC's Levels 1 to 3: 5, 11 and 34 teachings. Level 3 is the Drive folder's numbered recordings (user, 3 December 2026). */
const WALK_IN_PURPOSE = ["Knowing God in Truth", "The Process of Bible Interpretation", "Reality of Redemption", "Roadmap of Purpose", "Baptism of the Holy Ghost", "Discipleship – The Path for Growth", "Your Place in the Local Church", "The Walk of Faith", "The Life of Prayer", "True Worship", "The Newness of Life", "The Forgiveness of Sins", "The Truth on Morality", "The Righteousness of God in Christ", "The Love Nature", "Spiritual Warfare", "Believer’s Authority", "Healing in the Newness of Life", "Supernatural in the Newness of Life", "Leading in the Newness of Life", "Relationship in the Newness of Life", "Natural Assignment in the Newness of Life", "Spiritual Assignment in the Newness of Life", "The Hidden Man", "Discipline – The Drive of the Spirit", "Faith for Natural Life", "Biblical Financial Stewardship", "Angels – Ministers in God’s Purpose", "The Law – The Content and Its Systems", "Concerning the Last Days", "Understanding the Book of Revelation", "Civic Responsibility in God’s Purpose", "The Decision of a Local Church", "Leadership in the Body of Christ"];
const LEVELS = fulfillPageLevels.map((level, index) => ({
  level: index + 1,
  title: index === 1 ? "Doctrinal summaries" : index === 2 ? "Your Walk in Purpose" : level.title,
  items: (index === 2 ? WALK_IN_PURPOSE : level.modules).map((title, n) => ({ id: `${index + 1}.${n + 1}`, title, ready: true })),
}));
const READY = LEVELS.flatMap(level => level.items.filter(item => item.ready));

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
const longDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Lagos" });
const from = (offset: number) => new Date(Date.now() + offset * 86_400_000);
const field = { "--field": "#fcd9c7", "--ink": "#6e2a17", "--art-1x": 'url("/assets/dashboard/learning-cards/sogp-tile-192.webp")', "--art-2x": 'url("/assets/dashboard/learning-cards/sogp-tile-384.webp")' } as CSSProperties;

export function DoctrinalLevelsMockup() {
  const [tab, setTab] = useState<"suggested" | "own">("suggested");
  const [open, setOpen] = useState<number | null>(null); // All closed to begin with (Pastor, 2 December 2026).
  const [seen, setSeen] = useState<number | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => setChosen(list => list.includes(id) ? list.filter(item => item !== id) : [...list, id]);
  const addLevel = (ids: string[]) => setChosen(list => ids.every(id => list.includes(id)) ? list.filter(id => !ids.includes(id)) : [...list, ...ids.filter(id => !list.includes(id))]);

  // Suggested: Level 1, then 2, then 3, a teaching a day, in order; it may run past the month.
  const blocks = LEVELS.map((level, index) => {
    const ready = level.items.filter(item => item.ready).length;
    const before = LEVELS.slice(0, index).reduce((sum, earlier) => sum + earlier.items.filter(item => item.ready).length, 0);
    return { ...level, ready, first: before + 1, last: before + ready };
  });

  return <div className="mx-auto w-full max-w-[560px] px-4 pb-10">
    <section className={learn.page} style={{ padding: 0, paddingBottom: tab === "own" ? 0 : undefined }}>
      <header className={learn.header}><p className={learn.eyebrow}>Doctrinal path</p><h1>Plan your doctrinal path</h1><p className={styles.lede}>Three levels, a teaching a day. Use ours or choose your own</p></header>
      <div className={styles.segmented} style={{ marginTop: 8 }} role="tablist" aria-label="Plan">
        <button type="button" role="tab" aria-selected={tab === "suggested"} onClick={() => setTab("suggested")}>Suggested path</button>
        <button type="button" role="tab" aria-selected={tab === "own"} onClick={() => setTab("own")}>Choose your path</button>
      </div>

      {tab === "suggested" ? <>
        <div className={styles.planCard} style={field} data-quiet>
          <span className={styles.planBig}>{READY.length} teachings</span>
          <span className={styles.planMeta}>A teaching a day, done by {longDay.format(from(READY.length - 1))}</span>
        </div>
        <h2 className="text-[15px] font-medium">In this order</h2>
        {/* Each level opens to show its teachings and their dates (user, 3 December 2026); all closed to begin with. */}
        <div className={styles.box}>{blocks.map(level => {
          const expanded = seen === level.level;
          const ready = level.items.filter(item => item.ready);
          return <div key={level.level} className={styles.series}>
            <div className={styles.seriesRow} style={{ gridTemplateColumns: "1fr" }}>
              <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={() => setSeen(expanded ? null : level.level)}>
                <strong>Level {level.level} · {level.title}</strong>
                <span>{level.ready} teachings · {day.format(from(level.first - 1))} to {day.format(from(level.last - 1))}<ChevronDownIcon className="size-3.5" strokeWidth={2} aria-hidden="true" /></span>
              </button>
            </div>
            <div className={styles.more} data-open={expanded} inert={!expanded}><div className={styles.moreInner}>
              <ol className={styles.tracks} style={{ margin: "0 12px 12px" }}>{ready.map((item, n) => <li key={item.id}><span className={styles.no}>{n + 1}</span><span>{item.title}</span><span className={styles.date}>{day.format(from(level.first - 1 + n))}</span></li>)}</ol>
            </div></div>
          </div>;
        })}</div>
        <div className={styles.footer}>
          <button type="button" className={learn.primary}>Use this path<DashboardIcon name="right" size={16} /></button>
          <button type="button" className={learn.secondary}>See it day by day</button>
        </div>
      </> : <>
        <label className={styles.search}><SearchIcon className="size-4" strokeWidth={2} aria-hidden="true" /><input type="search" placeholder="Search the levels" aria-label="Search the levels" /></label>
        <div className={styles.box}>{LEVELS.map(level => {
          const ids = level.items.filter(item => item.ready).map(item => item.id);
          const picked = ids.filter(id => chosen.includes(id)).length;
          const expanded = open === level.level;
          return <div key={level.level} className={styles.series}>
            <div className={styles.seriesRow}>
              <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={() => setOpen(expanded ? null : level.level)}>
                <strong>Level {level.level} · {level.title}</strong>
                <span>{picked ? `${picked} of ${ids.length} added` : ids.length < level.items.length ? `${ids.length} ready · ${level.items.length - ids.length} being recorded` : `${ids.length} teachings`}<ChevronDownIcon className="size-3.5" strokeWidth={2} aria-hidden="true" /></span>
              </button>
              <button type="button" className={styles.add} aria-pressed={picked === ids.length} onClick={() => addLevel(ids)}>
                {picked === ids.length ? <><CheckIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />Added</> : <><PlusIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />{picked ? "Add the rest" : "Add all"}</>}
              </button>
            </div>
            <div className={styles.more} data-open={expanded} inert={!expanded}><div className={styles.moreInner}><div className={styles.items}>{level.items.map((item, n) => {
              const on = chosen.includes(item.id);
              return <button key={item.id} type="button" className={styles.item} aria-pressed={on} disabled={!item.ready} onClick={() => toggle(item.id)}>
                <span className={styles.tick} aria-hidden="true">{on ? <CheckIcon className="size-3" strokeWidth={3} /> : null}</span>
                <span>{n + 1}. {item.title}</span><span className={styles.dur}>{item.ready ? "" : "Being recorded"}</span>
              </button>;
            })}</div></div></div>
          </div>;
        })}</div>
        <div className={styles.tray} style={{ bottom: 0 }}>
          <div className={styles.trayRow}><span className={styles.trayCount}><b>{chosen.length} teachings</b>{chosen.length ? <button type="button" className={styles.clear} onClick={() => setChosen([])}>Clear</button> : null}</span><span className={styles.dur}>{chosen.length ? `Done by ${longDay.format(from(chosen.length - 1))}` : "Add teachings to begin"}</span></div>
          <button type="button" className={learn.primary} disabled={!chosen.length} style={{ width: "100%" }}>Put them in order<DashboardIcon name="right" size={16} /></button>
        </div>
      </>}
    </section>
  </div>;
}
