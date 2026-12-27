import "server-only";

import { getLearningCatalogue } from "@/lib/db/queries/learning-catalogue";
import { listEpisodesHeardOn } from "@/lib/db/queries/month-activity";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getActiveSogpJourney } from "@/lib/db/queries/sogp-journey";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import { lagosToday } from "@/lib/sogp/daily-date";
import { doctrinalOrder, doctrinalPicks } from "@/lib/sogp/doctrinal-order";
import { isPodcastPath, type SogpLearningPath } from "@/lib/sogp/learning-input";
import { learningResume, planDayHeardToday, type LearningEpisode } from "@/lib/sogp/learning-view";
import { followedWeek, followingSince, minutesLabel, newEpisodeHref, newEpisodeLabel, newEpisodeToday, newTodayNote, podcastChoiceLine } from "@/lib/sogp/podcast-follow";
import { partOf, seriesOf } from "@/lib/sogp/podcast-series";
import { chosenSeries, videoChoiceLine, videoLabel, videoOf, watchHref } from "@/lib/sogp/video-series";

import { todaysSogpTrack } from "./home";
import { lagosMinutes } from "./home-tasks";
import { videosToday } from "./video-teaching";
import type { LearningFold, LearningListen, LearningPhase, LearningPrompt, LearningToday } from "./learning-today";

const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const weekdayOf = (dateKey: string) => weekdayFormat.format(new Date(`${dateKey}T00:00:00.000Z`));

export type LearningHubData = {
  /** null before the learner has chosen a path. */
  path: SogpLearningPath | null;
  /** On the podcast path, what they chose: "New episodes · Faith Stand"; on Video series, the series. */
  listening: string | null;
  state: LearningPhase;
  /** A podcast path chosen but nothing picked to hear yet. */
  planless: boolean;
  /** Every level, the whole podcast plan or every video chosen is done: what's next is chosen on the path page. */
  finished: "levels" | "plan" | "videos" | null;
  today: LearningToday | null;
  /** What to do when there's no teaching for today, or after finishing. */
  prompt: LearningPrompt | null;
  /** Lessons from earlier days not yet done. Optional: today's teaching is never blocked by them. */
  catchUp: { count: number; days: string[]; href: string } | null;
  certificate: { available: boolean; done: number; total: number };
  folds: LearningFold[];
};

const secondsOf = (duration: string) => duration.split(":").map(Number).reduce((total, value) => Number.isNaN(value) ? total : total * 60 + value, 0);

/**
 * Read-only projection for Learning, built from the same reads and the same choice of today's
 * teaching as You Home, so the two never disagree. `state` is the learner's saved path and plan,
 * already loaded by the page: reading it again would queue behind the same per-learner lock.
 */
