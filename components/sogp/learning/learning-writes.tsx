"use client";
import { createContext, useContext, type ReactNode } from "react";

import { chooseSogpPathAction, editSogpPlanAction, savePodcastChoiceAction, saveVideoChoiceAction } from "@/app/_actions/sogp-learning-actions";

/**
 * Where the path chooser and plan builder save, and where they go next. The
 * dashboard uses the real server actions; /demo swaps in an in-memory copy so
 * the same screens can be walked without signing in or saving anything.
 */
export type LearningWrites = {
  choosePath: typeof chooseSogpPathAction;
  editPlan: typeof editSogpPlanAction;
  /** The podcast sheet: new episodes, past ones, or both. */
  savePodcast: typeof savePodcastChoiceAction;
  /** The Video series sheet: which series, and how many videos a day. */
  saveVideo: typeof saveVideoChoiceAction;
  /** Maps a dashboard href to where it lives here. */
  href: (path: string) => string;
};

const LearningWritesContext = createContext<LearningWrites>({ choosePath: chooseSogpPathAction, editPlan: editSogpPlanAction, savePodcast: savePodcastChoiceAction, saveVideo: saveVideoChoiceAction, href: path => path });

export function LearningWritesProvider({ value, children }: { value: LearningWrites; children: ReactNode }) {
  return <LearningWritesContext.Provider value={value}>{children}</LearningWritesContext.Provider>;
}

export const useLearningWrites = () => useContext(LearningWritesContext);
