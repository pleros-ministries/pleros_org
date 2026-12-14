"use client";

import { useTransition } from "react";

import type { OpenFlag } from "@/lib/db/queries/community-posts";
import type { StaffOutreachContact } from "@/lib/db/queries/outreach-contacts";
import type { LeaderReport } from "@/lib/db/queries/community-reports";

import type { ContactViewer } from "./report/contact-detail";
import { OutreachContactBrowser } from "./report/outreach-contact-browser";
import { MinistrySection } from "./leader-report/ministry-section";
import {
  AtRiskSection,
  FlagsSection,
  RecentJoinersSection,
  ReportHeader,
  ReportStats,
} from "./leader-report/sections";
import type { LeaderMinistryDay } from "./leader-report/types";

export type { LeaderMinistryDay } from "./leader-report/types";

function OutreachSection({
  outreach,
  today,
  viewer,
}: {
  outreach: StaffOutreachContact[];
  today: string;
  viewer: ContactViewer;
}) {
  return (
    <section className="overflow-hidden rounded-sm border border-[var(--color-community-edge)] bg-white">
      <div className="grid gap-0.5 border-b border-[var(--color-community-edge)] px-4 py-3">
        <h2 className="text-sm font-semibold text-[var(--color-community-ink)]">
          People met in ministry
        </h2>
        <p className="text-xs text-[var(--color-community-muted)]">
          Recorded by this group&apos;s members in the last 90 days. Open a
          person for their history, log a follow-up or update their status.
        </p>
      </div>
      <OutreachContactBrowser
        contacts={outreach}
        today={today}
        viewer={viewer}
        staff
        defaultStatus="pending"
        emptyText="No one has been recorded yet."
      />
    </section>
  );
}

export function LeaderReportView({
  report,
  flags,
  ministry,
  outreach,
  unitOptions,
  today,
  viewer,
}: {
  report: LeaderReport;
  /** Open reports on this group's posts and comments. */
  flags: OpenFlag[];
  /** null for a member leader, who does not see ministry reports. */
  ministry: LeaderMinistryDay | null;
  /** People the group's members met in the last 90 days; null for a member leader. */
  outreach: StaffOutreachContact[] | null;
  /** Every unit the viewer manages; a switcher appears when there are several. */
  unitOptions: Array<{ id: number; name: string }>;
  today: string;
  viewer: ContactViewer;
}) {
  // One transition for flags and the nudge, so either disables both while it saves.
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-4">
      <ReportHeader report={report} unitOptions={unitOptions} />
      <ReportStats report={report} />
      {ministry ? <MinistrySection ministry={ministry} unitId={report.unitId} /> : null}
      {outreach ? (
        <OutreachSection outreach={outreach} today={today} viewer={viewer} />
      ) : null}
      <FlagsSection flags={flags} pending={pending} startTransition={startTransition} />
      <AtRiskSection report={report} pending={pending} startTransition={startTransition} />
      <RecentJoinersSection joiners={report.recentJoiners} />
    </div>
  );
}
