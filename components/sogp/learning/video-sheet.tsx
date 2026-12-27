"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import type { LearningViewData } from "@/lib/sogp/learning-view";
import { chosenSeries, VIDEO_SERIES } from "@/lib/sogp/video-series";
import { saveFailure } from "@/lib/stale-page";

import { useLearningWrites } from "./learning-writes";
import { PaceChoice } from "./pace-choice";
import styles from "./podcast-sheet.module.css";

/**
 * What to watch on the Video series path (user, 27 December 2026), in the Podcast sheet's shape: whole
 * series in the order tapped, then how many a day. Someone already on the path changes them here too.
 */
export function VideoSheet({ data, onClose }: { data: LearningViewData; onClose: () => void }) {
  const state = data.state?.revision ? data.state : null;
  const watched = useMemo(() => new Set(data.state?.progress.listenedEpisodeGuids ?? []), [data.state]);
  const [saved] = useState(() => {
    const plan = state?.path === "video" ? state.plan : null;
    return { editing: Boolean(plan), picks: chosenSeries(plan, watched), pace: plan?.episodesPerDay ?? 1 };
  });
  // Someone new starts on the first series they haven't finished: Discipleship foundations.
  const [picks, setPicks] = useState(() => saved.editing ? saved.picks : VIDEO_SERIES.filter(item => item.videos.some(video => !watched.has(video.guid))).slice(0, 1).map(item => item.id));
  const [pace, setPace] = useState<1 | 2>(saved.pace);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const router = useRouter();
  const query = useQueryClient();
  const writes = useLearningWrites();
  const changed = pace !== saved.pace || JSON.stringify(picks) !== JSON.stringify(saved.picks);

  function save() {
    setError(null);
    startSave(async () => {
      try {
        const result = await writes.saveVideo({ expectedRevision: data.state?.revision ?? 0, pace, series: picks });
        if (!result.ok) { setError(result.error); return; }
        query.setQueryData<LearningViewData>(["sogp", "learning-v3"], old => ({ ...(old ?? data), state: result.value }));
        router.push(writes.href("/dashboard/sogp"));
        router.refresh();
      } catch (cause) { setError(saveFailure(cause, "Couldn’t save that. Check your connection and try again.")); }
    });
  }

  return <ReportSheet title={saved.editing ? "Your video series" : "Video series"} onClose={onClose} footer={() => <>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    <button type="button" className={sheetStyles.primary} disabled={!data.canWrite || saving || !picks.length || (saved.editing && !changed)} onClick={save} data-tour="path-continue">{saving ? "Saving…" : saved.editing ? "Save" : "Start watching"}</button>
  </>}>
    {() => <div className={styles.options} data-tour="video-options">
      <ul className={styles.series} aria-label="Series">{VIDEO_SERIES.map(item => {
        const at = picks.indexOf(item.id), seen = item.videos.filter(video => watched.has(video.guid)).length, all = seen === item.videos.length;
        return <li key={item.id} data-on={at >= 0}><div className={styles.seriesRow}>
          <span className={styles.seriesName}><b>{item.title}</b><small>{item.videos.length} videos{all ? " · all watched" : seen ? ` · ${seen} watched` : ""}</small></span>
          {all ? null : <button type="button" className={styles.order} aria-pressed={at >= 0} aria-label={`${at >= 0 ? "Remove" : "Add"} ${item.title}`} onClick={() => setPicks(list => at >= 0 ? list.filter(id => id !== item.id) : [...list, item.id])}><i>{at >= 0 ? at + 1 : null}</i></button>}
        </div></li>;
      })}</ul>
      <div className={styles.paceAlone}><PaceChoice noun="video" value={pace} onChange={setPace} /></div>
    </div>}
  </ReportSheet>;
}
