import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { PlayIcon } from "lucide-react";

import { FOUNDATIONS_STILL } from "@/lib/dashboard/library";

import styles from "./library-home.module.css";

type Totals = { heard: number; total: number };

/** Each section card takes its learning-card field and object (DESIGN.md): the gem, the headphones in sky, the mountain path. */
const art = (key: string, field: string, ink: string) => ({ "--field": field, "--ink": ink,
  "--art-1x": `url("/assets/dashboard/learning-cards/${key}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/learning-cards/${key}-tile-384.webp")` }) as CSSProperties;

/** A thin bar in the card's own ink. */
const Bar = ({ heard, total }: Totals) => <span className={styles.bar} style={{ "--share": `${(heard / Math.max(total, 1)) * 100}%` } as CSSProperties}><i /></span>;

/**
 * Library (Pastor, 12 December 2026 voice note; user, 14 December 2026 chose the course across the top):
 * three section cards you tap into, the Pleros Perfecting Course across the top and the Pleros Podcast and
 * Advanced PPC side by side under it, each opening its own page; then two portrait cards, the Welcome Pack
 * and Video series. `advanced` counts Advanced PPC's published teachings: none (or unreadable) keeps it Coming
 * soon. `videoCount` is every video behind Video series. `links` points the course, Advanced PPC and Video series
 * cards somewhere else (the preview).
 */
export function LibraryHome({ course, enrolled, podcast, advanced, videoCount, links = { course: "/dashboard/library/ppc", advanced: "/dashboard/library/advanced-ppc", videos: "/dashboard/library/videos" } }: {
  course: Totals; enrolled: boolean; podcast: Totals | null; advanced: Totals | null; videoCount: number; links?: { course: string; advanced: string; videos: string };
}) {

  return <div className={styles.page}>
    <h1 className={styles.title}>Library</h1>
    <p className={styles.lead}>All our resources in one place</p>

    <ul className={styles.cards}>
      <li><Link href={links.course} className={styles.card} style={art("sogp", "#fcd9c7", "#6e2a17")}>
        <span className={styles.art} aria-hidden="true" />
        <span className={styles.top}><b>Pleros Perfecting Course</b><span>Three levels, from the foundations up</span></span>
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
        <span className={styles.foot}>{advanced && advanced.total
          ? enrolled ? <>{advanced.heard} of {advanced.total} listened<Bar {...advanced} /></> : `${advanced.total} teachings`
          : <span className={styles.soon}>Coming soon</span>}</span>
      </Link></li>
    </ul>

    {/* Two portrait cards (user, 14 December 2026): the Welcome Pack, in the blue audiobook card made for it,
        opening its books and gifts; and Video series, with every video behind it. */}
    <section className={styles.section} aria-labelledby="other-heading">
      <div className={styles.head}><h2 id="other-heading">Other resources</h2></div>
      <ul className={styles.portraits}>
        <li><Link href="/dashboard/welcomepack/gifts" className={styles.portraitCard}>
          <span className={styles.cover}><Image src="/assets/dashboard/welcome-pack-main-gift/audiobook-purpose-welcome-card.png" alt="" fill sizes="(max-width: 560px) 50vw, 280px" /></span>
          <span className={styles.cardBody}><b>Welcome Pack</b><span>Your books and gifts</span></span>
        </Link></li>
        <li><Link href={links.videos} className={styles.portraitCard}>
          <span className={styles.cover}><Image src={FOUNDATIONS_STILL} alt="" fill sizes="(max-width: 560px) 50vw, 280px" /><i aria-hidden="true"><PlayIcon /></i></span>
          <span className={styles.cardBody}><b>Video series</b><span>{videoCount} videos</span></span>
        </Link></li>
      </ul>
    </section>
  </div>;
}
