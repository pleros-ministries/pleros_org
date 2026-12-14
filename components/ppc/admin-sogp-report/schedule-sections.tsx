"use client";

import { useState } from "react";

import type { AdminSogpData } from "@/lib/admin-query";

import { formatDate, type OpenLesson, type OpenLiveClass } from "./format";
import { RosterListButton, SectionHeader } from "./panels";
import { LessonRosterDialog, LiveClassRosterDialog } from "./rosters";

type Track = AdminSogpData["tracks"][number];
type LiveClass = AdminSogpData["liveClasses"][number];

function tracksFor(tracks: Track[], cohortId: number) {
  return tracks
    .filter((track) => track.cohortId === cohortId)
    .sort((a, b) => (a.dayNumber ?? a.curriculumOrder) - (b.dayNumber ?? b.curriculumOrder));
}

function liveClassesFor(liveClasses: LiveClass[], cohortId: number) {
  return liveClasses
    .filter((liveClass) => liveClass.cohortId === cohortId)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
}

export function TeachingSection({
  cohortId,
  pastorId,
  tracks,
}: {
  cohortId: number;
  pastorId?: string;
  tracks: Track[];
}) {
  const [openLesson, setOpenLesson] = useState<OpenLesson | null>(null);
  const cohortTracks = tracksFor(tracks, cohortId);

  if (!cohortTracks.length) {
    return <p className="text-xs text-zinc-500">No teachings scheduled for this cohort yet.</p>;
  }

  return (
    <section className="rounded-sm border border-zinc-200 bg-white">
      <SectionHeader title="Teaching — who listened and answered" description="Click a lesson to see the full roster." />
      <div className="divide-y divide-zinc-100">
        {cohortTracks.map((track) => (
          <RosterListButton
            key={track.id}
            onClick={() => setOpenLesson({ lessonId: track.lessonId, title: track.title, dayNumber: track.dayNumber })}
          >
            <span className="font-medium text-zinc-900">
              {track.dayNumber ? `Day ${track.dayNumber}` : `Order ${track.curriculumOrder}`} · {track.title}
            </span>
            <span className="ml-2 text-[10px] text-zinc-500">Week {track.weekNumber}</span>
          </RosterListButton>
        ))}
      </div>
      <LessonRosterDialog cohortId={cohortId} pastorId={pastorId} lesson={openLesson} onClose={() => setOpenLesson(null)} />
    </section>
  );
}

export function ReviewsSection({
  cohortId,
  pastorId,
  liveClasses,
}: {
  cohortId: number;
  pastorId?: string;
  liveClasses: LiveClass[];
}) {
  const [openLiveClass, setOpenLiveClass] = useState<OpenLiveClass | null>(null);
  const cohortLiveClasses = liveClassesFor(liveClasses, cohortId);

  if (!cohortLiveClasses.length) {
    return <p className="text-xs text-zinc-500">No review sessions scheduled for this cohort yet.</p>;
  }

  return (
    <section className="rounded-sm border border-zinc-200 bg-white">
      <SectionHeader title="Reviews — who attended" description="Click a review session to see the full roster." />
      <div className="divide-y divide-zinc-100">
        {cohortLiveClasses.map((liveClass) => (
          <RosterListButton
            key={liveClass.id}
            onClick={() => setOpenLiveClass({ id: liveClass.id, title: liveClass.title, startsAt: liveClass.startsAt })}
          >
            <span className="font-medium text-zinc-900">{liveClass.title}</span>
            <span className="ml-2 text-[10px] text-zinc-500">{formatDate(liveClass.startsAt)}</span>
          </RosterListButton>
        ))}
      </div>
      <LiveClassRosterDialog
        cohortId={cohortId}
        pastorId={pastorId}
        liveClass={openLiveClass}
        onClose={() => setOpenLiveClass(null)}
      />
    </section>
  );
}
