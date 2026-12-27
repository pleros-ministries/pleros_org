"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, ChevronRightIcon } from "lucide-react";

import { setSogpListenedAction } from "@/app/_actions/sogp-learning-actions";
import group from "@/components/community/discipleship/discipleship-group.module.css";
import { useAskAfterTeaching } from "@/components/sogp/ask-after-teaching";
import { learningResume, type LearningViewData } from "@/lib/sogp/learning-view";
import { forgetPlay } from "@/lib/sogp/play-href";
import { videoOf, VIDEO_SERIES, watchHref } from "@/lib/sogp/video-series";
import { saveFailure } from "@/lib/stale-page";

import { SeriesPlayer } from "./series-player";
import styles from "./watch-page.module.css";

/** One video from the Video series path: the player, its place in the series, Mark watched, then what's next. */
export function WatchPage({ data, requestedVideo, play = false }: { data: LearningViewData; requestedVideo?: string; play?: boolean }) {
  const plan = data.state?.path === "video" ? data.state.plan : null;
  const [first] = useState(() => data.state?.path === "video" ? learningResume(data.state)?.episodeGuids.find(guid => !data.state?.progress.listenedEpisodeGuids.includes(guid)) : undefined);
  const video = videoOf(requestedVideo ?? first ?? "");
  const guid = video?.guid ?? "";
  const saved = Boolean(data.state?.progress.listenedEpisodeGuids.includes(guid));
  // Shown at once, put back with a message if it doesn't save.
  const [now, setNow] = useState<{ guid: string; watched: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watched = now?.guid === guid ? now.watched : saved;
  const revision = useRef(0);
  const router = useRouter();
  const query = useQueryClient();
  const ask = useAskAfterTeaching();
  // Opened from a play button: it starts by itself, once.
  const [autoPlay] = useState(() => play ? guid : null);
  useEffect(() => { if (play) forgetPlay(); }, [play]);

  async function mark() {
    if (!video || saving) return;
    const next = !watched;
    setNow({ guid, watched: next }); setSaving(true); setError(null);
    try {
      const result = await setSogpListenedAction({ episodeGuid: guid, listened: next, expectedRevision: Math.max(revision.current, data.state?.revision ?? 0) });
      if (!result.ok) { setNow({ guid, watched: !next }); setError(result.error); return; }
      revision.current = result.value.revision;
      query.setQueryData<LearningViewData>(["sogp", "learning-v3"], old => ({ ...(old ?? data), state: result.value }));
      router.refresh();
      if (next) ask.prompt({ guid, title: video.title });
    } catch (cause) { setNow({ guid, watched: !next }); setError(saveFailure(cause, "Couldn’t save that. Check your connection and try again.")); }
    finally { setSaving(false); }
  }

  if (!video) return <section className={`${styles.page} ${styles.empty}`}>
    <p>{plan ? "You’ve watched every video you chose." : "Choose a video series to start watching."}</p>
    <Link href="/dashboard/sogp/path?open=video">Choose your series</Link>
  </section>;

  const queue = plan?.episodeGuids ?? [], at = queue.indexOf(guid), seen = new Set(data.state?.progress.listenedEpisodeGuids ?? []);
  const next = queue.slice(at + 1).filter(item => !seen.has(item)).flatMap(item => videoOf(item) ?? []).slice(0, 3);
  const mine = Boolean(plan && [...plan.episodeGuids, ...plan.historyEpisodeGuids].includes(guid));
  const total = VIDEO_SERIES.find(item => item.id === video.seriesId)!.videos.length;
  return <section className={styles.page}>
    <SeriesPlayer key={guid} src={video.src} title={video.title} cover={video.cover} portrait={video.portrait} autoPlay={autoPlay === guid} />
    <div className={styles.now}>
      <div><h1>{video.title}</h1><p>{video.series} · {video.number} of {total}</p></div>
      {mine ? <button type="button" className={styles.mark} aria-pressed={watched} disabled={!data.canWrite} onClick={() => { void mark(); }}>{watched ? <><CheckIcon strokeWidth={2.6} aria-hidden="true" />Watched</> : "Mark watched"}</button> : null}
    </div>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    {next.length ? <>
      <div className={group.sectionTitle}><h2>Up next</h2></div>
      <div className={group.panel}><ul className={group.list}>{next.map(item => <li key={item.guid} className={styles.item}>
        <Link href={watchHref(item.guid)} prefetch={false} className={styles.next}><span>{item.number}</span><b>{item.title}{item.seriesId === video.seriesId ? null : <small>{item.series}</small>}</b><ChevronRightIcon aria-hidden="true" /></Link>
      </li>)}</ul></div>
    </> : null}
    {ask.ui}
  </section>;
}
