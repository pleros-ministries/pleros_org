import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { LearningHomeMockup, type CourseKey } from "./mockup";

export const metadata = { title: "Learning home, five ways", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

const COURSES: CourseKey[] = ["doctrinal", "podcast", "video"];

/** Mockup (user, 27 December 2026): Learning without the big blue card or the list of dates, five ways. `?v=1` to `5` shows one; `?path=doctrinal|podcast|video`. */
export default async function LearningHomePreview({ searchParams }: { searchParams: Promise<{ v?: string; path?: string }> }) {
  const { v, path } = await searchParams;
  const only = Number(v);
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <LearningHomeMockup view={only >= 1 && only <= 5 ? only : 0} course={COURSES.find(item => item === path) ?? "doctrinal"} />
  </div>;
}
