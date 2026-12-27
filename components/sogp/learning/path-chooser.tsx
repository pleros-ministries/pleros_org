"use client";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import Image from "next/image";
import { PlayIcon } from "lucide-react";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { isPodcastGuid, isPodcastPath, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { learningWriteNotice, type LearningViewData } from "@/lib/sogp/learning-view";
import { followingSince, podcastChoiceLine } from "@/lib/sogp/podcast-follow";
import { chosenSeries, videoChoiceLine, VIDEO_COUNT } from "@/lib/sogp/video-series";
import { FOUNDATIONS_STILL } from "@/lib/dashboard/library";

import { useLearningWrites } from "./learning-writes";
import learn from "./learning.module.css";
import styles from "./learning-paths.module.css";
import { PodcastSheet } from "./podcast-sheet";
import { VideoSheet } from "./video-sheet";

// Video series joined as the third (Pastor and user, 27 December 2026); the Personalised path was removed (user, 4 December 2026).
type PathKey = "sogp" | "podcast" | "video";

/** Each path takes its learning-card field and object (DESIGN.md). Podcast is the brighter sky (user, 24 November); Video series shows a still of the speaker. */
const ART: Record<PathKey, { art: string | null; field: string; ink: string }> = {
  sogp: { art: "sogp", field: "#fcd9c7", ink: "#6e2a17" },
  podcast: { art: "podcast-sky", field: "#d4e8fc", ink: "#16406e" },
  video: { art: null, field: "#fbeab4", ink: "#5a4308" },
};
const look = (key: PathKey) => ({
  "--field": ART[key].field, "--ink": ART[key].ink,
  ...(ART[key].art ? { "--art-1x": `url("/assets/dashboard/learning-cards/${ART[key].art}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/learning-cards/${ART[key].art}-tile-384.webp")` } : {}),
}) as CSSProperties;

const keyOf = (path: SogpLearningPath | null): PathKey | null => path === "traditional" ? "sogp" : path === "video" ? "video" : path ? "podcast" : null;

/**
 * Choose your SOGP path (user and Pastor, 18–24 November). Three coloured cards; tapping one opens
 * its sheet. The Doctrinal path is planned on its own page; the Podcast sheet chooses new episodes,
 * past ones or both, and the Video series sheet whole series; each saves there, and is where it's changed later.
 */
export function PathChooser({ data, openSheet = null }: { data: LearningViewData; openSheet?: "podcast" | "video" | null }) {
  const current = data.state?.revision ? data.state.path : null;
  // Drawers (user, 2 December 2026): the page is calm path cards; tapping one opens its sheet.
  const [open, setOpen] = useState<PathKey | null>(openSheet);
  const taught = data.traditional.levels.filter(level => level.tracks.length);
  const router = useRouter();
  const writes = useLearningWrites();
  // On the Podcast path, the card names what they're listening to.
  const heard = new Set(data.state?.progress.listenedEpisodeGuids ?? []), titles = new Map(data.episodes.map(episode => [episode.guid, episode.title]));
  const listeningTo = isPodcastPath(current) ? podcastChoiceLine(followingSince(data.state) !== null, (data.state?.plan?.episodeGuids ?? []).filter(guid => isPodcastGuid(guid) && !heard.has(guid)).flatMap(guid => titles.get(guid) ?? [])) : "";

  const watching = current === "video" ? videoChoiceLine(chosenSeries(data.state?.plan, heard)) : "";

  const card = (key: PathKey, title: string, line: string, fact: string) => {
    const isCurrent = keyOf(current) === key;
    return <div className={styles.slot} data-tour-path={key}>
      <div className={styles.path} data-on={isCurrent} style={look(key)}>
        <button type="button" aria-haspopup="dialog" className={styles.head} onClick={() => { setOpen(key); }}>
          {ART[key].art ? <span className={styles.art} aria-hidden="true" /> : <span className={styles.still} aria-hidden="true"><Image src={FOUNDATIONS_STILL} alt="" fill sizes="80px" /><i><PlayIcon /></i></span>}
          <span className={styles.title}>{title}</span>
          <span className={styles.line}>{line}</span>
          <span className={styles.fact}>{fact}</span>
        </button>
      </div>
    </div>;
  };

  // The three levels in brief; the plan page shows every teaching (PPC levels, 3 December 2026).
  const sogpBody = <>
    <ul className={styles.tracks} data-tour="start-level">{taught.map(entry => <li key={entry.level}><span className={styles.no}>{entry.level}</span><span>Level {entry.level} · {SOGP_LEVELS.find(item => item.level === entry.level)?.title}</span><span className={styles.date}>{entry.done >= entry.tracks.length ? "Done" : entry.done ? `${entry.done} of ${entry.tracks.length}` : `${entry.tracks.length} teachings`}</span></li>)}</ul>
    <p className={styles.lede} data-tour="level-finish">Take our suggested path through all three levels in order, or choose your own teachings.</p>
  </>;

  // Someone on a path sees it on its own, then the others to switch to; someone new
  // chooses from them all (user, 2 December 2026).
  const doctrinalFact = "1 hr a day · Levels 1, 2 and 3";
  const cards: Record<PathKey, ReactNode> = {
    sogp: card("sogp", "Doctrinal path", "A teaching, quiz and written response each day", doctrinalFact),
    podcast: card("podcast", "Podcast", listeningTo || "New episodes each day, past ones, or both", isPodcastPath(current) ? "Change episodes or pace" : "From 15 min a day"),
    video: card("video", "Video series", watching || "Watch the foundations of discipleship, then more", current === "video" ? "Change series or pace" : `${VIDEO_COUNT} videos`),
  };
  const currentKey = keyOf(current);
  const order: PathKey[] = ["sogp", "podcast", "video"];

  return <section className={`${learn.page} ${learn.choicePage}`}>
    {currentKey ? <>
      <header className={learn.header}><h1>Your SOGP path</h1><p className={styles.lede}>You keep everything you’ve done. Switching only changes what comes next</p></header>
      <div className={styles.group} data-tour="paths">
        <div className={styles.group}>
          <div className={learn.sectionTitle}><h2>Your current path</h2></div>
          {cards[currentKey]}
        </div>
        <div className={styles.group}>
          <div className={learn.sectionTitle}><h2>Switch to another path</h2></div>
          <div role="group" aria-label="Other learning paths" className={styles.paths}>{order.filter(key => key !== currentKey).map(key => <Fragment key={key}>{cards[key]}</Fragment>)}</div>
        </div>
      </div>
    </> : <>
      <header className={learn.header}><h1>Choose your SOGP path</h1><p className={styles.lede}>See where each one leads. You can change later</p></header>
      <div role="group" aria-label="Learning path" className={styles.paths} data-tour="paths">{order.map(key => <Fragment key={key}>{cards[key]}</Fragment>)}</div>
    </>}
    <p className={styles.lede}>Tap a path to see where it leads and start.</p>
    {!data.canWrite ? <p className={learn.muted}>{learningWriteNotice(data)}</p> : null}
    {open === "sogp" ? <ReportSheet title="Doctrinal path" subtitle="A teaching, quiz and written response each day, through three levels." onClose={() => setOpen(null)}
      footer={() => <button type="button" className={sheetStyles.primary} disabled={!data.canWrite} onClick={() => router.push(writes.href("/dashboard/sogp/plan?path=traditional"))} data-tour="path-continue">{current === "traditional" ? "Change my plan" : "Plan my doctrinal path"}</button>}>
      {() => sogpBody}
    </ReportSheet> : null}
    {open === "podcast" ? <PodcastSheet data={data} onClose={() => setOpen(null)} /> : null}
    {open === "video" ? <VideoSheet data={data} onClose={() => setOpen(null)} /> : null}
  </section>;
}
