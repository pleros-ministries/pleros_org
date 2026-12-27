"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from "lucide-react";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { isPodcastGuid, isPodcastPath } from "@/lib/sogp/learning-input";
import { podcastSuggestion, type LearningViewData } from "@/lib/sogp/learning-view";
import { followingSince } from "@/lib/sogp/podcast-follow";
import { isStalePage, saveFailure } from "@/lib/stale-page";
import { partOf, podcastGroups, seriesNames, seriesOf } from "@/lib/sogp/podcast-series";

import { useLearningWrites } from "./learning-writes";
import { PaceChoice } from "./pace-choice";
import styles from "./podcast-sheet.module.css";

/** A series in the order it was added, with the parts chosen from it. */
type Pick = { id: string; guids: string[] };

/**
 * What to listen to on the Podcast path (user, 27 December 2026): new episodes as they come out, past
 * ones, or both, and how many past ones a day. Someone already on the path changes their series or
 * episodes here too. A second step picks whole series or single parts, played in the order added; one
 * they've finished can be picked to hear again, from the top, and stays finished.
 */
export function PodcastSheet({ data, onClose }: { data: LearningViewData; onClose: () => void }) {
  const state = data.state?.revision ? data.state : null;
  const episodes = useMemo(() => data.episodes.filter(episode => isPodcastGuid(episode.guid)), [data.episodes]);
  const titles = useMemo(() => new Map(episodes.map(episode => [episode.guid, episode.title])), [episodes]);
  const groups = useMemo(() => podcastGroups(episodes), [episodes]);
  // Heard at least once, whether or not it's waiting to be heard again.
  const heard = useMemo(() => new Set([...(data.state?.progress.listenedEpisodeGuids ?? []), ...(data.state?.progress.hearingAgain ?? [])]), [data.state]);
  const done = useMemo(() => new Set(data.state?.progress.listenedEpisodeGuids ?? []), [data.state]);
  const suggested = (pace: 1 | 2) => podcastSuggestion(episodes, pace).filter(guid => !heard.has(guid));

  // What's saved now: the episodes still to hear, as series in their order.
  const [saved] = useState(() => {
    const plan = state?.plan && ![...state.plan.episodeGuids, ...state.plan.historyEpisodeGuids].some(guid => !isPodcastGuid(guid)) ? state.plan : null;
    const queue = plan?.episodeGuids.filter(guid => !done.has(guid)) ?? [];
    const pace = plan?.episodesPerDay ?? 1;
    const following = followingSince(state) !== null;
    const own = queue.length > 0 && JSON.stringify(queue) !== JSON.stringify(suggested(pace));
    const groupOf = new Map(groups.flatMap(group => group.items.map(item => [item.guid, group.id] as const)));
    const picks: Pick[] = [];
    if (own) for (const guid of queue) {
      const id = groupOf.get(guid);
      if (!id) continue;
      const pick = picks.find(item => item.id === id);
      if (pick) pick.guids.push(guid); else picks.push({ id, guids: [guid] });
    }
    return { editing: isPodcastPath(state?.path) && Boolean(plan || following), following, past: queue.length > 0, own, queue, pace, picks };
  });
  const [fresh, setFresh] = useState(saved.editing ? saved.following : !saved.past);
  const [past, setPast] = useState(saved.past);
  const [own, setOwn] = useState(saved.own);
  const [picks, setPicks] = useState(saved.picks);
  const [pace, setPace] = useState<1 | 2>(saved.pace);
  const [step, setStep] = useState<"choices" | "picker">("choices");
  const [unfolded, setUnfolded] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The page is older than Pleros now is: only a reload can save (27 December 2026).
  const [stale, setStale] = useState(false);
  const [saving, startSave] = useTransition();
  const router = useRouter();
  const query = useQueryClient();
  const writes = useLearningWrites();

  // Their saved order is kept exactly unless the episodes change; our own order grows with the pace.
  const sameEpisodes = saved.past && own === saved.own && (own ? JSON.stringify(picks) === JSON.stringify(saved.picks) : pace === saved.pace);
  const chosen = sameEpisodes ? saved.queue : own ? picks.flatMap(pick => pick.guids) : suggested(pace);
  const changed = fresh !== saved.following || past !== saved.past || (past && (pace !== saved.pace || !sameEpisodes));
  const ready = data.canWrite && (fresh || past) && (!past || chosen.length > 0) && (changed || !saved.editing);
  const minutes = (fresh ? 17 : 0) + (past ? 15 * pace : 0);

  const setParts = (id: string, guids: string[]) => {
    setOwn(true);
    setPicks(list => !guids.length ? list.filter(pick => pick.id !== id) : list.some(pick => pick.id === id) ? list.map(pick => pick.id === id ? { id, guids } : pick) : [...list, { id, guids }]);
  };

  function save() {
    setError(null);
    startSave(async () => {
      try {
        const result = await writes.savePodcast({ expectedRevision: data.state?.revision ?? 0, followNew: fresh, pace, episodeGuids: !past ? null : sameEpisodes ? undefined : chosen,
          ...(past && !sameEpisodes && chosen.some(guid => heard.has(guid)) ? { hearAgain: chosen.filter(guid => heard.has(guid)) } : {}) });
        if (!result.ok) { setError(result.error); return; }
        query.setQueryData<LearningViewData>(["sogp", "learning-v3"], old => ({ ...(old ?? data), state: result.value }));
        router.push(writes.href("/dashboard/sogp"));
        router.refresh();
      } catch (cause) { setStale(isStalePage(cause)); setError(saveFailure(cause, "Couldn’t save that. Check your connection and try again.")); }
    });
  }

  const suggestedCount = suggested(pace).length;
  const picker = !episodes.length ? <p className={styles.total}>The episodes can’t be loaded right now. Try again in a moment.</p> : <ul className={styles.series}>
    {suggestedCount ? <li data-on={!own}><div className={styles.seriesRow}>
      <span className={styles.seriesName}><b>Suggested order</b><small>{suggestedCount} {suggestedCount === 1 ? "episode" : "episodes"}</small></span>
      <button type="button" className={styles.order} aria-pressed={!own} aria-label="Use the suggested order" onClick={() => { setOwn(false); setPicks([]); }}><i>{own ? null : <CheckIcon size={13} strokeWidth={3} />}</i></button>
    </div></li> : null}
    {groups.map(group => {
      const at = own ? picks.findIndex(pick => pick.id === group.id) : -1, on = picks[at]?.guids ?? [];
      const all = group.items.map(item => item.guid), left = all.filter(guid => !heard.has(guid)), expanded = unfolded === group.id;
      const count = `${all.length} ${all.length === 1 ? "episode" : "episodes"}`;
      // A finished series is added whole, to hear again; one part-way through adds what's left.
      const whole = left.length ? left : all, again = on.some(guid => heard.has(guid));
      const line = again ? on.length === all.length && !left.length ? `${count} · to hear again` : `${on.length} of ${all.length} chosen`
        : on.length && on.length < left.length ? `${on.length} of ${left.length} chosen` : !left.length ? `${count} · all heard` : left.length < all.length ? `${count} · ${all.length - left.length} heard` : count;
      return <li key={group.id} data-on={at >= 0}>
        <div className={styles.seriesRow}>
          <button type="button" className={styles.seriesName} aria-expanded={expanded} onClick={() => setUnfolded(expanded ? null : group.id)}><b>{group.title}</b><small>{line}<ChevronDownIcon aria-hidden="true" /></small></button>
          <button type="button" className={styles.order} aria-pressed={at >= 0} aria-label={at >= 0 ? `Remove ${group.title}` : left.length ? `Add ${group.title}` : `Hear ${group.title} again`} onClick={() => setParts(group.id, at >= 0 ? [] : whole)}><i>{at >= 0 ? at + 1 : null}</i></button>
        </div>
        <div className={styles.fold} data-open={expanded} inert={!expanded}><div><div className={styles.parts} data-single={group.id === "singles" || undefined}>{group.items.map(item => {
          const before = heard.has(item.guid), picked = on.includes(item.guid);
          return <button key={item.guid} type="button" aria-pressed={picked} data-heard={before || undefined} onClick={() => setParts(group.id, picked ? on.filter(guid => guid !== item.guid) : all.filter(guid => guid === item.guid || on.includes(guid)))}>{seriesOf(item.title) ? partOf(item.title) : item.title}{before ? <small>{picked ? "Again" : "Heard"}</small> : null}</button>;
        })}</div></div></div>
      </li>;
    })}
  </ul>;

  const pastName = own ? picks.length ? seriesNames(chosen.map(guid => titles.get(guid) ?? "Episode")) : "None chosen yet" : suggestedCount || sameEpisodes ? "Suggested order" : "None chosen yet";
  return <ReportSheet title={step === "picker" ? "Choose episodes" : saved.editing ? "Your podcast" : "Podcast"} steady={step === "picker"}
    back={step === "picker" ? "Back" : undefined} onBack={step === "picker" ? () => setStep("choices") : undefined} onClose={onClose}
    footer={() => step === "picker" ? <button type="button" className={sheetStyles.primary} disabled={!chosen.length} onClick={() => setStep("choices")}>Done</button> : <>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      {stale ? <button type="button" className={sheetStyles.primary} onClick={() => window.location.reload()}>Reload</button>
        : <button type="button" className={sheetStyles.primary} disabled={!ready || saving} onClick={save} data-tour="path-continue">{saving ? "Saving…" : saved.editing ? "Save" : "Start listening"}</button>}
    </>}>
    {() => step === "picker" ? picker : <div className={styles.options} role="group" aria-label="What to listen to" data-tour="podcast-options">
      <div className={styles.option} data-on={fresh}>
        <button type="button" role="checkbox" aria-checked={fresh} className={styles.pick} onClick={() => setFresh(value => !value)}>
          <span><b>New episodes</b><small>Monday to Saturday</small></span><span className={styles.box} aria-hidden="true">{fresh ? <CheckIcon strokeWidth={3} /> : null}</span>
        </button>
      </div>
      <div className={styles.option} data-on={past}>
        <button type="button" role="checkbox" aria-checked={past} className={styles.pick} onClick={() => setPast(value => !value)}>
          <span><b>Past episodes</b></span><span className={styles.box} aria-hidden="true">{past ? <CheckIcon strokeWidth={3} /> : null}</span>
        </button>
        <div className={styles.fold} data-open={past} inert={!past}><div><div className={styles.lines}>
          <button type="button" className={styles.lineRow} onClick={() => setStep("picker")}><span>{pastName}</span><em>Change<ChevronRightIcon aria-hidden="true" /></em></button>
          <PaceChoice noun="episode" value={pace} onChange={setPace} />
        </div></div></div>
      </div>
      {minutes ? <p className={styles.total}>About {minutes} min a day</p> : null}
    </div>}
  </ReportSheet>;
}
