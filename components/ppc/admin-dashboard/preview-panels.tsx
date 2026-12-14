import Link from "next/link";
import type { ReactNode } from "react";

import {
  QaInboxPreview,
  ReviewQueuePreview,
} from "@/components/ppc/admin-dashboard-previews";
import type { AdminDashboardData } from "@/lib/admin-query";

import { PANEL_CLASS, PANEL_LINK_CLASS, PANEL_TITLE_CLASS } from "./admin-dashboard-model";

type PreviewPanelProps = {
  title: string;
  href: string;
  description: string;
  className: string;
  bodyClassName: string;
  children: ReactNode;
};

function PreviewPanel({ title, href, description, className, bodyClassName, children }: PreviewPanelProps) {
  return (
    <article className={className}>
      <div className="flex items-center justify-between">
        <h3 className={PANEL_TITLE_CLASS}>{title}</h3>
        <Link href={href} className={PANEL_LINK_CLASS}>
          View all
        </Link>
      </div>
      <p className="mt-1 text-[11px] text-zinc-500">{description}</p>
      <div className={bodyClassName}>{children}</div>
    </article>
  );
}

export function ReviewQueuePanel({ data }: { data: AdminDashboardData }) {
  return (
    <PreviewPanel
      title="Review queue"
      href="/admin/review"
      description="Prioritised to show your assigned work first, then unassigned items."
      className={PANEL_CLASS}
      bodyClassName="mt-3 grid gap-2"
    >
      <ReviewQueuePreview rows={data.reviewQueuePreview} currentStaffId={data.currentStaffId} />
    </PreviewPanel>
  );
}

export function QaThreadsPanel({ data }: { data: AdminDashboardData }) {
  return (
    <PreviewPanel
      title="Open Q&A threads"
      href="/admin/qa"
      description="Prioritised to show your assigned threads first, then unassigned threads."
      className={`${PANEL_CLASS} xl:col-span-2`}
      bodyClassName="mt-3"
    >
      <QaInboxPreview rows={data.qaPreview} currentStaffId={data.currentStaffId} />
    </PreviewPanel>
  );
}
