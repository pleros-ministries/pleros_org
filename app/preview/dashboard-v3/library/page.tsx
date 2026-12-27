import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { AdvancedTeachingView } from "@/components/dashboard/library/advanced-teaching";
import { LibraryAdvanced } from "@/components/dashboard/library/library-advanced";
import { LibraryCourse } from "@/components/dashboard/library/library-course";
import { LibraryHome } from "@/components/dashboard/library/library-home";
import { LibraryVideos } from "@/components/dashboard/library/library-videos";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import { advancedPlace, courseTotals, libraryLevels, libraryVideoCount, type AdvancedTeaching } from "@/lib/dashboard/library";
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

/** A few of Advanced PPC's teachings in each of its courses (numbered as level 5 holds them), the first two listened. */
const advancedSample: AdvancedTeaching[] = ([
  [201, "God – Introduction to Theology"], [202, "God – His Mind 1"], [203, "God – His Mind 2"], [204, "God – His Mind 3"], [209, "God – His Status 1"],
  [401, "Sin and Its Implication – Part 1"], [410, "Sin and Its Implication – Part 10"], [411, "Sin and Its Implication – Part 11"],
  [501, "God’s Wisdom toward Redemption – Introduction 1"], [510, "God’s Wisdom toward Redemption – Overview of Jewish Theology 4"],
  [901, "Eschatology – Introduction to the Last Days 1"], [902, "Eschatology – Introduction to the Last Days 2"], [913, "Eschatology – Events and Patterns in the OT"],
] as const).map(([lessonNumber, title], index) => ({ lessonId: 900 + index, lessonNumber, title, heard: index < 2 }));
/** Any public teaching's audio, so the preview shows the player as a published teaching would have it. */
const advancedAudio = "https://media.pleros.org/level-1/01-gospel-the-word-of-truth.mp3";
const advancedNotes = "<p>Sample notes. A teaching’s notes show under its player when admins have added them at Content, and stay out of the way when it has none.</p>";

/**
 * The Library (Pastor, 12 December 2026) with sample data: `?enrolled=0` shows someone not enrolled;
 * `?section=ppc`, `advanced` or `videos` opens a section's page; `?section=advanced&soon=1` shows Advanced PPC
 * before any teaching is published, and `?section=advanced-teaching&lesson=902` a teaching's own page.
 * Ticks stay on the page.
 */
export default async function LibraryPreview({ searchParams }: { searchParams: Promise<{ enrolled?: string; section?: string; soon?: string; lesson?: string }> }) {
  const { enrolled: flag, section, soon, lesson } = await searchParams;
  const enrolled = flag !== "0";
  const levels = libraryLevels(enrolled ? sample : null);
  const keep = enrolled ? "" : "&enrolled=0";
  const advanced = soon === "1" ? [] : advancedSample;
  const teachingBase = "/preview/dashboard-v3/library?section=advanced-teaching&lesson=";
  const teaching = advancedSample.find(item => item.lessonId === Number(lesson)) ?? advancedSample[2]!;
  const place = advancedPlace(advancedSample, teaching.lessonId)!;
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    {section === "ppc" ? <LibraryCourse levels={levels} enrolled={enrolled} preview />
      : section === "advanced" ? <LibraryAdvanced teachings={advanced} enrolled={enrolled} registered={false} preview linkBase={teachingBase} />
      : section === "advanced-teaching" ? <AdvancedTeachingView key={teaching.lessonId} lessonId={teaching.lessonId} title={teaching.title} shortTitle={place.shortTitle} course={place.course} audioUrl={advancedAudio} notesContent={teaching.lessonId === 902 ? advancedNotes : null} heard={teaching.heard}
        position={place.position} total={place.total} previous={place.previous} next={place.next} preview linkBase={teachingBase} backHref={`/preview/dashboard-v3/library?section=advanced${keep}`} />
      : section === "videos" ? <LibraryVideos series={getDiscipleshipJourneySeriesCards()} />
      : <LibraryHome course={courseTotals(levels)} enrolled={enrolled} podcast={{ heard: 19, total: 64 }} advanced={{ heard: advanced.filter(item => item.heard).length, total: advanced.length }} videoCount={libraryVideoCount(discipleshipFoundationsVideos.length, getDiscipleshipJourneySeriesCards())}
        links={{ course: `/preview/dashboard-v3/library?section=ppc${keep}`, advanced: `/preview/dashboard-v3/library?section=advanced${keep}${soon === "1" ? "&soon=1" : ""}`, videos: "/preview/dashboard-v3/library?section=videos" }} />}
  </div>;
}
