"use client";

import { useState } from "react";
import type { DiscipleshipDashboardData } from "@/lib/db/queries/sogp-discipleship";

import styles from "./discipleship-v3.module.css";
import { LeadingView } from "./discipleship-page/leading-view";
import { MemberView } from "./discipleship-page/member-view";
import { PreviewNav } from "./discipleship-page/preview-nav";
import {
  countWaiting,
  initialView,
  type LeaderEpisodeQuestion,
  type OwnEpisodeQuestion,
  type PageView,
} from "./discipleship-page/shared";
import { ViewTabs } from "./discipleship-page/view-tabs";

const NO_EPISODE_QUESTIONS: LeaderEpisodeQuestion[] = [];
const NO_OWN_EPISODE_QUESTIONS: OwnEpisodeQuestion[] = [];

export function DiscipleshipPage({
  data,
  preview = false,
  episodeQuestions = NO_EPISODE_QUESTIONS,
  ownEpisodeQuestions = NO_OWN_EPISODE_QUESTIONS,
}: {
  data: DiscipleshipDashboardData;
  preview?: boolean;
  episodeQuestions?: LeaderEpisodeQuestion[];
  ownEpisodeQuestions?: OwnEpisodeQuestion[];
}) {
  const [view, setView] = useState<PageView>(() => initialView(data));

  return (
    <section className={styles.root} data-discipleship-v3>
      {/* The live dashboard shell carries navigation; the standalone preview keeps its own. */}
      {preview ? <PreviewNav /> : null}

      <div className={styles.content}>
        <ViewTabs
          view={view}
          onChange={setView}
          ledGroupCount={data.ledGroups.length}
          waiting={countWaiting(data.myDiscipler)}
        />
        <div id="discipleship-panel" role="tabpanel" aria-labelledby={`discipleship-tab-${view}`} tabIndex={0} className={styles.panel}>
          {view === "leading" ? (
            <LeadingView data={data} preview={preview} episodeQuestions={episodeQuestions} />
          ) : (
            <MemberView
              discipler={data.myDiscipler}
              preview={preview}
              ownEpisodeQuestions={ownEpisodeQuestions}
            />
          )}
        </div>
      </div>
    </section>
  );
}
