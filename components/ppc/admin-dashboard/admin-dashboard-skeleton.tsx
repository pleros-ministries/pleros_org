import { PageHeader } from "@/components/ppc/page-header";

import styles from "../admin-dashboard-v3.module.css";

const BLOCK_CLASS = "animate-pulse rounded-sm border border-zinc-200 bg-white";

export function AdminDashboardSkeleton() {
  return (
    <div className={`${styles.root} grid gap-6`} aria-busy="true" aria-label="Loading dashboard">
      <PageHeader title="Dashboard" description="Loading course operations" />
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className={`h-24 ${BLOCK_CLASS}`} />
        ))}
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className={`h-52 ${BLOCK_CLASS} xl:col-span-2`} />
        <div className={`h-72 ${BLOCK_CLASS}`} />
        <div className={`h-72 ${BLOCK_CLASS}`} />
      </section>
    </div>
  );
}
