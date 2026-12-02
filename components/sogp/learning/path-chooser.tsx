"use client";
import { ChevronRightIcon } from "lucide-react";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import { Fragment, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { describeMonthSplit } from "@/lib/learning/month-calendar";
import { lagosToday } from "@/lib/sogp/daily-date";
import { isPlanPath, isPodcastGuid, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { learningWriteNotice, type LearningViewData } from "@/lib/sogp/learning-view";

import { useLearningWrites } from "./learning-writes";
import learn from "./learning.module.css";
import styles from "./learning-paths.module.css";
import { PaceSwitchConfirm, PathSwitchConfirm } from "./path-switch";

type PathKey = "sogp" | "podcast" | "doctrinal";

/** Each path takes its learning-card field and object (DESIGN.md). Podcast is the brighter sky (user, 24 November). */
const ART: Record<PathKey, { art: string; field: string; ink: string }> = {
  sogp: { art: "sogp", field: "#fcd9c7", ink: "#6e2a17" },
  podcast: { art: "podcast-sky", field: "#d4e8fc", ink: "#16406e" },
  doctrinal: { art: "library", field: "#f3e0c4", ink: "#4d3a26" },
};
const look = (key: PathKey) => ({
  "--field": ART[key].field, "--ink": ART[key].ink,
  "--art-1x": `url("/assets/dashboard/learning-cards/${ART[key].art}-tile-192.webp")`,
  "--art-2x": `url("/assets/dashboard/learning-cards/${ART[key].art}-tile-384.webp")`,
}) as CSSProperties;

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Lagos" });
/** "24–29 Nov", or "28 Nov – 4 Dec" across months. */
function dateRange(from: Date, to: Date) {
  const part = (date: Date, type: "day" | "month") => dayMonth.formatToParts(date).find(entry => entry.type === type)?.value;
  return part(from, "month") === part(to, "month") ? `${part(from, "day")}–${dayMonth.format(to)}` : `${dayMonth.format(from)} – ${dayMonth.format(to)}`;
}
const keyOf = (path: SogpLearningPath | null): PathKey | null => path === "traditional" ? "sogp" : path === "doctrinal" ? "doctrinal" : path ? "podcast" : null;

/**
 * Choose your SOGP path (user and Pastor, 18–24 November). Three coloured
 * cards; tapping one opens its details in a panel under it (tap again to
 * close). The path saves on Continue, before any plan is built, and every
 * path ends on Learning. Existing learners still preview a switch first.
 */
export function PathChooser({ data }: { data: LearningViewData }) {
  const current = data.state?.revision ? data.state.path : null;
  const plan = data.state?.plan ?? null;
  const planHoldsTeachings = current === "doctrinal" || Boolean(plan && [...plan.episodeGuids, ...plan.historyEpisodeGuids].some(guid => !isPodcastGuid(guid)));
  // Drawers (user, 2 December 2026): the page is three calm cards; tapping one opens its sheet.
  const [open, setOpen] = useState<PathKey | null>(null);
  const [pace, setPace] = useState<1 | 2 | null>(current === "podcast_two" ? 2 : current === "podcast_one" ? 1 : null);
  const taught = data.traditional.levels.filter(level => level.tracks.length);
  // Each level is its own Doctrinal path (user, 2 December 2026): any level, no locks.
  const currentLevel = data.state?.level ?? 1;
  const unfinished = taught.find(level => level.done < level.tracks.length) ?? taught[0];
  const [level, setLevel] = useState<number>(current === "traditional" ? currentLevel : unfinished?.level ?? 1);
  // Read once when the chooser opens, so dates stay stable across renders.
  const [openedAt] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const router = useRouter();
  const query = useQueryClient();
  const writes = useLearningWrites();

  const target: SogpLearningPath | null = open === "sogp" ? "traditional" : open === "doctrinal" ? "doctrinal" : open === "podcast" && pace ? pace === 2 ? "podcast_two" : "podcast_one" : null;
  const ready = target !== null && data.canWrite;

  function save(path: SogpLearningPath) {
    setError(null);
    startSave(async () => {
      try {
        const result = await writes.choosePath({ path, expectedRevision: data.state?.revision ?? 0, ...(path === "traditional" ? { level } : {}) });
        if (!result.ok) { setError(result.error); return; }
        query.setQueryData<LearningViewData>(["sogp", "learning-v3"], old => ({ ...(old ?? data), state: result.value }));
        // A plan path without its plan goes on to build it; everything else ends on Learning.
        router.push(writes.href(isPlanPath(path) && !result.value.plan ? `/dashboard/sogp/plan?path=${path}` : "/dashboard/sogp"));
        router.refresh();
      } catch { setError("Couldn’t save your path. Check your connection and try again; your previous choice is unchanged."); }
    });
  }

  function proceed() {
    if (!target) return;
    if (target === current && !(target === "traditional" && level !== currentLevel)) { router.push(writes.href(isPlanPath(target) && !plan ? `/dashboard/sogp/plan?path=${target}` : "/dashboard/sogp")); return; }
    // A plan still to be built saves together with its plan, so the builder opens at once
    // instead of waiting on a save first (user, 2 December 2026).
    const freshPlan = target === "doctrinal" ? !plan || !planHoldsTeachings : isPlanPath(target) && (!plan || planHoldsTeachings);
    if (freshPlan) { router.push(writes.href(`/dashboard/sogp/plan?path=${target}`)); return; }
    // Switching between saved plans previews what's kept first (Paper).
    const podcastSide = (path: SogpLearningPath) => path === "traditional" || path === "podcast_one" || path === "podcast_two";
    if (current && plan && !planHoldsTeachings && podcastSide(current) && podcastSide(target)) { setConfirming(true); return; }
    save(target);
  }

  if (confirming && target && current) {
    const props = { data, target, saving, error, onConfirm: () => save(target), onCancel: () => { setConfirming(false); setError(null); } };
    return current !== "traditional" && target !== "traditional" ? <PaceSwitchConfirm {...props} /> : <PathSwitchConfirm {...props} />;
  }

  const card = (key: PathKey, title: string, line: string, fact: string) => {
    const isCurrent = keyOf(current) === key;
    return <div className={styles.slot} data-tour-path={key}>
      <div className={styles.path} data-on={isCurrent} style={look(key)}>
        <button type="button" aria-haspopup="dialog" className={styles.head} onClick={() => { setOpen(key); setError(null); if (key === "doctrinal") router.prefetch(writes.href("/dashboard/sogp/plan?path=doctrinal")); }}>
          <span className={styles.art} aria-hidden="true" />
          <span className={styles.title}>{title}</span>
          <span className={styles.line}>{line}</span>
          <span className={styles.fact}>{fact}</span>
        </button>
      </div>
    </div>;
  };

  // A level's tracks, one a day from today; then the other levels to choose from.
  const chosen = taught.find(entry => entry.level === level);
  const others = taught.filter(entry => entry.level !== level).map(entry => entry.level);
  const dayFrom = (index: number) => new Date(openedAt + index * 86_400_000);
  const levelFourSoon = !data.traditional.levels.find(entry => entry.level === 4)?.tracks.length;
  const sogpBody = taught.length ? <>
    <span className={styles.ask} id="start-level">Which level?</span>
    <div role="radiogroup" aria-labelledby="start-level" className={styles.choices} data-count="3" data-tour="start-level">
      {taught.map(entry => <button key={entry.level} type="button" role="radio" aria-checked={level === entry.level} className={styles.choice} onClick={() => setLevel(entry.level)}>
        <strong>Level {entry.level}</strong><span>{entry.done >= entry.tracks.length ? "Done" : entry.done ? `${entry.done} of ${entry.tracks.length} done` : `${entry.tracks.length} tracks`}</span>
      </button>)}
    </div>
    {chosen ? <>
      <p className={styles.levelMeta}>{chosen.tracks.length} tracks · {dateRange(dayFrom(0), dayFrom(chosen.tracks.length - 1))}</p>
      <ol className={styles.tracks} data-tour="level-tracks">{chosen.tracks.map((track, index) => <li key={track.title + track.releaseAt}><span className={styles.no}>{index + 1}</span><span>{track.title}</span><span className={styles.date}>{dayMonth.format(dayFrom(index))}</span></li>)}</ol>
      <p className={styles.lede} data-tour="level-finish">
        {chosen.tracks.length} tracks, a track a day, done by <b>{longDate.format(dayFrom(chosen.tracks.length - 1))}</b>. {others.length ? <>Then choose Level {others.length > 1 ? `${others.slice(0, -1).join(", ")} or ${others.at(-1)}` : others[0]}, or what’s next. </> : null}
        {levelFourSoon ? "Level 4 is coming soon." : null}
      </p>
    </> : null}
  </> : <p className={styles.lede}>Your teachings open with your cohort, a track a day with a group review at the end of each level.</p>;

  const finishPodcast = (days: number) => longDate.format(new Date(openedAt + (days - 1) * 86_400_000));
  const podcastBody = <>
    <span className={styles.ask} id="pace">Choose your pace</span>
    <div role="radiogroup" aria-labelledby="pace" className={styles.choices} data-tour="pace">
      {([[1, "15 min a day", "1 episode"], [2, "30 min a day", "2 episodes"]] as const).map(([value, label, sub]) => <button key={value} type="button" role="radio" aria-checked={pace === value} className={styles.choice} onClick={() => { setPace(value); setError(null); }}><strong>{label}</strong><span>{sub}</span></button>)}
    </div>
    {/* The shared month (Pastor, 25 November 2026): the plan in the months it falls in, not 30 days of your own. */}
    {pace ? <p className={styles.lede} data-tour="pace-finish">{pace * 30} episodes, {pace === 2 ? "two" : "one"} a day: {describeMonthSplit(lagosToday(), 30, pace)}, done by <b>{finishPodcast(30)}</b>. Then the doctrinal path from level 1.</p> : null}
    {pace && planHoldsTeachings ? <p className={styles.lede}>Your personalised path’s order is set aside. Your listens stay.</p> : null}
  </>;

  const doctrinalBody = <>
    <p className={styles.lede} data-tour="doctrinal-note">Choose from the Doctrinal path’s levels, the podcast and the Library next. One a day for a month, up to 30, and it counts toward your certificate.</p>
    {plan && !planHoldsTeachings ? <p className={styles.lede}>Your podcast plan’s order is set aside. Your listens stay.</p> : null}
  </>;

  // The current path says what tapping does next, never "Keep this path" (user, 2 December 2026).
  const action = !target ? "Continue" : target === "traditional" && (current !== "traditional" || level !== currentLevel) ? `Start Level ${level}` : target === current ? (target === "traditional" ? `Continue Level ${level}` : !plan ? (target === "doctrinal" ? "Choose my teachings" : "Build my podcast plan") : target === "doctrinal" ? "Continue my teachings" : "Continue listening") : target === "doctrinal" ? "Choose my teachings" : "Build my podcast plan";
  const sheet = (key: PathKey, title: string, line: string, body: ReactNode) => open === key ? <ReportSheet title={title} subtitle={line} onClose={() => { setOpen(null); setError(null); if (current === "traditional") setLevel(currentLevel); }}
    footer={() => <>
      {error ? <p role="alert" className={learn.error}>{error}</p> : null}
      {key === "podcast" && !pace ? <p className={styles.footNote}>Choose a pace to continue</p> : null}
      <button type="button" className={sheetStyles.primary} disabled={!ready || saving} onClick={proceed} data-tour="path-continue">{saving ? "Saving…" : action}</button>
    </>}>
    {() => body}
  </ReportSheet> : null;

  // Someone on a path sees it on its own, then the others to switch to; someone new
  // chooses from all three (user, 2 December 2026).
  const doctrinalFact = current === "traditional" ? `Level ${currentLevel} · 1 hr a day` : `1 hr a day · Level ${taught.map(entry => entry.level).join(", ").replace(/, (\d)$/, " or $1") || "1, 2 or 3"}`;
  const cards: Record<PathKey, ReactNode> = {
    sogp: card("sogp", "Doctrinal path", "A teaching, quiz and written response each day", doctrinalFact),
    podcast: card("podcast", "Podcast", "Short episodes at your own pace", "15 or 30 min a day"),
    doctrinal: card("doctrinal", "Personalised path", "The doctrinal series you want, in your order", "One a day · up to 30"),
  };
  const currentKey = keyOf(current);
  const order: PathKey[] = ["sogp", "podcast", "doctrinal"];

  return <section className={`${learn.page} ${learn.choicePage}`}>
    {currentKey ? <>
      <header className={learn.header}><h1>Your SOGP path</h1><p className={styles.lede}>You keep everything you’ve done. Switching only changes what comes next</p></header>
      <div className={styles.group} data-tour="paths">
        <div className={styles.group}>
          <div className={learn.sectionTitle}><h2>Your current path</h2></div>
          {cards[currentKey]}
        </div>
        {current === "traditional" && taught.length > 1 ? <div className={styles.group}>
          <div className={learn.sectionTitle}><h2>Switch to another level</h2></div>
          <div className={learn.rows}>{taught.filter(entry => entry.level !== currentLevel).map(entry =>
            <button key={entry.level} type="button" aria-haspopup="dialog" className={`${learn.row} ${styles.levelRow}`} onClick={() => { setLevel(entry.level); setOpen("sogp"); setError(null); }}>
              <span><strong>Level {entry.level} · {SOGP_LEVELS.find(item => item.level === entry.level)?.title}</strong><span className={styles.levelMeta}>{entry.done >= entry.tracks.length ? "Done" : entry.done ? `${entry.done} of ${entry.tracks.length} done` : `${entry.tracks.length} tracks`}</span></span>
              <ChevronRightIcon className="size-4" aria-hidden="true" />
            </button>)}
          </div>
        </div> : null}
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
    {sheet("sogp", "Doctrinal path", "A teaching, quiz and written response each day. Each level is its own path.", sogpBody)}
    {sheet("podcast", "Podcast", "Short episodes at your own pace", podcastBody)}
    {sheet("doctrinal", "Personalised path", "The doctrinal series you want, in your order", doctrinalBody)}
  </section>;
}
