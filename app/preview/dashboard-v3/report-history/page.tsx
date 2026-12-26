import { ReportHistoryPreview } from "./preview";

export const metadata = { title: "Report history", robots: { index: false, follow: false } };

/** Mockup (user, 26 December 2026): History as one page, this week and this month together, and any dates you choose. */
export default function ReportHistoryPreviewPage() {
  return <ReportHistoryPreview />;
}
