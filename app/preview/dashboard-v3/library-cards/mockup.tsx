"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, PlayIcon } from "lucide-react";

import lib from "@/components/dashboard/library/library-home.module.css";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import cards from "@/components/sogp/learning/learning-cards.module.css";
import { levelLine, type LibraryLevel } from "@/lib/dashboard/library";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import type { DiscipleshipJourneySeriesCard } from "@/lib/discipleship-journey-content";

import styles from "./mockup.module.css";

export type Section = "library" | "ppc" | "advanced";
/** stack: three cards one under another; grid: two by two with the Welcome Pack fourth; lead: the course across the top, two beside each other under it. */
export type Layout = "stack" | "grid" | "lead";

/** Each section takes its learning-card field and object (DESIGN.md): the gem, the headphones in sky, the mountain path. */
const art = (key: string, field: string, ink: string) => ({ "--field": field, "--ink": ink,
  "--art-1x": `url("/assets/dashboard/learning-cards/${key}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/learning-cards/${key}-tile-384.webp")` }) as CSSProperties;

const SERIES_LINE: Record<string, string> = {
  "most-important-questions": "Salvation, healing, the local church",
  "gospel-answers-simple": "The simple version",
  "discover-purpose": "What is God’s purpose?",
};

/**
 * Mockup (Pastor, 12 December 2026 voice note): Library opens with three section cards, Pleros Perfecting Course,
 * Pleros Podcast and Advanced PPC, each going into its own page; then Other resources. Sample data, nothing saved.
 */
