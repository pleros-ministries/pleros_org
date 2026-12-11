"use client";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon, CompassIcon, LayersIcon, MountainIcon, PlayIcon, ScrollTextIcon, type LucideIcon } from "lucide-react";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import cards from "@/components/sogp/learning/learning-cards.module.css";
import { artStyle } from "@/components/sogp/learning/other-learning";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import styles from "./library.module.css";

/**
 * Library (Pastor, 11 December 2026): "all of our resources in one place". The perfecting course first,
 * PPC 1 onwards, each showing how far you've got, counting what you heard on your SOGP path or on your own,
 * with a tick to mark what you've listened to. Then Advanced PPC, the old PPC 5 with a caveat. Then other
 * resources as cards. Sample data only; nothing saved.
 */
type Level = { key: string; name: string; subtitle: string; total?: number; tracks: string[]; heard: number[]; bg: string; fg: string; icon: LucideIcon };
const LEVELS: Level[] = [
  { key: "ppc1", name: "PPC 1", subtitle: "Foundations", bg: "#e9efff", fg: "#2f5be0", icon: CompassIcon,
    tracks: ["Gospel: The Word of Truth", "God’s Purpose: Why We Exist", "The New Creation: Who You Are in Christ", "Faith Stand: How to Grow in Christ", "Commitment: How to Fulfil Purpose"], heard: [0, 1, 2, 3, 4] },
  { key: "ppc2", name: "PPC 2", subtitle: "Doctrinal summaries", bg: "#efeaff", fg: "#6b4fd8", icon: ScrollTextIcon,
    tracks: ["Introduction to Doctrinal Summaries", "Bibliology", "God and His Eternal Purpose", "Biblical Origin and Ontology", "Sin and its Implication", "God’s Wisdom Towards Redemption", "Christology", "Redemption", "Church and its Mission", "Eschatology", "The New Creation"], heard: [0, 1, 2, 3] },
  { key: "ppc3", name: "PPC 3", subtitle: "Your Walk in Purpose", total: 34, bg: "#e2f3ea", fg: "#1f7a4d", icon: LayersIcon,
    tracks: ["Knowing God in Truth", "The Holy Spirit", "Baptism of the Holy Ghost", "Prayer", "…and 30 more"], heard: [] },
];

/** The discipleship journey's series, as on the site (titles, counts and thumbnails from lib/discipleship-journey-content.ts). */
const VIDEO_SERIES = [
  { id: "most-important-questions", title: "Most Important Questions", count: 5, line: "Salvation, healing, the local church", thumb: "/site/home/assets/questions-pathway/thumbnails/most-important-questions-series.webp" },
  { id: "gospel-answers-simple", title: "Gospel Answers", count: 12, line: "The simple version", thumb: "https://i.ytimg.com/vi/8iZGdhWZr-s/hqdefault.jpg" },
  { id: "discover-purpose", title: "Discover Purpose", count: 7, line: "What is God’s purpose?", thumb: "/site/home/assets/pathway-card-headers/purpose-thumbnail.webp" },
];

/** The brighter sky podcast colourway (DESIGN.md: the slate read gloomy). */
const PODCAST_SKY = { backgroundColor: "#d4e8fc", color: "#16406e", "--art-1x": "url(\"/assets/dashboard/learning-cards/podcast-sky-tile-192.webp\")", "--art-2x": "url(\"/assets/dashboard/learning-cards/podcast-sky-tile-384.webp\")" } as CSSProperties;

