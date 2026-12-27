"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import lesson from "./sogp-lesson.module.css";
import { BrowserSuspense } from "./browser-suspense";
import { useAskAfterTeaching } from "./ask-after-teaching";
import { DisciplerQuestion } from "./discipler-question";
import { SogpQuiz, sogpQuizQuery } from "./sogp-quiz";
import { SogpWrittenResponse, sogpResponseQuery } from "./sogp-written-response";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ListOrdered,
  LockKeyhole,
  Play,
} from "lucide-react";

import { SogpAudioPlayer } from "./sogp-audio-player";
import { forgetPlay } from "@/lib/sogp/play-href";
import { safeHtml } from "@/lib/safe-html";

type Track = {
  id: number;
  dayNumber: number;
  weekNumber: number;
  isRequired: boolean;
  liveSessionNumber: number | null;
  releaseAt: string;
  lesson: {
    id: number;
    title: string;
    audioUrl: string | null;
    notesContent: string | null;
    responsePrompt: string | null;
  };
  progress: {
    audioListened: boolean;
    notesRead: boolean;
    quizPassed: boolean;
    writtenApproved: boolean;
  };
  completed: boolean;
  accessible: boolean;
};

type DayPayload = {
  dashboard: {
    generatedAt?: string;
    cohort: {
      title: string;
      telegramDiscussionUrl: string | null;
      telegramChannelUrl: string | null;
      telegramBotUsername: string | null;
    };
    tracks: Track[];
  };
  track: Track;
  previousDay: Track | null;
  nextDay: Track | null;
  bestQuizScore: number | null;
  submission: { id: number; status: string; reviewerNote: string | null } | null;
  generatedAt: string;
};

async function fetchDay(dayNumber: number): Promise<DayPayload> {
  const response = await fetch(`/api/sogp/course/day/${dayNumber}`);
  if (!response.ok) throw new Error("SOGP day could not load");
  return response.json() as Promise<DayPayload>;
}

