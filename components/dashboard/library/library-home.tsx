"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { PlayIcon } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import cards from "@/components/sogp/learning/learning-cards.module.css";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import type { DiscipleshipJourneySeriesCard, DiscipleshipJourneyVideoItem } from "@/lib/discipleship-journey-content";
import { beVietnamPro, sen } from "@/lib/fonts";

import styles from "./library-home.module.css";

/** A short line for each video series, under its count. */
const SERIES_LINE: Record<string, string> = {
  "most-important-questions": "Salvation, healing, the local church",
  "gospel-answers-simple": "The simple version",
  "discover-purpose": "What is God’s purpose?",
};
/**
 * A Drive thumbnail. Google sometimes refuses a burst of them, so a failed one is asked for once more,
 * then left as the tile's quiet grey rather than a broken image.
 */
function Thumb({ src }: { src: string }) {
  const [attempt, setAttempt] = useState(0);
  if (attempt > 1) return null;
  return <Image key={attempt} src={attempt ? src.replace(/=w(\d+)$/, (_, width: string) => `=w${Number(width) + 1}`) : src} alt="" fill sizes="132px" unoptimized
    onError={() => window.setTimeout(() => setAttempt(value => value + 1), attempt ? 0 : 1200)} />;
}

type Totals = { heard: number; total: number };

/** Each section card takes its learning-card field and object (DESIGN.md): the gem, the headphones in sky, the mountain path. */
const art = (key: string, field: string, ink: string) => ({ "--field": field, "--ink": ink,
  "--art-1x": `url("/assets/dashboard/learning-cards/${key}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/learning-cards/${key}-tile-384.webp")` }) as CSSProperties;

/** A thin bar in the card's own ink. */
const Bar = ({ heard, total }: Totals) => <span className={styles.bar} style={{ "--share": `${(heard / Math.max(total, 1)) * 100}%` } as CSSProperties}><i /></span>;

/**
 * Library (Pastor, 12 December 2026 voice note; user, 14 December 2026 chose the course across the top):
 * three section cards you tap into, the Pleros Perfecting Course across the top and the Pleros Podcast and
 * Advanced PPC side by side under it, each opening its own page; then Other resources (the Welcome Pack),
 * the discipleship foundations and the other video series. `links` points the course and Advanced PPC
 * cards somewhere else (the preview).
 */
export function LibraryHome({ course, enrolled, podcast, series, links = { course: "/dashboard/library/ppc", advanced: "/dashboard/library/advanced-ppc" } }: {
  course: Totals; enrolled: boolean; podcast: Totals | null; series: DiscipleshipJourneySeriesCard[]; links?: { course: string; advanced: string };
}) {
  const [video, setVideo] = useState<DiscipleshipJourneyVideoItem | null>(null);

  return <div className={styles.page}>
    <h1 className={styles.title}>Library</h1>
    <p className={styles.lead}>All our resources in one place</p>

    <ul className={styles.cards}>
      <li><Link href={links.course} className={styles.card} style={art("sogp", "#fcd9c7", "#6e2a17")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Pleros Perfecting Course</b><span>The teachings of SOGP, PPC 1 to 3</span></span>
        <span className={styles.foot}>{enrolled ? <>{course.heard} of {course.total} listened<Bar {...course} /></> : `${course.total} teachings`}</span>
      </Link></li>
      <li><Link href="/dashboard/podcast" className={styles.card} style={art("podcast-sky", "#d4e8fc", "#16406e")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Pleros Podcast</b><span>Every episode, in order or as you like</span></span>
        {podcast && podcast.total ? <span className={styles.foot}>{podcast.heard ? `${podcast.heard} of ${podcast.total} listened` : `${podcast.total} episodes`}{podcast.heard ? <Bar {...podcast} /> : null}</span> : null}
      </Link></li>
      <li><Link href={links.advanced} className={styles.card} style={art("advanced", "#e6dbfb", "#3e1876")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Advanced PPC</b><span>PPC 5, after PPC 1 to 3</span></span>
        <span className={styles.foot}><span className={styles.soon}>Coming soon</span></span>
      </Link></li>
    </ul>

    <section className={styles.section} aria-labelledby="other-heading">
      <div className={styles.head}><h2 id="other-heading">Other resources</h2></div>
      <Link href="/dashboard/welcomepack" className={styles.welcome}>
        <b>Welcome Pack</b>
        <span>The orientation video, the audiobook and your gifts</span>
      </Link>
    </section>

    {/* The ten discipleship foundation videos (Pastor and user, 11 December 2026), each playing here. */}
    <section className={styles.section} aria-labelledby="foundations-heading">
      <div className={styles.head}><h2 id="foundations-heading">Discipleship foundations</h2><Link href="/dashboard/discipleship-journey" className={styles.seeAll}>See all {discipleshipFoundationsVideos.length}</Link></div>
      <ol className={styles.strip}>
        {discipleshipFoundationsVideos.map((item, index) => <li key={item.id}><button type="button" className={styles.tileVideo} onClick={() => setVideo(item)}>
          <span className={styles.portrait}><Thumb src={item.thumbnailSrc.replace(/=w\d+$/, "=w400")} /><i aria-hidden="true"><PlayIcon /></i></span>
          <b>{index + 1}. {item.title}</b>
        </button></li>)}
      </ol>
    </section>

    {series.length ? <section className={styles.section} aria-labelledby="series-heading">
      <div className={styles.head}><h2 id="series-heading">Video series</h2></div>
      <div className={cards.grid}>
        {series.map((card, index) => <Link key={card.id} href={card.href} className={styles.videoCard} data-wide={index === 0 ? "" : undefined}>
          <span className={styles.thumb}>{card.thumbnailSrc ? <Image src={card.thumbnailSrc} alt="" fill sizes="(max-width: 560px) 100vw, 560px" unoptimized /> : null}<i aria-hidden="true"><PlayIcon /></i></span>
          <span className={styles.cardBody}><b>{card.title.replace(" (Simple Version)", "")}</b><span>{card.videoCount} videos{SERIES_LINE[card.id] ? ` · ${SERIES_LINE[card.id]}` : ""}</span></span>
        </Link>)}
      </div>
    </section> : null}

    <Dialog open={Boolean(video)} onOpenChange={next => { if (!next) setVideo(null); }}>
      <DialogContent className="gap-3 p-4" style={beVietnamPro.style}>
        <DialogTitle className="text-[17px] font-medium leading-[24px] tracking-[-0.02em]" style={sen.style}>{video?.title ?? ""}</DialogTitle>
        {video ? <div className={styles.player} data-portrait={video.orientation === "portrait" ? "" : undefined}>
          {/\.(mp4|webm|ogg)(\?|$)/i.test(video.href) || video.href.includes(".ufs.sh/f/")
            ? <video src={video.href} title={video.title} controls autoPlay playsInline preload="metadata" />
            : <iframe src={video.href} title={video.title} allow="autoplay; fullscreen" allowFullScreen />}
        </div> : null}
      </DialogContent>
    </Dialog>
  </div>;
}
