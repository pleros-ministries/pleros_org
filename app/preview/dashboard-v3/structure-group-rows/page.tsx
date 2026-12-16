import Link from "next/link";

import { OversightStructure } from "@/components/dashboard/church/group-oversight-view";
import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import styles from "@/components/dashboard/v3/dashboard.module.css";

import { SAMPLE_OVERSIGHT } from "../oversight-structure/sample";
import { GroupPageStandIn, StructureSplitRows } from "./mockup";

export const metadata = { title: "Structure group rows", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

/**
 * Mockup (Pastor, 15 December 2026): on Structure a group's name opens the
 * group, and the chevron beside it folds its members open in place.
 * `?view=now|proposed`, `&open=<group id>` for where the name goes.
 */
export default async function StructureGroupRowsPreview({ searchParams }: { searchParams: Promise<{ view?: string; open?: string }> }) {
  const params = await searchParams;
  const view = params.view === "now" ? "now" : "proposed";
  const opened = view === "proposed" && params.open ? Number(params.open) : null;
  const tab = (label: string, href: string, on: boolean) => <Link href={href} className={on ? "font-medium text-(--color-community-ink)" : "underline"}>{label}</Link>;
  return <div className={`${dashboardFont.className} ${dashboardFont.variable} ${dashboardHeadingFont.variable} ${styles.root} min-h-dvh bg-[var(--color-community-canvas,#f8f6f2)]`} data-dashboard-v3>
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 text-xs text-(--color-text-muted)">
      <span>Preview · sample data · nothing saved</span>
      <span className="flex gap-3">
        {tab("Now", "?view=now", view === "now")}
        {tab("Proposed", "?view=proposed", view === "proposed")}
      </span>
    </div>
    <div className="mx-auto w-full max-w-[640px] px-4 pt-[18px] pb-7 [&_h1]:text-[21px] [&_h1]:leading-[28px] [&_h1]:font-medium">
      {view === "now" ? <OversightStructure data={SAMPLE_OVERSIGHT} updates={3} />
        : opened != null ? <GroupPageStandIn data={SAMPLE_OVERSIGHT} groupId={opened} />
        : <StructureSplitRows data={SAMPLE_OVERSIGHT} />}
    </div>
  </div>;
}
