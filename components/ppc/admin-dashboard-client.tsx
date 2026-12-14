"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { getAdminDashboardData } from "@/app/admin/_actions/read-actions";
import { AdminDashboardSkeleton } from "@/components/ppc/admin-dashboard/admin-dashboard-skeleton";
import { AssignmentSnapshot } from "@/components/ppc/admin-dashboard/assignment-snapshot";
import { PlatformSnapshot } from "@/components/ppc/admin-dashboard/platform-snapshot";
import {
  QaThreadsPanel,
  ReviewQueuePanel,
} from "@/components/ppc/admin-dashboard/preview-panels";
import { QuickActions } from "@/components/ppc/admin-dashboard/quick-actions";
import { PageHeader } from "@/components/ppc/page-header";
import { StatCard } from "@/components/ppc/stat-card";
import { ADMIN_QUERY_KEYS, type AdminDashboardData } from "@/lib/admin-query";
import styles from "./admin-dashboard-v3.module.css";

function DashboardFrame({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.root} grid gap-6`}>
      <PageHeader title="Dashboard" description="Course operations overview" />
      {children}
    </div>
  );
}

function AdminDashboardContent({ data }: { data: AdminDashboardData }) {
  return (
    <DashboardFrame>
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {data.overviewCards.map((card) => (
          <StatCard key={card.label} label={card.label} value={card.value} hint={card.hint} />
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <QuickActions data={data} />
        <PlatformSnapshot data={data} />
        <AssignmentSnapshot data={data} />
        <ReviewQueuePanel data={data} />
        <QaThreadsPanel data={data} />
      </section>
    </DashboardFrame>
  );
}

export function AdminDashboardClient() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ADMIN_QUERY_KEYS.dashboard,
    queryFn: getAdminDashboardData,
  });

  if (isLoading) {
    return <AdminDashboardSkeleton />;
  }

  if (isError || !data) {
    return (
      <DashboardFrame>
        <div className="rounded-sm border border-rose-200 bg-rose-50 px-4 py-10 text-sm text-rose-700">
          Dashboard data could not be loaded. Try again shortly.
        </div>
      </DashboardFrame>
    );
  }

  return <AdminDashboardContent data={data} />;
}
