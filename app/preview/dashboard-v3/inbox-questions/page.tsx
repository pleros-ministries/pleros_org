import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { InboxQuestionsMockup } from "./mockup";

export const metadata = { title: "Inbox with waiting questions preview", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

/** Mockup (user, 26 December 2026): members' waiting questions as one row at the top of a leader's inbox. `?groups=1|2|0`. */
export default async function InboxQuestionsPreview({ searchParams }: { searchParams: Promise<{ groups?: string }> }) {
  const { groups } = await searchParams;
  return <div className={`${dashboardFont.className} ${dashboardHeadingFont.variable} ${styles.root}`} data-dashboard-v3 style={{ background: "var(--color-community-canvas)", minHeight: "100dvh" }}>
    <p className="px-4 py-2 text-xs text-(--color-text-muted)">Preview · sample data · nothing saved</p>
    <InboxQuestionsMockup groups={groups === "0" ? 0 : groups === "2" ? 2 : 1} />
  </div>;
}