export function LibraryCardsMockup({ levels, series, podcast, section: initial, layout = "stack" }: { levels: LibraryLevel[]; series: DiscipleshipJourneySeriesCard[]; podcast: { heard: number; total: number }; section: Section; layout?: Layout }) {
  const [section, setSection] = useState<Section>(initial);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Record<number, boolean>>({ 2: true });
  const shown = levels.map(level => {
    const teachings = level.teachings.map(item => item.key in ticked ? { ...item, heard: ticked[item.key]! } : item);
    return { ...level, teachings, heard: teachings.filter(item => item.heard).length };
  });
  const all = shown.reduce((sum, level) => sum + level.total, 0), heard = shown.reduce((sum, level) => sum + level.heard, 0);
  const go = (next: Section) => { setSection(next); window.scrollTo(0, 0); };

  if (section === "ppc") return <div className={lib.page}>
    <button type="button" className={styles.back} onClick={() => go("library")}><ChevronLeftIcon />Library</button>
    <h1 className={lib.title}>Pleros Perfecting Course</h1>
    <p className={lib.lead}>PPC 1 to 3 · {heard} of {all} listened</p>
    <ol className={rows.list} style={{ marginTop: 18 }}>
      {shown.map(level => {
        const isOpen = Boolean(open[level.level]);
        const flip = () => setOpen(current => ({ ...current, [level.level]: !current[level.level] }));
        return <li key={level.level} className={rows.row} data-done={level.total && level.heard === level.total ? "" : undefined}>
          <div className={rows.main}>
            <button type="button" className={rows.words} onClick={flip}>
              <b>PPC {level.level} · {level.title}</b>
              <span>{levelLine(level)}</span>
              <span className={rows.steps} style={{ "--share": `${(level.heard / Math.max(level.total, 1)) * 100}%` } as CSSProperties}><i />{level.heard}/{level.total}</span>
            </button>
            <button type="button" className={rows.control} data-kind="more" aria-expanded={isOpen} aria-label={isOpen ? `Hide PPC ${level.level}` : `Show PPC ${level.level}`} onClick={flip}><i><ChevronDownIcon strokeWidth={2.4} /></i></button>
          </div>
          <div className={rows.fold} data-open={isOpen ? "" : undefined} inert={!isOpen || undefined}><div><ul className={`${rows.subs} ${lib.subs}`}>
            {level.teachings.map((item, index) => <li key={item.key} className={lib.track} data-done={item.heard ? "" : undefined}>
              <b>{index + 1}</b><span>{item.title}</span>
              <button type="button" className={rows.control} data-kind={item.heard ? "done" : "check"} aria-label={item.heard ? `${item.title}: listened` : `Mark ${item.title} as listened`}
                onClick={() => setTicked(current => ({ ...current, [item.key]: !item.heard }))}><i>{item.heard ? <CheckIcon strokeWidth={3} /> : null}</i></button>
            </li>)}
          </ul></div></div>
        </li>;
      })}
    </ol>
  </div>;

  if (section === "advanced") return <div className={lib.page}>
    <button type="button" className={styles.back} onClick={() => go("library")}><ChevronLeftIcon />Library</button>
    <h1 className={lib.title}>Advanced PPC</h1>
    <p className={lib.lead}>PPC 5 · for those who’ve finished PPC 1 to 3</p>
    <div className={`${rows.list}`} style={{ marginTop: 18 }}><div className={rows.row}><div className={rows.main}><div className={rows.words}>
      <b>Coming soon</b>
      <span>The recordings are being prepared. We’ll let you know when they’re ready.</span>
      <span className={lib.notify}><button type="button" className={styles.back} style={{ margin: "4px 0 0 -4px" }}>Tell me when it’s ready</button></span>
    </div></div></div></div>
  </div>;

  return <div className={lib.page}>
    <h1 className={lib.title}>Library</h1>
    <p className={lib.lead}>All our resources in one place</p>

    <ul className={styles.cards} data-layout={layout}>
      <li><button type="button" className={styles.card} style={{ ...art("sogp", "#fcd9c7", "#6e2a17"), width: "100%", border: 0, font: "inherit", textAlign: "left", cursor: "pointer" }} onClick={() => go("ppc")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Pleros Perfecting Course</b><span>The teachings of SOGP, PPC 1 to 3</span></span>
        <span className={styles.foot}>{heard} of {all} listened<span className={styles.bar} style={{ "--share": `${(heard / Math.max(all, 1)) * 100}%` } as CSSProperties}><i /></span></span>
      </button></li>
      <li><Link href="/dashboard/podcast" className={styles.card} style={art("podcast-sky", "#d4e8fc", "#16406e")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Pleros Podcast</b><span>Every episode, to listen to in order or as you like</span></span>
        <span className={styles.foot}>{podcast.heard} of {podcast.total} listened<span className={styles.bar} style={{ "--share": `${(podcast.heard / Math.max(podcast.total, 1)) * 100}%` } as CSSProperties}><i /></span></span>
      </Link></li>
      <li><button type="button" className={styles.card} style={{ ...art("advanced", "#e6dbfb", "#3e1876"), width: "100%", border: 0, font: "inherit", textAlign: "left", cursor: "pointer" }} onClick={() => go("advanced")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Advanced PPC</b><span>PPC 5, for those who’ve finished PPC 1 to 3</span></span>
        <span className={styles.foot}><span className={styles.soon}>Coming soon</span></span>
      </button></li>
      {layout === "grid" ? <li><Link href="/dashboard/welcomepack" className={`${styles.card} ${styles.welcomeSmall}`}>
        <span className={styles.top}><b>Welcome Pack</b><span>Orientation, audiobook, gifts</span></span>
      </Link></li> : null}
    </ul>

    {layout === "grid" ? null : <section className={`${lib.section} ${styles.other}`} aria-labelledby="other-heading">
      <div className={lib.head}><h2 id="other-heading">Other resources</h2></div>
      <Link href="/dashboard/welcomepack" className={lib.welcome} style={{ marginTop: 0 }}>
        <b>Welcome Pack</b>
        <span>The orientation video, the audiobook and your gifts</span>
      </Link>
    </section>}

    <section className={lib.section} aria-labelledby="foundations-heading">
      <div className={lib.head}><h2 id="foundations-heading">Discipleship foundations</h2><Link href="/dashboard/discipleship-journey" className={lib.seeAll}>See all {discipleshipFoundationsVideos.length}</Link></div>
      <ol className={lib.strip}>
        {discipleshipFoundationsVideos.map((item, index) => <li key={item.id}><span className={lib.tileVideo}>
          <span className={lib.portrait}><Image src={item.thumbnailSrc.replace(/=w\d+$/, "=w400")} alt="" fill sizes="132px" unoptimized /><i aria-hidden="true"><PlayIcon /></i></span>
          <b>{index + 1}. {item.title}</b>
        </span></li>)}
      </ol>
    </section>

    {series.length ? <section className={lib.section} aria-labelledby="series-heading">
      <div className={lib.head}><h2 id="series-heading">Video series</h2></div>
      <div className={cards.grid}>
        {series.map((card, index) => <Link key={card.id} href={card.href} className={lib.videoCard} data-wide={index === 0 ? "" : undefined}>
          <span className={lib.thumb}>{card.thumbnailSrc ? <Image src={card.thumbnailSrc} alt="" fill sizes="(max-width: 560px) 100vw, 560px" unoptimized /> : null}<i aria-hidden="true"><PlayIcon /></i></span>
          <span className={lib.cardBody}><b>{card.title.replace(" (Simple Version)", "")}</b><span>{card.videoCount} videos{SERIES_LINE[card.id] ? ` · ${SERIES_LINE[card.id]}` : ""}</span></span>
        </Link>)}
      </div>
    </section> : null}
  </div>;
}