function Curriculum({ data }: { data: DayPayload }) {
  return (
    <nav aria-label="Course curriculum" className={lesson.panel}>
      {[1, 2, 3, 4].map((week) => {
        const items = data.dashboard.tracks.filter((item) => item.isRequired && item.weekNumber === week);
        if (!items.length) return null;
        return (
          <div key={week}>
            <p className={lesson.weekLabel}>Week {week} of 4</p>
            <ul className={lesson.list}>
              {items.map((item) => {
                const unlocked = item.accessible;
                const current = item.dayNumber === data.track.dayNumber;
                const Icon = item.completed ? Check : unlocked ? Play : LockKeyhole;
                return (
                  <li key={item.id}>
                    <Link
                      href={unlocked ? `/dashboard/sogp/course/day/${item.dayNumber}` : "#"}
                      aria-current={current ? "page" : undefined}
                      aria-disabled={unlocked ? undefined : true}
                      tabIndex={unlocked ? undefined : -1}
                      className={`${lesson.row} ${lesson.trackRow}`}
                    >
                      <span className={`${lesson.chip} ${lesson.chipSmall}`} data-tint={item.completed || current ? undefined : "neutral"}><Icon className="size-3.5" aria-hidden /></span>
                      <span className={lesson.rowCopy}><span className={lesson.rowTitle}>Day {item.dayNumber} · {item.lesson.title}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function StepMark({ done = false, small = false }: { done?: boolean; small?: boolean }) {
  return <span className={lesson.stepMark} data-done={done || undefined} data-small={small || undefined} aria-label={done ? "Done" : "To do"}><Check className="size-3" strokeWidth={3} aria-hidden /></span>;
}


type LessonTab = "notes" | "quiz" | "response";
const LESSON_TABS: LessonTab[] = ["notes", "quiz", "response"];

export function SogpDayView({ dayNumber }: { dayNumber: number }) {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") as LessonTab | null;
  const [tab, setTab] = useState<LessonTab>(requestedTab && LESSON_TABS.includes(requestedTab) ? requestedTab : "notes");
  // A play button opened this lesson: start the teaching once, and drop the ask from the address so
  // reloading or coming back never starts it again (user, 27 December 2026).
  const [autoPlay] = useState(() => searchParams.get("play") === "1");
  useEffect(() => { if (autoPlay) forgetPlay(); }, [autoPlay]);
  // Keep the tab in the address so a shared or reloaded link reopens it.
  function chooseTab(next: LessonTab) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }
  const { data } = useSuspenseQuery({
    queryKey: ["sogp", "day", dayNumber],
    queryFn: () => fetchDay(dayNumber),
    staleTime: 60_000,
  });
  // Warm the other tabs and the next track while the learner reads, so tab
  // switches and Continue do not wait on the network (user, 18 October).
  const nextDayNumber = data.nextDay?.accessible ? data.nextDay.dayNumber : null;
  useEffect(() => {
    void queryClient.prefetchQuery(sogpQuizQuery(dayNumber));
    void queryClient.prefetchQuery(sogpResponseQuery(dayNumber));
    if (nextDayNumber) void queryClient.prefetchQuery({ queryKey: ["sogp", "day", nextDayNumber], queryFn: () => fetchDay(nextDayNumber), staleTime: 60_000 });
  }, [queryClient, dayNumber, nextDayNumber]);
  const notesMutation = useMutation({
    mutationFn: async (done: boolean = true) => {
      const response = await fetch(`/api/sogp/course/day/${dayNumber}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signal: "notes", done }),
      });
      if (!response.ok) throw new Error("Notes progress could not be saved");
    },
    onMutate: async (done: boolean = true) => {
      await queryClient.cancelQueries({ queryKey: ["sogp", "day", dayNumber] });
      const previous = queryClient.getQueryData<DayPayload>(["sogp", "day", dayNumber]);
      if (previous) queryClient.setQueryData<DayPayload>(["sogp", "day", dayNumber], { ...previous, track: { ...previous.track, progress: { ...previous.track.progress, notesRead: done } } });
      return { previous };
    },
    onError: (_error, _done, context) => {
      if (context?.previous) queryClient.setQueryData(["sogp", "day", dayNumber], context.previous);
    },
    onSuccess() {
      // Refresh in the background so the toggle frees up at once.
      void queryClient.invalidateQueries({ queryKey: ["sogp", "day", dayNumber] });
      void queryClient.invalidateQueries({ queryKey: ["sogp", "dashboard"] });
    },
  });
  // "Do you have a question?" once the teaching is listened to (Pastor, 21 October).
  const ask = useAskAfterTeaching();
  const listenedMutation = useMutation({
    mutationFn: async (done: boolean) => {
      const response = await fetch(`/api/sogp/course/day/${dayNumber}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signal: "audio", done }),
      });
      if (!response.ok) throw new Error("Listening progress could not be saved");
    },
    onMutate: async (done: boolean = true) => {
      await queryClient.cancelQueries({ queryKey: ["sogp", "day", dayNumber] });
      const previous = queryClient.getQueryData<DayPayload>(["sogp", "day", dayNumber]);
      if (previous) queryClient.setQueryData<DayPayload>(["sogp", "day", dayNumber], { ...previous, track: { ...previous.track, progress: { ...previous.track.progress, audioListened: done } } });
      return { previous };
    },
    onError: (_error, _done, context) => {
      if (context?.previous) queryClient.setQueryData(["sogp", "day", dayNumber], context.previous);
    },
    onSuccess(_data, done) {
      if (done) ask.prompt({ guid: `sogp-lesson-${data.track.lesson.id}`, title: data.track.lesson.title });
      // Refresh in the background so the toggle frees up at once.
      void queryClient.invalidateQueries({ queryKey: ["sogp", "day", dayNumber] });
      void queryClient.invalidateQueries({ queryKey: ["sogp", "dashboard"] });
    },
  });
  const listened = data.track.progress.audioListened;
  // PPC Level 3's newer teachings have no notes, quiz or written prompt yet (3 December 2026):
  // they're listen only, and listening finishes them.
  const listenOnly = !(data.track.lesson.notesContent ?? "").trim() && !data.track.lesson.responsePrompt;
  const steps = [
    { key: "listen", label: "Listen", short: "listening", done: listened },
    ...(listenOnly ? [] : [
      { key: "notes", label: "Notes", short: "notes", done: data.track.progress.notesRead },
      { key: "quiz", label: "Quiz", short: "quiz", done: data.track.progress.quizPassed },
      { key: "response", label: "Response", short: "response", done: data.track.progress.writtenApproved },
    ]),
  ];
  const doneSteps = steps.filter(step => step.done).length;
  // A one-line holding message ("Transcripts would be uploaded soon.") is a
  // status, not notes, so it reads muted (user, 18 October).
  const notesText = (data.track.lesson.notesContent ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const notesArePlaceholder = notesText.length < 90;

  const tracks = data.dashboard.tracks.filter((item) => item.isRequired);
  const position = tracks.findIndex((item) => item.dayNumber === data.track.dayNumber) + 1;
  return (
    <section className={lesson.page}>
      <header className={lesson.header}>
        <h1>{data.track.lesson.title}</h1>
        <p className={lesson.sub}>Week {data.track.weekNumber} · Track {position || data.track.dayNumber} of {tracks.length} · Doctrinal path</p>
      </header>
      {/* Option B (user, 18 October): a four-step strip, the player with its own
          listened tick, then Notes, Quiz and Response as tabs that carry theirs. */}
      {listenOnly ? <p className={lesson.meta}>{listened ? "Listened. This teaching is done" : "Listen to this teaching to finish it"}</p> : <div className={lesson.strip} aria-label={`${doneSteps} of 4 steps done`}>
        <div className={lesson.stripBars}>{steps.map(step => <i key={step.key} data-done={step.done || undefined} />)}</div>
        <p className={lesson.meta}>{doneSteps === 4 ? "All four steps done" : `${doneSteps} of 4 steps · ${steps.filter(step => !step.done).map(step => step.short).join(", ")} left`}</p>
      </div>}
      <div className={lesson.playerWrap}>
        <button type="button" className={lesson.listenToggle} aria-pressed={listened} disabled={listenedMutation.isPending} onClick={() => listenedMutation.mutate(!listened)}>{listened ? <><Check className="size-3.5" aria-hidden /> Listened</> : "Mark listened"}</button>
        {data.track.lesson.audioUrl ? <SogpAudioPlayer key={dayNumber} dayNumber={dayNumber} src={data.track.lesson.audioUrl} autoPlay={autoPlay} listened={listened} onFirstListen={openShare => ask.prompt({ guid: `sogp-lesson-${data.track.lesson.id}`, title: data.track.lesson.title }, openShare)}/> : <p className={lesson.notice}>Teaching audio is being prepared.</p>}
      </div>
      {listenOnly ? null : <>
      <div className={lesson.lessonTabs} role="tablist" aria-label="Lesson sections">
        {steps.slice(1).map(step => <button key={step.key} type="button" role="tab" id={`tab-${step.key}`} aria-controls={`panel-${step.key}`} aria-selected={tab === step.key} onClick={() => chooseTab(step.key as LessonTab)}>{step.label}<StepMark done={step.done} small /></button>)}
      </div>
      <div className={lesson.tabPanel} role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "notes" ? <>
          {notesArePlaceholder ? <p className={lesson.notesPlaceholder}>{notesText || "Notes for this track are not available yet."}</p> : <div className="prose prose-sm max-w-none leading-[1.7] text-[var(--color-text-strong)]" dangerouslySetInnerHTML={{__html:safeHtml(data.track.lesson.notesContent)}}/>}
          <button type="button" className={lesson.secondary} aria-pressed={data.track.progress.notesRead} disabled={notesMutation.isPending} onClick={()=>notesMutation.mutate(!data.track.progress.notesRead)}>{data.track.progress.notesRead ? <><Check className="size-4" aria-hidden/> Read · tap to unmark</> : <>Mark notes read<Check className="size-4" aria-hidden/></>}</button>
        </> : tab === "quiz" ? <BrowserSuspense fallback={<p className={lesson.meta}>Loading the quiz…</p>}><SogpQuiz dayNumber={dayNumber} embedded /></BrowserSuspense>
        : <BrowserSuspense fallback={<p className={lesson.meta}>Loading your response…</p>}><SogpWrittenResponse dayNumber={dayNumber} embedded /></BrowserSuspense>}
      </div>
      </>}
      <footer className={lesson.footer}>
        {data.previousDay?<Link className={lesson.footerBack} href={`/dashboard/sogp/course/day/${data.previousDay.dayNumber}`} aria-label="Previous track"><ArrowLeft className="size-4" aria-hidden/> Previous</Link>:null}
        {data.nextDay?<Link className={lesson.primary} href={`/dashboard/sogp/course/day/${data.nextDay.dayNumber}`}>Continue to track {(position || data.track.dayNumber) + 1}<ArrowRight className="size-4" aria-hidden/></Link>:<Link className={lesson.primary} href="/dashboard/sogp">Back to Learning<ArrowRight className="size-4" aria-hidden/></Link>}
      </footer>
      {/* Secondary tools sit apart from the lesson's own steps (user, 18 October). */}
      <section className={lesson.more} aria-label="More for this lesson">
        <DisciplerQuestion guid={`sogp-lesson-${data.track.lesson.id}`} title={data.track.lesson.title} kind="lesson" />
        {ask.ui}
        <details className={lesson.curriculum}><summary><span className={lesson.quietIcon}><ListOrdered className="size-4" aria-hidden/></span>All {tracks.length} tracks<ChevronDown className="size-4" aria-hidden/></summary><Curriculum data={data} /></details>
      </section>
    </section>
  );
}
