import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { PodcastPathPreview, type Moment } from "./preview";

export const metadata = { title: "Podcast path preview", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

const pick = <T extends string>(value: string | undefined, options: readonly T[]) => options.find(item => item === value) ?? options[0]!;

/** The Podcast path (user, 27 December 2026): new episodes, past ones or both. `?view=new|change|home|learning&listen=new|past|both&day=day|early|sunday|sunday-missed`. */
export default async function PodcastPathPage({ searchParams }: { searchParams: Promise<{ view?: string; listen?: string; day?: string }> }) {
  const { view, listen, day } = await searchParams;
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <div className="px-4 pb-24"><PodcastPathPreview view={pick(view, ["new", "change", "home", "learning"])} listen={pick(listen, ["new", "past", "both"])} moment={pick<Moment>(day, ["day", "early", "sunday", "sunday-missed"])} /></div>
  </div>;
}
