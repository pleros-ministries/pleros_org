import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Clock3,
  FolderKanban,
  MessageCircle,
  Settings2,
  Users,
} from "lucide-react";

import type { AdminDashboardData } from "@/lib/admin-query";

import { PANEL_CLASS, pickupLine } from "./admin-dashboard-model";
import { PanelHeading } from "./panel-heading";

type QuickActionProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
};

function QuickAction({ href, icon: Icon, title, children }: QuickActionProps) {
  return (
    <Link
      href={href}
      className="rounded-sm border border-zinc-200 bg-zinc-50 px-3 py-3 transition-colors hover:border-zinc-300 hover:bg-white"
    >
      <div className="flex items-center justify-between">
        <Icon className="size-4 text-zinc-500" />
        <ArrowRight className="size-3.5 text-zinc-300" />
      </div>
      <p className="mt-3 text-xs font-medium text-zinc-900">{title}</p>
      <p className="mt-1 text-[11px] text-zinc-500">{children}</p>
    </Link>
  );
}

function ContentOrNotificationsAction({ data }: { data: AdminDashboardData }) {
  if (data.canManageContent) {
    return (
      <QuickAction href="/admin/content" icon={FolderKanban} title="Content authoring">
        {`${data.contentDebt.incompleteDraftLessons} incomplete · ${data.contentDebt.readyDraftLessons} ready`}
      </QuickAction>
    );
  }
  return (
    <QuickAction href="/admin/notifications" icon={Settings2} title="Notification settings">
      Monitor reminder policy and delivery channels
    </QuickAction>
  );
}

export function QuickActions({ data }: { data: AdminDashboardData }) {
  const staff = data.staffAccessSummary;
  return (
    <article className={`${PANEL_CLASS} xl:col-span-2`}>
      <PanelHeading
        title="Quick actions"
        description="Jump straight into the most common staff workflows"
      />

      <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        <QuickAction href="/admin/review" icon={Clock3} title="Review queue">
          {pickupLine(data.reviewOwnership, data.reviewPressure)}
        </QuickAction>

        <QuickAction href="/admin/qa" icon={MessageCircle} title="Q&A inbox">
          {pickupLine(data.qaOwnership, data.qaPressure)}
        </QuickAction>

        <QuickAction href="/admin/students" icon={Users} title="Learners">
          View signups, progress, and status
        </QuickAction>

        {staff ? (
          <QuickAction href="/admin/staff" icon={Users} title="Staff access">
            {staff.totalStaff} staff accounts · {staff.hint}
          </QuickAction>
        ) : null}

        <ContentOrNotificationsAction data={data} />
      </div>
    </article>
  );
}
