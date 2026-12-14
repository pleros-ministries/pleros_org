import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { LibraryAdvanced } from "@/components/dashboard/library/library-advanced";
import { LibraryCourse } from "@/components/dashboard/library/library-course";
import { LibraryHome } from "@/components/dashboard/library/library-home";
import { LibraryVideos } from "@/components/dashboard/library/library-videos";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import { courseTotals, libraryLevels, libraryVideoCount } from "@/lib/dashboard/library";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";
import { SOGP_LEVELS } from "@/lib/sogp/curriculum";
import type { SogpDashboardTrack } from "@/lib/sogp/types";

// Reads searchParams (Cache Components).
export const instant = false;

export const metadata = { title: "Library preview", robots: { index: false, follow: false } };

/** Sample course: PPC 1 heard, PPC 2 four heard and the rest open, PPC 3 not open yet. */
const sample: SogpDashboardTrack[] = SOGP_LEVELS.flatMap(level => level.tracks).map((track, index) => ({
  id: index + 1, dayNumber: index + 1, weekNumber: 1, curriculumLevel: track.curriculumLevel, curriculumOrder: track.curriculumOrder, isRequired: true, liveSessionNumber: null, releaseAt: new Date(0),
  lesson: { id: index + 1, levelId: track.sourceLevelId, lessonNumber: track.sourceLessonNumber, title: track.title, audioUrl: null, notesContent: null, responsePrompt: null, status: "published" },
  progress: { audioListened: index < 9, notesRead: false, quizPassed: false, writtenApproved: false },
  completed: index < 9, accessible: track.curriculumLevel < 3,
}));

/**
 * The Library (Pastor, 12 December 2026) with sample data: `?enrolled=0` shows someone not enrolled;
 * `?section=ppc`, `advanced` or `videos` opens a section's page. Ticks stay on the page.
 */
export default async function LibraryPreview({ searchParams }: { searchParams: Promise<{ enrolled?: string; section?: string }> }) {
  const { enrolled: flag, section } = await searchParams;
  const enrolled = flag !== "0";
  const levels = libraryLevels(enrolled ? sample : null);
  const keep = enrolled ? "" : "&enrolled=0";
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    {section === "ppc" ? <LibraryCourse levels={levels} enrolled={enrolled} preview />
      : section === "advanced" ? <LibraryAdvanced registered={false} />
      : section === "videos" ? <LibraryVideos series={getDiscipleshipJourneySeriesCards()} />
      : <LibraryHome course={courseTotals(levels)} enrolled={enrolled} podcast={{ heard: 19, total: 64 }} videoCount={libraryVideoCount(discipleshipFoundationsVideos.length, getDiscipleshipJourneySeriesCards())}
        links={{ course: `/preview/dashboard-v3/library?section=ppc${keep}`, advanced: "/preview/dashboard-v3/library?section=advanced", videos: "/preview/dashboard-v3/library?section=videos" }} />}
  </div>;
}
