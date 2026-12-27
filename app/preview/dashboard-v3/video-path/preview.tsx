"use client";

import { useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { demoHome, demoHub, saveVideo } from "@/app/demo/demo-data";
import { DashboardHomeView } from "@/components/dashboard/v3/home-view";
import { LearningHub } from "@/components/sogp/learning/learning-hub";
import { LearningWritesProvider, type LearningWrites } from "@/components/sogp/learning/learning-writes";
import { PathChooser } from "@/components/sogp/learning/path-chooser";
import { WatchPage } from "@/components/sogp/learning/watch-page";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import type { LearningViewData } from "@/lib/sogp/learning-view";
import { VIDEO_SERIES } from "@/lib/sogp/video-series";

import { learningView } from "../guided-tour/sample";

export type View = "choose" | "change" | "home" | "learning" | "watch";

/** The real chooser, Video series sheet, Home, Learning and watch page; what's been watched is sample data. */
export function VideoPathPreview({ view, pace, watched, video }: { view: View; pace: 1 | 2; watched: number; video?: string }) {
  const [client] = useState(() => new QueryClient());
  const [state, setState] = useState<SogpLearningState | null>(() => view === "choose" ? null : saveVideo({ path: "video", revision: 1, plan: null, progress: { playbackPositions: [], listenedEpisodeGuids: VIDEO_SERIES[0]!.videos.slice(0, watched).map(item => item.guid) } }, { pace, series: ["foundations", "gospel-answers-simple"] }));
  const writes = useMemo<LearningWrites>(() => ({
    choosePath: async () => ({ ok: false, error: "Preview only." }), editPlan: async () => ({ ok: false, error: "Preview only." }), savePodcast: async () => ({ ok: false, error: "Preview only." }),
    saveVideo: async input => { const next = saveVideo(state, input as Parameters<typeof saveVideo>[1]); setState(next); return { ok: true, value: next }; },
    href: path => path === "/dashboard/sogp" ? "?view=change" : "#",
  }), [state]);
  const data: LearningViewData = { ...learningView("direct"), state };
  return <QueryClientProvider client={client}><LearningWritesProvider value={writes}>
    {view === "home" ? <DashboardHomeView name="Sam" data={demoHome(state)} />
      : view === "learning" ? <LearningHub hub={demoHub(state)} followUp={null} name="Sam" askRoute={{ kind: "ask-pleros" }} />
      : view === "watch" ? <WatchPage key={video} data={data} requestedVideo={video} />
      : <PathChooser key={state?.revision ?? 0} data={data} />}
  </LearningWritesProvider></QueryClientProvider>;
}
