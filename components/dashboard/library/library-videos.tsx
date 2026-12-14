import Image from "next/image";
import Link from "next/link";
import { PlayIcon } from "lucide-react";

import cards from "@/components/sogp/learning/learning-cards.module.css";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import type { DiscipleshipJourneySeriesCard } from "@/lib/discipleship-journey-content";
import { LIBRARY_COVER_VIDEO } from "@/lib/dashboard/library";

import styles from "./library-home.module.css";
import { Thumb } from "./library-thumb";

/** A short line for each video series, under its count. */
const SERIES_LINE: Record<string, string> = {
  "most-important-questions": "Salvation, healing, the local church",
  "gospel-answers-simple": "The simple version",
  "discover-purpose": "What is God’s purpose?",
};

/**
 * Library's videos (user, 14 December 2026: everything video behind the Video series card): Discipleship
 * foundations first, opening the discipleship journey, then Most Important Questions (wide), Gospel Answers
 * and Discover Purpose, each opening its page.
 */
export function LibraryVideos({ series }: { series: DiscipleshipJourneySeriesCard[] }) {
  const foundation = discipleshipFoundationsVideos.find(video => video.id === LIBRARY_COVER_VIDEO) ?? discipleshipFoundationsVideos[0];
  return <div className={styles.page}>
    <h1 className={styles.title}>Video series</h1>
    <p className={styles.lead}>Discipleship foundations and our teaching series</p>
    <div className={cards.grid} style={{ marginTop: 18 }}>
      <Link href="/dashboard/discipleship-journey" className={styles.videoCard} data-wide="">
        <span className={styles.thumb} data-face="portrait">{foundation ? <Thumb src={foundation.thumbnailSrc.replace(/=w\d+$/, "=w800")} sizes="(max-width: 560px) 100vw, 560px" /> : null}<i aria-hidden="true"><PlayIcon /></i></span>
        <span className={styles.cardBody}><b>Discipleship foundations</b><span>{discipleshipFoundationsVideos.length} videos · Salvation to the local church</span></span>
      </Link>
      {series.map((card, index) => <Link key={card.id} href={card.href} className={styles.videoCard} data-wide={index === 0 && series.length % 2 ? "" : undefined}>
        <span className={styles.thumb} data-face={card.id === "most-important-questions" ? "" : undefined}>{card.thumbnailSrc ? <Image src={card.thumbnailSrc} alt="" fill sizes="(max-width: 560px) 100vw, 560px" unoptimized /> : null}<i aria-hidden="true"><PlayIcon /></i></span>
        <span className={styles.cardBody}><b>{card.title.replace(" (Simple Version)", "")}</b><span>{card.videoCount} videos{SERIES_LINE[card.id] ? ` · ${SERIES_LINE[card.id]}` : ""}</span></span>
      </Link>)}
    </div>
  </div>;
}