export function LibraryMockup() {
  const [heard, setHeard] = useState<Record<string, number[]>>(() => Object.fromEntries(LEVELS.map(level => [level.key, level.heard])));
  const [open, setOpen] = useState<Record<string, boolean>>({ ppc2: true });
  const flip = (key: string) => setOpen(all => ({ ...all, [key]: !all[key] }));
  const tick = (level: string, index: number) => setHeard(all => ({ ...all, [level]: all[level]!.includes(index) ? all[level]!.filter(i => i !== index) : [...all[level]!, index] }));
  const size = (level: Level) => level.total ?? level.tracks.length;
  const all = LEVELS.reduce((sum, level) => sum + size(level), 0), done = LEVELS.reduce((sum, level) => sum + heard[level.key]!.length, 0);

  return <div className={styles.page}>
    <h1 className={styles.title}>Library</h1>
    <p className={styles.lead}>All our resources in one place</p>

    <section className={styles.section} aria-labelledby="ppc-heading">
      <div className={styles.head}><h2 id="ppc-heading">The perfecting course</h2><p>{done} of {all} listened</p></div>
      <ol className={rows.list} style={{ marginTop: 0 }}>
        {LEVELS.map(level => {
          const count = heard[level.key]!.length, total = size(level), finished = count === total, isOpen = Boolean(open[level.key]);
          const Icon = level.icon;
          return <li key={level.key} className={rows.row} data-done={finished ? "" : undefined}>
            <div className={rows.main}>
              <span className={rows.tile} style={{ background: level.bg, color: level.fg } as CSSProperties} aria-hidden="true"><Icon strokeWidth={2} /></span>
              <button type="button" className={rows.words} onClick={() => flip(level.key)}>
                <b>{level.name} · {level.subtitle}</b>
                <span>{finished ? "All listened" : count ? `${count} of ${total} listened` : `${total} teachings`}</span>
                <span className={rows.steps} style={{ "--share": `${(count / total) * 100}%` } as CSSProperties}><i />{count}/{total}</span>
              </button>
              <button type="button" className={rows.control} data-kind="more" aria-expanded={isOpen} aria-label={isOpen ? `Hide ${level.name}` : `Show ${level.name}`} onClick={() => flip(level.key)}><i><ChevronDownIcon strokeWidth={2.4} /></i></button>
            </div>
            <div className={rows.fold} data-open={isOpen ? "" : undefined}><div><ul className={rows.subs}>
              {level.tracks.map((track, index) => {
                const on = heard[level.key]!.includes(index), more = track.startsWith("…");
                return <li key={track} className={styles.track} data-done={on ? "" : undefined}>
                  <b>{more ? "" : index + 1}</b><span>{track}{!more && on ? <small>{index < 3 ? "Heard on your SOGP path" : "Marked by you"}</small> : null}</span>
                  {more ? null : <button type="button" className={rows.control} data-kind={on ? "done" : "check"} aria-label={on ? `${track}: listened` : `Mark ${track} as listened`} onClick={() => tick(level.key, index)}><i>{on ? <CheckIcon strokeWidth={3} /> : null}</i></button>}
                </li>;
              })}
            </ul></div></div>
          </li>;
        })}
        {/* Advanced PPC is PPC 5 (Pastor, 11 December 2026); its recordings are coming soon (user, 11 December 2026). */}
        <li className={rows.row}>
          <div className={rows.main}>
            <span className={rows.tile} style={{ background: "#fde8f1", color: "#c23a7a" } as CSSProperties} aria-hidden="true"><MountainIcon strokeWidth={2} /></span>
            <span className={rows.words}>
              <b>Advanced PPC · PPC 5</b>
              <span>For those who’ve finished PPC 1 to 3</span>
              <span className={styles.caveat}>Coming soon</span>
            </span>
          </div>
        </li>
      </ol>
    </section>

    {/* Discipleship foundations (Pastor and user, 11 December 2026): the ten videos the discipleship journey
        opens with (lib/discipleship-foundations-content.ts), in a row you can swipe, each opening its video. */}
    <section className={styles.section} aria-labelledby="foundations-heading">
      <div className={styles.head}><h2 id="foundations-heading">Discipleship foundations</h2><a href="#" className={styles.seeAll}>See all 10</a></div>
      <ol className={styles.strip}>
        {discipleshipFoundationsVideos.map((video, index) => <li key={video.title}><a href="#" className={styles.tileVideo}>
          <span className={styles.portrait}><Image src={video.thumbnailSrc} alt="" fill sizes="132px" unoptimized /><i aria-hidden="true"><PlayIcon /></i></span>
          <b>{index + 1}. {video.title.replace("Intro to", "Introduction to")}</b>
        </a></li>)}
      </ol>
    </section>

    {/* The discipleship journey's other series, as on the site, each opening its page. */}
    <section className={styles.section} aria-labelledby="videos-heading">
      <div className={styles.head}><h2 id="videos-heading">Video series</h2></div>
      <div className={styles.cards}>
        {VIDEO_SERIES.map((series, index) => <a key={series.id} href="#" className={styles.videoCard} data-wide={index === 0 ? "" : undefined}>
          <span className={styles.thumb}><Image src={series.thumb} alt="" fill sizes="(max-width: 560px) 100vw, 560px" unoptimized /><i aria-hidden="true"><PlayIcon /></i></span>
          <span className={styles.cardBody}><b>{series.title}</b><span>{series.count} videos · {series.line}</span></span>
        </a>)}
      </div>
    </section>

    <section className={styles.section} aria-labelledby="more-heading">
      <div className={styles.head}><h2 id="more-heading">More resources</h2></div>
      {/* The learning-card family (user, 11 December 2026: "the designed card designs"): each card its field
          under the paper grain, its object snug in the corner (DESIGN.md, Learning cards). */}
      <div className={cards.grid}>
        <a href="#" className={cards.card} style={PODCAST_SKY}>
          <span className={cards.art} aria-hidden="true" />
          <div className={cards.top}><span className={cards.tag}>Daily episodes</span><h3>Pleros Podcast</h3></div>
          <p className={cards.meta}>Episode 19 of 30</p>
        </a>
        <a href="#" className={cards.card} style={artStyle("welcome")}>
          <span className={cards.art} aria-hidden="true" />
          <div className={cards.top}><span className={cards.tag}>Start here</span><h3>Welcome Pack</h3></div>
          <p className={cards.meta}>Orientation, audiobook, gifts</p>
        </a>
      </div>
    </section>

    <p className={styles.note}>Mockup: a level opens to its teachings, each with a tick to mark it listened; what you heard on your SOGP path is already ticked. Advanced PPC, the videos and the cards open their pages.</p>
  </div>;
}
