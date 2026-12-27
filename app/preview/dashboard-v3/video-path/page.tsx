import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { VideoPathPreview, type View } from "./preview";

export const metadata = { title: "Video series path preview", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

const VIEWS: View[] = ["choose", "change", "home", "learning", "watch"];

/** Video series as a third path (Pastor and user, 27 December 2026). `?view=choose|change|home|learning|watch&pace=1|2&watched=2&video=video:…`. */
export default async function VideoPathPage({ searchParams }: { searchParams: Promise<{ view?: string; pace?: string; watched?: string; video?: string }> }) {
  const { view, pace, watched, video } = await searchParams;
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <div className={view === "watch" ? "pb-24" : "px-4 pb-24"}><VideoPathPreview view={VIEWS.find(item => item === view) ?? "choose"} pace={pace === "2" ? 2 : 1} watched={Math.max(0, Number(watched ?? 2) || 0)} video={video} /></div>
  </div>;
}