export async function getLearningHubData(userId: string, state: SogpLearningState | null): Promise<LearningHubData | null> {
  const day = lagosToday();
  const since = followingSince(state);
  const podcast = Boolean(isPodcastPath(state?.path) && (state?.plan || since)), video = Boolean(state?.path === "video" && state.plan);
  const [course, journey, episodes, heardTodayGuids] = await Promise.all([
    getSogpDashboardData(userId),
    getActiveSogpJourney(userId).catch(() => null),
    podcast ? getLearningCatalogue().catch(() => []) : Promise.resolve([]),
    podcast || video ? listEpisodesHeardOn(userId, day).catch(() => []) : Promise.resolve([]),
  ]);
  if (!course) return null;

  const path = state?.revision ? state.path : course.tracks.some(track => track.completed) ? "traditional" : null;
  const planless = isPodcastPath(path) && !state?.plan && !since;
  // Cohort status isn't kept current, so the cohort's own dates decide the phase.
  const now = Date.now();
  // No path yet asks for one first, whatever the cohort's dates (fix 1, 17 November walkthrough).
  const phase: LearningPhase = course.learnerState === "withdrawn" ? "withdrawn"
    : !path ? "start"
    : course.learnerState === "completed" || now > new Date(course.cohort.endsAt).getTime() ? "completed"
    : now < new Date(course.cohort.startsAt).getTime() ? "preparing"
    : "active";

  const published = course.tracks.filter((track): track is typeof track & { dayNumber: number } => track.lesson.status === "published" && track.dayNumber != null);
  // The Doctrinal path in the order it's taken: the learner's own picks, or Level 1, 2 then 3.
  const ordered = doctrinalOrder(published, state);
  const levelsDone = !podcast && !video && ordered.length > 0 && ordered.every(track => track.completed);

  const catalogue = new Map<string, LearningEpisode>(episodes.map(row => [row.guid, row]));
  const heard = new Set(state?.progress.listenedEpisodeGuids ?? []), heardToday = new Set(heardTodayGuids);
  const waiting = podcast || video ? learningResume(state) : null;
  const newToday = since ? newEpisodeToday({ episodes, since, listened: heard, heardToday, todayKey: day, minutesNow: lagosMinutes() }) : null;
  const planDone = podcast && !since && !waiting;
  const finished = levelsDone ? "levels" : planDone ? "plan" : video && !waiting ? "videos" : null;

  let today: LearningToday | null = null;
  if (phase === "withdrawn" || phase === "start" || planless) today = null;
  else if (video) {
    const listens: LearningListen[] = videosToday(state, heardToday).map(item => ({ ...item, audioUrl: videoOf(item.mark.guids[0]!)?.src ?? null }));
    today = { noun: "video", listens, assessment: null, written: null, note: null, about: listens[0] ? { guid: videosToday(state, heardToday)[0]!.mark.guids[0]!, title: listens[0].title } : null };
  } else if (podcast) {
    const revision = state?.revision ?? 0;
    // One recording's saved place; a day of two starts at the first not heard.
    const positionOf = (guids: string[]) => {
      const guid = guids.find(item => !heard.has(item)), saved = state?.progress.playbackPositions.find(row => row.episodeGuid === guid)?.positionSeconds ?? 0;
      const duration = secondsOf(catalogue.get(guid ?? "")?.duration ?? "");
      return guid && saved > 0 && duration > saved ? { seconds: saved, duration } : null;
    };
    const listens: LearningListen[] = [];
    let about: LearningToday["about"] = null;
    if (newToday?.kind === "episode") {
      const { episode } = newToday;
      about = { guid: episode.guid, title: episode.title };
      listens.push({ title: episode.title, line: [newEpisodeLabel(newToday), minutesLabel(episode.duration)].filter(Boolean).join(" · "), href: newEpisodeHref(episode.guid), listened: newToday.heard,
        mark: { kind: "plan", guids: [episode.guid], revision }, position: positionOf([episode.guid]) });
    }
    // The plan day finished today stays until tomorrow (user, 26 December 2026).
    const planDay = planDayHeardToday(state, heardToday) ?? waiting;
    if (planDay) {
      const rows = planDay.episodeGuids.map(guid => catalogue.get(guid)), first = rows[0]?.title ?? "Your podcast plan";
      const minutes = Math.round(rows.reduce((sum, row) => sum + secondsOf(row?.duration ?? ""), 0) / 60);
      about ??= { guid: planDay.episodeGuids[0]!, title: first };
      listens.push({ title: rows.length > 1 && seriesOf(first) ? `${seriesOf(first)} · ${rows.map(row => partOf(row?.title ?? "Episode").replace(" ", "\u00a0")).join(" and ")}` : first,
        line: [since ? rows.length > 1 ? "Past episodes" : "Past episode" : rows.length > 1 ? `${rows.length} episodes` : null, minutes ? `${minutes} min` : null].filter(Boolean).join(" · "),
        href: `/dashboard/sogp/listen?day=${planDay.dayNumber}`, listened: planDay.episodeGuids.every(guid => heard.has(guid)), mark: { kind: "plan", guids: planDay.episodeGuids, revision }, position: positionOf(planDay.episodeGuids) });
    }
    today = { noun: "episode", listens, assessment: null, written: null, note: newToday ? newTodayNote(newToday) : null, about };
  } else if (!levelsDone) {
    // You Home's own choice of today's teaching, then the next one still open.
    const dated = todaysSogpTrack(journey?.days ?? [], day);
    const track = published.find(item => item.dayNumber === dated?.dayNumber) ?? ordered.find(item => item.accessible && !item.completed);
    if (track) {
      const href = `/dashboard/sogp/course/day/${track.dayNumber}`;
      const written = journey?.days.find(row => row.track?.dayNumber === track.dayNumber)?.track?.writtenResponseStatus;
      today = { noun: "teaching", note: null, about: { guid: `sogp-lesson-${track.lesson.id}`, title: track.lesson.title },
        listens: [{ title: track.lesson.title, line: "Press play to start", href, listened: track.progress.audioListened, mark: { kind: "day", dayNumber: track.dayNumber }, audioUrl: track.lesson.audioUrl }],
        assessment: { done: track.progress.quizPassed, href: `${href}?tab=quiz` },
        written: track.lesson.responsePrompt ? { done: track.progress.writtenApproved || Boolean(written && written !== "draft"), href: `${href}?tab=response` } : null };
    }
  }

  const prompt: LearningPrompt | null = phase === "withdrawn" ? null
    : phase === "start" ? { title: "Choose your SOGP path", line: "Doctrinal teachings, the podcast or video series", href: "/dashboard/sogp/path" }
    : planless ? { title: "Choose what to listen to", line: "New episodes, past ones, or both", href: "/dashboard/sogp/path?open=podcast" }
    : finished ? { title: "Choose what’s next", line: "Another path or level, so you always have something to learn", href: "/dashboard/sogp/path" }
    : podcast && !today?.listens.length ? { title: "Podcast library", line: "Every episode, to hear any time", href: "/dashboard/podcast" }
    : !podcast && !video && !today ? { title: "Pre-SOGP", line: "Open now, while you wait for your first teaching", href: "/dashboard/pre-sogp" }
    : null;

  // Missed earlier days with an open, unfinished teaching. Never blocks today.
  const missed = !podcast && !video && phase === "active" && journey ? journey.days.filter(row => row.dateKey < day && row.track?.accessible && !row.track.assessmentComplete) : [];
  const catchUp = missed.length ? { count: missed.length, days: missed.slice(-3).map(row => weekdayOf(row.dateKey)), href: `/dashboard/sogp/course/day/${missed[0]!.track!.dayNumber}` } : null;

  const folds: LearningFold[] = [];
  if (phase !== "withdrawn" && !planless && path) {
    if (since) {
      // This week's, so a missed one is easy to find (user, 27 December 2026).
      const week = followedWeek({ episodes, since, listened: heard, todayKey: day });
      const out = week.filter(item => item.episode), left = out.filter(item => !item.heard).length;
      if (week.length) folds.push({ key: "week", title: "This week’s new episodes", line: !out.length ? "The first is still to come" : left ? `${left} not heard yet` : "All heard",
        items: week.map(({ dateKey, episode, heard: done }) => ({ key: dateKey, lead: weekdayOf(dateKey), title: episode?.title ?? "Still to come", done, today: dateKey === day, href: episode ? newEpisodeHref(episode.guid) : null })) });
    }
    if (podcast && state?.plan) {
      const guids = [...new Set([...state.plan.historyEpisodeGuids, ...state.plan.episodeGuids])], current = new Set(waiting?.episodeGuids ?? []);
      folds.push({ key: "plan", title: since ? "Your past episodes" : "Your podcast plan", line: `${guids.filter(guid => heard.has(guid)).length} of ${guids.length} listened`,
        items: guids.map((guid, index) => ({ key: guid, lead: String(index + 1), title: catalogue.get(guid)?.title ?? "Episode", done: heard.has(guid), today: current.has(guid), href: null })) });
    }
    if (video && state?.plan) {
      const guids = [...new Set([...state.plan.historyEpisodeGuids, ...state.plan.episodeGuids])], current = new Set(waiting?.episodeGuids ?? []);
      folds.push({ key: "videos", title: "Your videos", line: `${guids.filter(guid => heard.has(guid)).length} of ${guids.length} watched`,
        items: guids.map((guid, index) => ({ key: guid, lead: String(index + 1), title: videoLabel(guid), done: heard.has(guid), today: current.has(guid), href: videoOf(guid) ? watchHref(guid) : null })) });
    }
    if (!podcast && !video) {
      const now = ordered.find(track => track.lesson.id === Number(today?.about?.guid.replace("sogp-lesson-", ""))) ?? ordered.at(-1);
      const own = Boolean(doctrinalPicks(state)), level = now?.curriculumLevel ?? 1;
      const tracks = own ? ordered : ordered.filter(track => track.curriculumLevel === level);
      if (tracks.length) folds.push({ key: "level", title: own ? "Your teachings" : `Level ${level} · ${SOGP_LEVELS.find(item => item.level === level)?.title ?? ""}`, line: `${tracks.filter(track => track.progress.audioListened).length} of ${tracks.length} listened`,
        items: tracks.map((track, index) => ({ key: String(track.id), lead: String(index + 1), title: track.lesson.title, done: track.progress.audioListened, today: track === now && !finished, href: track.accessible ? `/dashboard/sogp/course/day/${track.dayNumber}` : null })) });
    }
  }

  return {
    path, state: phase, planless, finished, today, prompt, catchUp, folds,
    listening: video ? videoChoiceLine(chosenSeries(state?.plan, heard)) || null : podcast ? podcastChoiceLine(Boolean(since), (state?.plan?.episodeGuids ?? []).filter(guid => !heard.has(guid)).flatMap(guid => catalogue.get(guid)?.title ?? [])) || null : null,
    certificate: { available: Boolean(course.certificate && !course.certificate.revokedAt), done: published.filter(track => track.completed).length, total: published.length },
  };
}
