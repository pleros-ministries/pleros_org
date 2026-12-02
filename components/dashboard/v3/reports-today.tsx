import Link from "next/link";
import type { HomeReport } from "@/lib/dashboard/home";
import { DashboardIcon, StatusPill } from "./primitives";
import styles from "./dashboard.module.css";

export function reportsCompleted(rows: HomeReport[]) {
  return rows.filter(row => row.status === "Confirmed" || row.status === "Reported" || row.status === "Not confirmed").length;
}

function reportDate(day: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" }).format(new Date(`${day}T12:00:00Z`));
}

/**
 * Today's reports as one row: "Today · 1 of 3 reported" over a pill per part,
 * opening My reports for that day. It sits on Community Home (Pastor,
 * 2 December 2026), where reports belong with the rest of church life.
 */
export function ReportsToday({ day, rows }: { day: string; rows: HomeReport[] }) {
  return <Link href={`/dashboard/community/report?day=${encodeURIComponent(day)}`} className={styles.homeReportsCompact} aria-label={`Open My reports for ${reportDate(day)}`}>
    <span className={styles.rowCopy}>
      <span><span className={styles.rowTitle}>Today</span> <span className={styles.metadata}>· {reportsCompleted(rows)} of {rows.length} reported</span></span>
      <span className={styles.homePillRow}>
        {rows.map(row => <StatusPill key={row.category} tone={row.tone}><span title={row.status}>{row.title}</span></StatusPill>)}
      </span>
    </span>
    <DashboardIcon name="right" />
  </Link>;
}
