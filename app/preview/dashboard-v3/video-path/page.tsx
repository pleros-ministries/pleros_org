import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { VideoPathMockup, type View } from "./mockup";

export const metadata = { title: "Video series path mockup", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

const VIEWS: View[] = ["choose", "switch", "home", "watch"];

/** Mockup (Pastor's voice note, December 2026): Video series as a third path. `?view=choose|switch|home|watch`. */
export default async function VideoPathPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <div className="mx-auto max-w-140 px-4 pb-24"><VideoPathMockup initial={VIEWS.find(item => item === view) ?? "choose"} /></div>
  </div>;
}
