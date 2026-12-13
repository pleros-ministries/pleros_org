import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { libraryLevels } from "@/lib/dashboard/library";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import type { SogpDashboardTrack } from "@/lib/sogp/types";

import { LibraryCardsMockup, type Layout, type Section } from "./mockup";
import mock from "./mockup.module.css";

// Reads searchParams (Cache Components).
export const instant = false;

export const metadata = { title: "Library cards preview", robots: { index: false, follow: false } };

/** Sample course: PPC 1 heard, PPC 2 four heard, PPC 3 not yet. */
const sample: SogpDashboardTrack[] = SOGP_LEVELS.flatMap(level => level.tracks).map((track, index) => ({
  id: index + 1, dayNumber: index + 1, weekNumber: 1, curriculumLevel: track.curriculumLevel, curriculumOrder: track.curriculumOrder, isRequired: true, liveSessionNumber: null, releaseAt: new Date(0),
  lesson: { id: index + 1, levelId: track.sourceLevelId, lessonNumber: track.sourceLessonNumber, title: track.title, audioUrl: null, notesContent: null, responsePrompt: null, status: "published" },
  progress: { audioListened: index < 9, notesRead: false, quizPassed: false, writtenApproved: false },
  completed: index < 9, accessible: track.curriculumLevel < 3,
}));

/**
 * Mockup (Pastor, 12 December 2026): Library as three section cards you tap into, then Other resources.
 * `?section=ppc` or `advanced` opens a section's page; `?layout=grid` or `lead` arranges the cards differently.
 */
export default async function LibraryCardsPreview({ searchParams }: { searchParams: Promise<{ section?: string; layout?: string }> }) {
  const { section, layout } = await searchParams;
  const shape: Layout = layout === "grid" || layout === "lead" ? layout : "stack";
  const start: Section = section === "ppc" || section === "advanced" ? section : "library";
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className={mock.mockLabel}>Preview · sample data · nothing saved</p>
    <LibraryCardsMockup levels={libraryLevels(sample)} series={getDiscipleshipJourneySeriesCards()} podcast={{ heard: 19, total: 64 }} section={start} layout={shape} />
  </div>;
}
