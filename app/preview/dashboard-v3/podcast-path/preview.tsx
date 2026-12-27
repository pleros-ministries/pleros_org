"use client";

import { useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { savePodcast } from "@/app/demo/demo-data";
import { DashboardHomeView } from "@/components/dashboard/v3/home-view";
import { LearningHub } from "@/components/sogp/learning/learning-hub";
import { LearningWritesProvider, type LearningWrites } from "@/components/sogp/learning/learning-writes";
import { PathChooser } from "@/components/sogp/learning/path-chooser";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";
import { followedTeaching } from "@/lib/dashboard/followed-teaching";
import type { HomePodcastTeaching } from "@/lib/dashboard/home";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import type { LearningEpisode, LearningViewData } from "@/lib/sogp/learning-view";
import { followedWeek, minutesLabel, newEpisodeLabel, newEpisodeToday, newTodayNote, podcastChoiceLine } from "@/lib/sogp/podcast-follow";
import { partOf, seriesOf } from "@/lib/sogp/podcast-series";

import { home, HUB, learningView } from "../guided-tour/sample";

export type Moment = "day" | "early" | "sunday" | "sunday-missed";
const MOMENTS: Record<Moment, { todayKey: string; minutesNow: number }> = {
  day: { todayKey: "2026-12-24", minutesNow: 600 }, early: { todayKey: "2026-12-24", minutesNow: 300 },
  sunday: { todayKey: "2026-12-27", minutesNow: 600 }, "sunday-missed": { todayKey: "2026-12-27", minutesNow: 600 },
};
const parts = (series: string, count: number, released?: (part: number) => string): LearningEpisode[] => Array.from({ length: count }, (_, index) => ({ guid: `${series}-${index + 1}`, title: `${series} (Part ${index + 1})`, duration: "00:15:40", audioUrl: "", released: released?.(index + 1) })).reverse();
/** Real series names, newest first as the feed lists them; what's been heard is sample data. */
const PAST = [...parts("The Hidden Man", 10), ...parts("Faith Stand", 12), ...parts("The Mind of Man", 18), ...parts("How to Fulfil God’s Purpose", 12), ...parts("The Pursuit of God’s Purpose", 12), ...parts("The Reality of God’s Purpose", 12), ...parts("The Place of the Gospel in Your Life", 4)];
const NEW = "Spiritual Assignment in God’s Purpose";

/** The real chooser, Podcast sheet, Home and Learning on sample data; nothing is saved. */
export function PodcastPathPreview({ view, listen, moment }: { view: "new" | "change" | "home" | "learning"; listen: "new" | "past" | "both"; moment: Moment }) {
  const [client] = useState(() => new QueryClient());
  const { todayKey, minutesNow } = MOMENTS[moment];
  const episodes = useMemo(() => {
    const out = moment === "early" ? 9 : moment === "day" ? 10 : 12;
    return [...parts(NEW, out, part => `2026-12-${String(part + 14 - (part < 7 ? 1 : 0)).padStart(2, "0")}`), ...PAST];
  }, [moment]);
  const [state, setState] = useState<SogpLearningState | null>(() => view === "new" ? null : {
    path: "podcast_one", revision: 2, followsNewSince: listen === "past" ? null : "2026-12-14",
    plan: listen === "new" ? null : { episodesPerDay: 1, episodeGuids: Array.from({ length: 18 }, (_, index) => `The Mind of Man-${index + 1}`), historyEpisodeGuids: [] },
    progress: { playbackPositions: [], listenedEpisodeGuids: [1, 2, 3, 4, 5].map(part => `The Mind of Man-${part}`).concat([1, 2, 3, 4].map(part => `The Place of the Gospel in Your Life-${part}`)).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, ...(moment === "sunday" ? [10, 11, 12] : moment === "sunday-missed" ? [10, 12] : [])].map(part => `${NEW}-${part}`)) },
  });
  const writes = useMemo<LearningWrites>(() => ({
    choosePath: async () => ({ ok: false, error: "Preview only." }), editPlan: async () => ({ ok: false, error: "Preview only." }),
    saveVideo: async () => ({ ok: false, error: "Preview only." }),
    savePodcast: async input => { const next = savePodcast(state, input as Parameters<typeof savePodcast>[1]); setState(next); return { ok: true, value: next }; },
    href: path => path === "/dashboard/sogp" ? `?view=change&listen=${listen}` : "#",
  }), [state, listen]);
  const data: LearningViewData = { ...learningView("direct"), episodes, state };

  const heard = new Set(state?.progress.listenedEpisodeGuids ?? []), since = state?.followsNewSince ?? null;
  const titles = new Map(episodes.map(episode => [episode.guid, episode.title]));
  const remaining = (state?.plan?.episodeGuids ?? []).filter(guid => !heard.has(guid));
  const today = since ? newEpisodeToday({ episodes, since, listened: heard, heardToday: new Set(), todayKey, minutesNow }) : null;
  const first = remaining[0], title = first ? titles.get(first) ?? "" : "";
  const plan = first ? { title: `${seriesOf(title)} · ${partOf(title).replace(" ", "\u00a0")}`, href: "#", done: false, plan: { guids: [first], revision: 2 } } : null;
  const teaching: HomePodcastTeaching = today ? followedTeaching(today, plan, 2) : plan;
  const sample = home("podcast");
  const homeData = { ...sample, sogp: { ...sample.sogp!, month: null, today: { ...sample.sogp!.today!, teaching: teaching ? { dayNumber: null, podcast: true, questionGuid: null, ...teaching, ...(teaching.items ? {} : { heard: { listened: teaching.done, mark: { kind: "plan" as const, ...teaching.plan! } } }) } : null } } };
  const fresh = today?.kind === "episode" ? today.episode : null;
  const listens = [
    ...(fresh ? [{ title: fresh.title, line: `${newEpisodeLabel(today as Extract<typeof today, { kind: "episode" }>)} · ${minutesLabel(fresh.duration)}`, href: "#new", listened: false, mark: null }] : []),
    ...(plan ? [{ title, line: since ? "Past episode · 15 min" : "15 min", href: "#plan", listened: false, mark: null }] : []),
  ];
  const week = since ? followedWeek({ episodes, since, listened: heard, todayKey }) : [], missed = week.filter(item => item.episode && !item.heard).length;
  const planGuids = state?.plan?.episodeGuids ?? [];
  const hub: LearningHubData = { ...HUB.podcast, path: state?.path ?? null, listening: podcastChoiceLine(Boolean(since), remaining.map(guid => titles.get(guid)!)),
    today: { noun: "episode", listens, assessment: null, written: null, note: today ? newTodayNote(today) : null, about: listens[0] ? { guid: "sample", title: listens[0].title } : null },
    prompt: listens.length ? null : { title: "Podcast library", line: "Every episode, to hear any time", href: "#" },
    folds: [
      ...(week.length ? [{ key: "week", title: "This week’s new episodes", line: missed ? `${missed} not heard yet` : "All heard", items: week.map(({ dateKey, episode, heard: done }) => ({ key: dateKey, lead: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${dateKey}T00:00:00Z`).getUTCDay()]!, title: episode?.title ?? "Still to come", done, today: dateKey === todayKey, href: episode ? "#" : null })) }] : []),
      ...(planGuids.length ? [{ key: "plan", title: since ? "Your past episodes" : "Your podcast plan", line: `${planGuids.filter(guid => heard.has(guid)).length} of ${planGuids.length} listened`, items: planGuids.map((guid, index) => ({ key: guid, lead: String(index + 1), title: titles.get(guid)!, done: heard.has(guid), today: guid === first, href: null })) }] : []),
    ] };

  return <QueryClientProvider client={client}><LearningWritesProvider value={writes}>
    {view === "home" ? <DashboardHomeView name="Sam" data={homeData} /> : view === "learning" ? <LearningHub hub={hub} followUp={data.followUp} name="Sam" askRoute={{ kind: "ask-pleros" }} /> : <PathChooser key={state?.revision ?? 0} data={data} />}
  </LearningWritesProvider></QueryClientProvider>;
}
