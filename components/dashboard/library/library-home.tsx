import Link from "next/link";
import type { CSSProperties } from "react";

import { HomeArt } from "@/components/dashboard/v3/home-art";

import { AdvancedSogpNotify } from "./advanced-sogp-notify";

import styles from "./library.module.css";

const tone = (field: string, ink: string) => ({ "--dest-field": field, "--dest-ink": ink }) as CSSProperties;

/**
 * Library: the podcast and Advanced SOGP. The Teachings Library left the app
 * (user, 10 December 2026).
 */
export function LibraryHome({ advancedInterest }: { advancedInterest: boolean }) {
  return <div className={styles.page}>
    <header className={styles.heading}>
      <h1>Library</h1>
      <p>The podcast and what comes after SOGP</p>
    </header>

    <Link href="/dashboard/podcast" className={styles.dest} style={tone("#fde3cf", "#6b3410")}>
      <span className={styles.tag}>Daily episodes</span>
      <div><h2>Pleros Podcast</h2><p>Daily devotional teaching to listen to anywhere</p></div>
      <HomeArt name="podcast" className={styles.art} />
    </Link>

    <section className={styles.dest} data-art style={{ ...tone("#56298a", "#4a2275"), "--dest-art": "url(\"/assets/dashboard/learning-card/my-learning-level-4.webp\")" } as CSSProperties} aria-label="Advanced SOGP, coming soon">
      <span className={styles.tag}>Coming soon</span>
      <div><h2>Advanced SOGP</h2><p>Deeper formation for those who’ve finished SOGP</p></div>
      <AdvancedSogpNotify initialRegistered={advancedInterest} variant="card" />
    </section>
  </div>;
}
